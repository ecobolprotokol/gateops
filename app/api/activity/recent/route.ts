import { getSession } from "@/server/auth/session";
import { getRecentActivitiesForPersonnel } from "@/server/domain/activity";

export async function GET() {
  const sessionResult = await getSession();
  
  if (!sessionResult || sessionResult.account.role !== "PERSONEL") {
    return Response.json({ error: { code: "FORBIDDEN", message: "Akses ditolak." } }, { status: 403 });
  }

  const activities = await getRecentActivitiesForPersonnel(sessionResult.account.id, 10);
  
  return Response.json({ activities });
}