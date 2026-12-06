import { createApp } from "./app";
import { createPgDb } from "./db";

const { db } = createPgDb();
const port = Number(process.env.PORT ?? 3001);
createApp(db).listen(port, () => console.log(`DevBoard API em http://localhost:${port}`));
