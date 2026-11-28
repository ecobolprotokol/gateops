import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";

export default async function Home() {
  const session = await getSession();

  if (session) {
    const { account } = session;
    switch (account.role) {
      case "SUPER_ADMIN":
      case "KOMANDAN":
        redirect("/komando");
      case "PERSONEL":
        redirect("/beranda");
      case "PERSIT":
        redirect("/keluarga");
    }
  }

  redirect("/login");
}