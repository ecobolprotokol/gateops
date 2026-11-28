import { getSession } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default async function AppLayout({ children }: AppLayoutProps) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const { account } = session;

  return (
    <div className="min-h-screen bg-background flex">
      {["SUPER_ADMIN", "KOMANDAN"].includes(account.role) && (
        <Sidebar role={account.role} user={{ nama: account.nama, role: account.role }} onLogout={() => {}} />
      )}
      <main className={["SUPER_ADMIN", "KOMANDAN"].includes(account.role) ? "lg:ml-64" : ""} style={{ flex: 1 }}>
        <div className="p-4 lg:p-6 max-w-[1200px] mx-auto w-full">
          {children}
        </div>
        {["PERSONEL", "PERSIT"].includes(account.role) && (
          <MobileBottomNav role={account.role} />
        )}
      </main>
    </div>
  );
}