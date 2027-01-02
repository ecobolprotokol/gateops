import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";
import { ServiceLauncher } from "@/components/layout/service-launcher";

export default async function KesatrianHome() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.account.role !== "SUPER_ADMIN") redirect("/");
  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-text-secondary">Beranda</p>
        <h1 className="mt-1 text-2xl font-semibold text-text-primary">Kesatrian</h1>
        <p className="mt-2 text-sm text-text-secondary">Selamat datang, {session.account.nama}.</p>
      </header>
      <ServiceLauncher role="SUPER_ADMIN" />
    </div>
  );
}
