import express from "express";
import fs from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import type { Db } from "./db";
import { errorHandler, HttpError } from "./errors";
import { cardsRouter } from "./routes/cards";
import { projectsRouter } from "./routes/projects";

export function createApp(db: Db) {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", async (_req, res) => {
    try {
      await db.execute(sql`select 1`);
      res.json({ ok: true, db: true });
    } catch {
      res.status(503).json({ ok: false, db: false });
    }
  });
  app.use("/api/projects", projectsRouter(db));
  app.use("/api/cards", cardsRouter(db));
  app.use("/api", (_req, _res, next) => next(new HttpError(404, "not_found", "route not found")));

  const clientDir = path.resolve(import.meta.dirname, "../dist/client");
  if (fs.existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(clientDir, "index.html")));
  }

  app.use(errorHandler);
  return app;
}
