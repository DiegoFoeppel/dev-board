import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import pg from "pg";
import * as schema from "./schema";

/** Tipo comum a node-postgres (produção) e PGlite (testes). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export function createPgDb(url = process.env.DATABASE_URL): { db: Db; pool: pg.Pool } {
  if (!url) throw new Error("DATABASE_URL não definida (copie .env.example para .env)");
  const pool = new pg.Pool({ connectionString: url });
  return { db: drizzle(pool, { schema }) as unknown as Db, pool };
}

export { schema };
