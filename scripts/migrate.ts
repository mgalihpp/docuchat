import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

config({ path: ".env.local" });
config();

// drizzle-kit migrate gagal tanpa pesan di Supabase; migrator ini menampilkan error asli.
const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1, onnotice: () => {} });
try {
  await sql`create extension if not exists vector`;
  await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
  console.log("Migrasi selesai.");
} catch (e) {
  console.error("GAGAL:", e);
  process.exitCode = 1;
} finally {
  await sql.end();
}
