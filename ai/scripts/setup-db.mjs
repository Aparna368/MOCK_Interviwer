import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import pg from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));
const schema = readFileSync(join(__dirname, "../src/lib/db/schema.sql"), "utf-8");

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Set DATABASE_URL before running db:setup");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString });
await pool.query(schema);
await pool.end();
console.log("Database schema applied successfully.");
