import { migrate } from "drizzle-orm/node-postgres/migrator";
import path from "node:path";
import { createPgDb } from "./index";

const { db, pool } = createPgDb();
try {
  await migrate(db as never, { migrationsFolder: path.join(import.meta.dirname, "migrations") });
  console.log("migrations ok");
} finally {
  await pool.end();
}
