import { Router } from "express";
import { and, asc, eq, gt, ilike, ne, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "../db";
import { cards, projects } from "../db/schema";
import { HttpError, notFound } from "../errors";
import { toCardDTO, toProjectDTO } from "../serialize";
import { OLD_DONE_DAYS } from "../../shared/constants";
import { countByStatus, uniqueSlug } from "../../shared/rules";
import {
  cardsQuerySchema,
  createCardSchema,
  createProjectSchema,
  updateProjectSchema,
  type BoardDTO,
  type ProjectWithCounts,
} from "../../shared/schemas";

const emptyCounts = () => ({ total: 0, backlog: 0, todo: 0, doing: 0, done: 0 });
const idParam = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, "bad_id", "invalid id");
  return n;
};
const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

export function projectsRouter(db: Db) {
  const r = Router();

  r.get("/", async (_req, res) => {
    const [rows, grouped] = await Promise.all([
      db.select().from(projects).orderBy(asc(projects.name)),
      db
        .select({ projectId: cards.projectId, status: cards.status, n: sql<number>`count(*)::int` })
        .from(cards)
        .groupBy(cards.projectId, cards.status),
    ]);
    const counts = new Map<number, ReturnType<typeof emptyCounts>>();
    for (const g of grouped) {
      const c = counts.get(g.projectId) ?? emptyCounts();
      c[g.status] = g.n;
      c.total += g.n;
      counts.set(g.projectId, c);
    }
    const out: ProjectWithCounts[] = rows.map((p) => ({
      ...toProjectDTO(p),
      counts: counts.get(p.id) ?? emptyCounts(),
    }));
    res.json(out);
  });

  r.post("/", async (req, res) => {
    const body = createProjectSchema.parse(req.body);
    const created = await db.transaction(async (tx) => {
      const existing = await tx.select({ slug: projects.slug }).from(projects);
      const [row] = await tx
        .insert(projects)
        .values({
          name: body.name,
          slug: uniqueSlug(body.name, existing.map((e) => e.slug)),
          repoUrl: body.repoUrl ?? null,
          defaultBranch: body.defaultBranch ?? "main",
          wipLimit: body.wipLimit ?? 2,
        })
        .returning();
      return row!;
    });
    res.status(201).json({ ...toProjectDTO(created), counts: emptyCounts() });
  });

  r.patch("/:id", async (req, res) => {
    const id = idParam(req.params.id);
    const body = updateProjectSchema.parse(req.body);
    if (Object.keys(body).length === 0) throw new HttpError(400, "empty_patch", "nothing to update");
    const [row] = await db.update(projects).set(body).where(eq(projects.id, id)).returning();
    if (!row) throw notFound("project");
    res.json(toProjectDTO(row));
  });

  r.delete("/:id", async (req, res) => {
    const id = idParam(req.params.id);
    const deleted = await db.delete(projects).where(eq(projects.id, id)).returning({ id: projects.id });
    if (deleted.length === 0) throw notFound("project");
    res.status(204).end();
  });

  r.get("/:slug/cards", async (req, res) => {
    const query = cardsQuerySchema.parse(req.query);
    const [project] = await db.select().from(projects).where(eq(projects.slug, req.params.slug));
    if (!project) throw notFound("project");

    const all = await db
      .select()
      .from(cards)
      .where(eq(cards.projectId, project.id))
      .orderBy(asc(cards.status), asc(cards.position));
    // contadores sempre sobre TODOS os cards (independem de filtros)
    const counts = countByStatus(all);

    const conds: SQL[] = [eq(cards.projectId, project.id)];
    if (query.type) conds.push(eq(cards.type, query.type));
    if (query.q) {
      const pattern = `%${escapeLike(query.q)}%`;
      conds.push(or(ilike(cards.title, pattern), ilike(cards.notes, pattern))!);
    }
    if (query.hideOldDone) {
      const cutoff = new Date(Date.now() - OLD_DONE_DAYS * 86_400_000);
      // esconde done com completedAt < cutoff (nulls permanecem visíveis)
      conds.push(or(ne(cards.status, "done"), sql`${cards.completedAt} is null`, gt(cards.completedAt, cutoff))!);
    }
    const rows =
      conds.length === 1
        ? all
        : await db.select().from(cards).where(and(...conds)).orderBy(asc(cards.status), asc(cards.position));

    const body: BoardDTO = { project: toProjectDTO(project), cards: rows.map(toCardDTO), counts };
    res.json(body);
  });

  r.post("/:slug/cards", async (req, res) => {
    const body = createCardSchema.parse(req.body);
    const created = await db.transaction(async (tx) => {
      const [project] = await tx.select().from(projects).where(eq(projects.slug, req.params.slug));
      if (!project) throw notFound("project");
      const [{ next }] = (await tx
        .select({ next: sql<number>`coalesce(max(${cards.position}) + 1, 0)::int` })
        .from(cards)
        .where(and(eq(cards.projectId, project.id), eq(cards.status, body.status)))) as [{ next: number }];
      const [row] = await tx
        .insert(cards)
        .values({
          projectId: project.id,
          title: body.title,
          status: body.status,
          type: body.type,
          priority: body.priority,
          position: next,
          branchName: body.branchName ?? null,
          notes: body.notes ?? null,
          checklist: body.checklist,
          completedAt: body.status === "done" ? new Date() : null,
        })
        .returning();
      return row!;
    });
    res.status(201).json(toCardDTO(created));
  });

  return r;
}

