// import "server-only"; // Temporarily disabled for test compatibility

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL is not set");
    }
    pool = new Pool({ connectionString: databaseUrl, max: 10 });
  }
  return pool;
}

export function getDb() {
  return drizzle(getPool(), { schema, logger: false });
}

export async function withTransaction<T>(fn: (tx: ReturnType<typeof getDb>) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const tx = drizzle(client, { schema, logger: false });
    const result = await fn(tx);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function withTransactionReadOnly<T>(fn: (tx: ReturnType<typeof getDb>) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN READ ONLY");
    const tx = drizzle(client, { schema, logger: false });
    const result = await fn(tx);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}