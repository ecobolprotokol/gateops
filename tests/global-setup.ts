import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { rateLimits } from "../server/db/schema";

export default async function globalSetup() {
  console.log("Global setup: clearing rate limits...");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/gateops",
  });
  const db = drizzle(pool);
  await db.delete(rateLimits);
  await pool.end();
  console.log("Global setup complete");
}