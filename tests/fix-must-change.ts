import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { accounts } from "../server/db/schema";
import { eq } from "drizzle-orm";

async function main() {
  const pool = new Pool({ connectionString: "postgresql://postgres:postgres@localhost:5432/gateops" });
  const db = drizzle(pool);

  await db.update(accounts).set({ mustChangePassword: false }).where(eq(accounts.nrp, "100000"));
  await db.update(accounts).set({ mustChangePassword: false }).where(eq(accounts.nrp, "200001"));
  await db.update(accounts).set({ mustChangePassword: false }).where(eq(accounts.nrp, "200002"));
  await db.update(accounts).set({ mustChangePassword: false }).where(eq(accounts.nrp, "200003"));
  await db.update(accounts).set({ mustChangePassword: false }).where(eq(accounts.nrp, "300001"));
  await db.update(accounts).set({ mustChangePassword: false }).where(eq(accounts.nrp, "400001"));

  console.log("Updated mustChangePassword to false for all test accounts");
  await pool.end();
}

main().catch(console.error);