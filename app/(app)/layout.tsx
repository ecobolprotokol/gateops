import { getSession } from "@/server/auth/session";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { MobileTopbar } from "@/components/layout/mobile-topbar";
import { PageGuide } from "@/components/help/page-guide";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default async function AppLayout({ children }: AppLayoutProps) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const { account } = session;
  const isAdmin = ["SUPER_ADMIN", "KOMANDAN"].includes(account.role);

  return (
    <div className="min-h-screen bg-background">
      {isAdmin && (
        <>
          <Sidebar role={account.role} user={{ nama: account.nama, role: account.role }} />
          <MobileTopbar role={account.role as "SUPER_ADMIN" | "KOMANDAN"} user={{ nama: account.nama, role: account.role }} />
        </>
      )}
      <main
        className={
          isAdmin
            ? "md:ml-[72px] lg:ml-[260px]"
            : undefined
        }
      >
        <div className="mx-auto w-full max-w-[1200px] p-4 pb-24 lg:p-6 lg:pb-6">
          <PageGuide />
          {children}
        </div>
        {["PERSONEL", "PERSIT"].includes(account.role) && (
          <MobileBottomNav role={account.role} />
        )}
      </main>
    </div>
  );
}