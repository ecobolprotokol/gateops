import { getSession } from "@/server/auth/session";
import { getActiveActivityByPersonnel } from "@/server/domain/activity";

export async function GET() {
  const sessionResult = await getSession();
  
  if (!sessionResult || sessionResult.account.role !== "PERSONEL") {
    return Response.json({ error: { code: "FORBIDDEN", message: "Akses ditolak." } }, { status: 403 });
  }

  const activeActivity = await getActiveActivityByPersonnel(sessionResult.account.id);
  
  if (activeActivity) {
    return Response.json({ activity: activeActivity });
  }
  
  return Response.json({ activity: null });
}