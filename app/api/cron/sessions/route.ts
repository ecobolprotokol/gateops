import { getDb } from "@/server/db/client";
import { sessions } from "@/server/db/schema";
import { eq, lt } from "drizzle-orm";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const result = await getDb().delete(sessions).where(lt(sessions.expiresAt, sevenDaysAgo));

    return Response.json({ success: true, deleted: result.rowCount ?? 0 });
  } catch {
    return Response.json({ error: "Internal error" }, { status: 500 });
  }
}