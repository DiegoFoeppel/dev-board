import { Router } from "express";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import type { Db } from "../db";
import { cards } from "../db/schema";
import { HttpError, notFound } from "../errors";
import { toCardDTO } from "../serialize";
import { planReorder, type CardLike } from "../../shared/rules";
import { reorderSchema, updateCardSchema } from "../../shared/schemas";

const idParam = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, "bad_id", "invalid id");
  return n;
};

export function cardsRouter(db: Db) {
  const r = Router();

  // IMPORTANTE: /reorder antes de /:id
  r.patch("/reorder", async (req, res) => {
    const { columns } = reorderSchema.parse(req.body);
    const ids = columns.flatMap((c) => c.cardIds);
    if (ids.length === 0 && columns.every((c) => c.cardIds.length === 0)) {
      throw new HttpError(400, "empty_reorder", "no cards to reorder");
    }
    const result = await db.transaction(async (tx) => {
      const first = ids[0];
      const [anchor] = first
        ? await tx.select({ projectId: cards.projectId }).from(cards).where(eq(cards.id, first))
        : [];
      if (!anchor) throw new HttpError(404, "not_found", "card not found");

      // trava as linhas do projeto para serializar reorders concorrentes
      const rows = await tx
        .select()
        .from(cards)
        .where(eq(cards.projectId, anchor.projectId))
        .for("update");
      const current: CardLike[] = rows.map((c) => ({
        id: c.id,
        status: c.status,
        position: c.position,
        completedAt: c.completedAt?.toISOString() ?? null,
      }));
      const updates = planReorder(current, columns, new Date());
      const now = new Date();
      for (const u of updates) {
        await tx
          .update(cards)
          .set({
            status: u.status,
            position: u.position,
            completedAt: u.completedAt ? new Date(u.completedAt) : null,
            updatedAt: now,
          })
          .where(eq(cards.id, u.id));
      }
      return tx
        .select()
        .from(cards)
        .where(eq(cards.projectId, anchor.projectId))
        .orderBy(asc(cards.status), asc(cards.position));
    });
    res.json(result.map(toCardDTO));
  });

  r.patch("/:id", async (req, res) => {
    const id = idParam(req.params.id);
    const body = updateCardSchema.parse(req.body);
    if (Object.keys(body).length === 0) throw new HttpError(400, "empty_patch", "nothing to update");
    const [row] = await db
      .update(cards)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(cards.id, id))
      .returning();
    if (!row) throw notFound("card");
    res.json(toCardDTO(row));
  });

  r.delete("/:id", async (req, res) => {
    const id = idParam(req.params.id);
    await db.transaction(async (tx) => {
      const [row] = await tx.delete(cards).where(eq(cards.id, id)).returning();
      if (!row) throw notFound("card");
      await tx
        .update(cards)
        .set({ position: sql`${cards.position} - 1` })
        .where(and(eq(cards.projectId, row.projectId), eq(cards.status, row.status), gt(cards.position, row.position)));
    });
    res.status(204).end();
  });

  return r;
}
