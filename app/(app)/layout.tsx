import { getSession } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/layout/admin-shell";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default async function AppLayout({ children }: AppLayoutProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { account } = session;
  const isAdmin = ["SUPER_ADMIN", "KOMANDAN"].includes(account.role);

  if (isAdmin) {
    return (
      <AdminShell role={account.role as "SUPER_ADMIN" | "KOMANDAN"} user={{ nama: account.nama, role: account.role }}>
        {children}
      </AdminShell>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/80 px-4 backdrop-blur-[20px]">
        <span className="text-base font-semibold tracking-tight">Yonzipur 9/LLB</span>
        <a href="/pengaturan" className="text-sm text-accent">Pengaturan</a>
      </header>
      <main>
        <div className="mx-auto w-full max-w-[1200px] p-4 pb-24 lg:p-6 lg:pb-6">{children}</div>
        {["PERSONEL", "PERSIT"].includes(account.role) && <MobileBottomNav role={account.role} />}
      </main>
    </div>
  );
}
