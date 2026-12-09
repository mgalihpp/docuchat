import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local" });
config();

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
await sql`create extension if not exists vector`;
console.log("pgvector aktif");
await sql.end();
