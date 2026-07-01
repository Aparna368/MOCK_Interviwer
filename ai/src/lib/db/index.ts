import { Pool } from "pg";

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("Missing DATABASE_URL environment variable");
    }
    pool = new Pool({ connectionString });
  }
  return pool;
}

export async function initDb() {
  const fs = await import("fs/promises");
  const path = await import("path");
  const schemaPath = path.join(process.cwd(), "src/lib/db/schema.sql");
  const schema = await fs.readFile(schemaPath, "utf-8");
  const db = getPool();
  await db.query(schema);
}
