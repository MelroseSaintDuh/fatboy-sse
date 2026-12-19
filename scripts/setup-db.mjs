// Applies supabase/schema.sql. Usage: npm run db:setup
import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const file = path.resolve("supabase/schema.sql");
const sql = await fs.readFile(file, "utf8");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Add it to .env.local first.");
  process.exit(1);
}
const connectionString = process.env.DATABASE_URL.replace(/([?&])sslmode=require\b/, "").replace(/\?$/, "");
const pool = new pg.Pool({
  connectionString,
  ssl: connectionString.includes("supabase") ? { rejectUnauthorized: false } : undefined,
  connectionTimeoutMillis: 15000,
  max: 1,
});
try {
  await pool.query(sql);
  console.log("Schema applied.");
} catch (err) {
  console.error("Schema failed:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
