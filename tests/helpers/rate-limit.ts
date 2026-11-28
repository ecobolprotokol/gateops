import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { rateLimits } from "../../server/db/schema";

export async function clearRateLimits() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || "postgresql://gateops:gateops@localhost:5432/gateops",
  });
  const db = drizzle(pool);
  await db.delete(rateLimits);
  await pool.end();
}