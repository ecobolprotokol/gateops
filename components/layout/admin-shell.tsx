"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ServiceLauncher } from "./service-launcher";
import { AdminBottomNav } from "./admin-bottom-nav";
import { PanelLeftOpen } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileTopbar } from "@/components/layout/mobile-topbar";
import { PageGuide } from "@/components/help/page-guide";
import { Button } from "@/components/ui/button";

interface AdminShellProps {
  children: React.ReactNode;
  role: "SUPER_ADMIN" | "KOMANDAN";
  user: { nama: string; role: string };
}

export function AdminShell({ children, role, user }: AdminShellProps) {
  const [menuOpen, setMenuOpen] = React.useState(true);
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-surface">
      {menuOpen ? (
        <Sidebar role={role} user={user} onToggle={() => setMenuOpen(false)} />
      ) : null}
      <MobileTopbar role={role} user={user} />
      <main className={`transition-[margin] duration-200 motion-reduce:transition-none ${menuOpen ? "md:ml-[260px]" : "md:ml-0"}`}>
        {!menuOpen && (
          <header className="hidden min-h-16 items-center gap-3 border-b border-border bg-surface px-4 md:flex lg:px-6">
        <Button
          variant="outline"
          size="icon"
          className="shrink-0 rounded-xl"
          onClick={() => setMenuOpen(true)}
          aria-label="Buka menu samping"
          title="Buka menu"
        >
          <PanelLeftOpen className="h-5 w-5" />
        </Button>
          <span className="text-lg font-semibold tracking-tight text-text-primary">Kesatrian</span>
          </header>
        )}
        <PageGuide />
        <div className="mx-auto w-full max-w-[1200px] p-4 pb-[calc(6rem_+_env(safe-area-inset-bottom))] md:pb-6 lg:p-6">
          {pathname === "/komando" && role === "SUPER_ADMIN" && (
            <div className="mb-4"><ServiceLauncher role={role} /></div>
          )}
          {children}
        </div>
      </main>
      {role === "SUPER_ADMIN" && (pathname === "/kesatrian" || pathname.startsWith("/pengelolaan/berita") || pathname === "/pengaturan") && <AdminBottomNav />}
    </div>
  );
}
