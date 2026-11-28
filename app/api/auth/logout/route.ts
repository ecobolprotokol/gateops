import { getSession, clearSessionCookie, revokeAllSessions } from "@/server/auth/session";

export async function POST() {
  const session = await getSession();

  if (session) {
    await revokeAllSessions(session.account.id);
    await clearSessionCookie();
  }

  return Response.json({ success: true });
}