import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import path from "node:path";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app";
import type { Db } from "./db";
import * as schema from "./db/schema";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(import.meta.dirname, "db/migrations") });
  app = createApp(db as unknown as Db);
});

async function mkProject(name = "Study Hub") {
  const res = await request(app).post("/api/projects").send({ name });
  expect(res.status).toBe(201);
  return res.body as { id: number; slug: string };
}
async function mkCard(slug: string, body: Record<string, unknown>) {
  const res = await request(app).post(`/api/projects/${slug}/cards`).send(body);
  expect(res.status).toBe(201);
  return res.body as { id: number; position: number; status: string; completedAt: string | null };
}
const board = async (slug: string, qs = "") =>
  (await request(app).get(`/api/projects/${slug}/cards${qs}`)).body as {
    cards: { id: number; status: string; position: number; completedAt: string | null; title: string }[];
    counts: Record<string, number>;
  };

describe("health", () => {
  it("responde ok com o banco acessível", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, db: true });
  });
});

describe("projects", () => {
  it("gera slug único, lista contadores e valida", async () => {
    const a = await mkProject("Study Hub");
    const b = await mkProject("Study Hub");
    expect([a.slug, b.slug]).toEqual(["study-hub", "study-hub-2"]);
    await mkCard(a.slug, { title: "x", status: "done" });
    await mkCard(a.slug, { title: "y" });
    const list = (await request(app).get("/api/projects")).body;
    const first = list.find((p: { slug: string }) => p.slug === "study-hub");
    expect(first.counts).toMatchObject({ total: 2, done: 1, todo: 1, doing: 0, backlog: 0 });
    expect((await request(app).post("/api/projects").send({ name: "" })).status).toBe(400);
    expect((await request(app).post("/api/projects").send({ name: "a", repoUrl: "javascript:x" })).status).toBe(400);
  });

  it("PATCH atualiza e DELETE remove em cascata", async () => {
    const p = await mkProject();
    const patched = await request(app).patch(`/api/projects/${p.id}`).send({ wipLimit: 3, repoUrl: "https://github.com/a/b" });
    expect(patched.body).toMatchObject({ wipLimit: 3, repoUrl: "https://github.com/a/b" });
    await mkCard(p.slug, { title: "x" });
    expect((await request(app).delete(`/api/projects/${p.id}`)).status).toBe(204);
    expect((await request(app).get(`/api/projects/${p.slug}/cards`)).status).toBe(404);
    expect((await request(app).delete(`/api/projects/${p.id}`)).status).toBe(404);
  });
});

describe("cards", () => {
  it("cria no fim da coluna e valida branch", async () => {
    const p = await mkProject();
    const c1 = await mkCard(p.slug, { title: "a" });
    const c2 = await mkCard(p.slug, { title: "b" });
    expect([c1.position, c2.position]).toEqual([0, 1]);
    const bad = await request(app).post(`/api/projects/${p.slug}/cards`).send({ title: "z", branchName: "a; rm -rf /" });
    expect(bad.status).toBe(400);
  });

  it("PATCH edita campos e não aceita status", async () => {
    const p = await mkProject();
    const c = await mkCard(p.slug, { title: "a" });
    const res = await request(app)
      .patch(`/api/cards/${c.id}`)
      .send({ title: "novo", checklist: [{ id: "1", text: "t", done: true }], status: "done" });
    expect(res.body.title).toBe("novo");
    expect(res.body.checklist).toHaveLength(1);
    expect(res.body.status).toBe("todo");
  });

  it("filtros q, type e hideOldDone", async () => {
    const p = await mkProject();
    await mkCard(p.slug, { title: "Corrigir parser", type: "bug" });
    await mkCard(p.slug, { title: "outra", notes: "contrato 100%" });
    const old = await mkCard(p.slug, { title: "antigo", status: "done" });
    expect((await board(p.slug, "?type=bug")).cards).toHaveLength(1);
    expect((await board(p.slug, "?q=PARSER")).cards).toHaveLength(1);
    expect((await board(p.slug, "?q=100%25")).cards).toHaveLength(1);
    expect((await board(p.slug, "?q=%25")).cards).toHaveLength(1); // % literal, não wildcard
    // envelhece o done manualmente via reorder impossível; checa que recente permanece
    expect((await board(p.slug, "?hideOldDone=true")).cards.map((c) => c.id)).toContain(old.id);
    const b = await board(p.slug, "?type=bug");
    expect(b.counts.total).toBe(3); // contadores ignoram filtros
  });

  it("DELETE renumera a coluna", async () => {
    const p = await mkProject();
    const a = await mkCard(p.slug, { title: "a" });
    await mkCard(p.slug, { title: "b" });
    await mkCard(p.slug, { title: "c" });
    expect((await request(app).delete(`/api/cards/${a.id}`)).status).toBe(204);
    expect((await board(p.slug)).cards.map((c) => c.position)).toEqual([0, 1]);
    expect((await request(app).delete(`/api/cards/${a.id}`)).status).toBe(404);
  });
});

describe("reorder", () => {
  it("move entre colunas, renumera e controla completedAt", async () => {
    const p = await mkProject();
    const a = await mkCard(p.slug, { title: "a" });
    const b = await mkCard(p.slug, { title: "b" });
    const d = await mkCard(p.slug, { title: "d", status: "doing" });

    const res = await request(app)
      .patch("/api/cards/reorder")
      .send({ columns: [{ status: "todo", cardIds: [b.id] }, { status: "done", cardIds: [a.id] }] });
    expect(res.status).toBe(200);
    const after = await board(p.slug);
    const byId = Object.fromEntries(after.cards.map((c) => [c.id, c]));
    expect(byId[a.id]).toMatchObject({ status: "done", position: 0 });
    expect(byId[a.id]!.completedAt).not.toBeNull();
    expect(byId[b.id]).toMatchObject({ status: "todo", position: 0 });
    expect(byId[d.id]).toMatchObject({ status: "doing", position: 0 });

    await request(app)
      .patch("/api/cards/reorder")
      .send({ columns: [{ status: "done", cardIds: [] }, { status: "todo", cardIds: [a.id, b.id] }] });
    const back = await board(p.slug);
    expect(back.cards.find((c) => c.id === a.id)).toMatchObject({ status: "todo", completedAt: null });
  });

  it("é atômico: payload inválido não altera nada", async () => {
    const p = await mkProject();
    const a = await mkCard(p.slug, { title: "a" });
    const b = await mkCard(p.slug, { title: "b" });
    const before = await board(p.slug);
    // coluna 'todo' incompleta (falta b) → 409, e doing não deve receber a
    const res = await request(app)
      .patch("/api/cards/reorder")
      .send({ columns: [{ status: "doing", cardIds: [a.id] }, { status: "todo", cardIds: [] }] });
    expect(res.status).toBe(409);
    expect(await board(p.slug)).toEqual(before);
    // card inexistente
    const res2 = await request(app)
      .patch("/api/cards/reorder")
      .send({ columns: [{ status: "todo", cardIds: [b.id, a.id, 9999] }] });
    expect(res2.status).toBe(409);
    expect(await board(p.slug)).toEqual(before);
  });

  it("reorder não confunde 'reorder' com :id", async () => {
    expect((await request(app).patch("/api/cards/reorder").send({})).status).toBe(400);
  });
});
