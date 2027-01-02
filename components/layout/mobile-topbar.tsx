"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { SidebarMenu } from "./sidebar-menu";
import type { SidebarMenuItem } from "./navigation-config";
import { menuItems } from "./navigation-config";
import { iconMap } from "./navigation-icons";
import { logoutAction } from "@/app/actions/auth";
import { stopNativeGps } from "@/lib/native-gps";
import { Menu } from "lucide-react";

interface MobileTopbarProps {
  role: "SUPER_ADMIN" | "KOMANDAN";
  user: { nama: string; role: string };
}

export function MobileTopbar({ role, user }: MobileTopbarProps) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const items: SidebarMenuItem[] = menuItems[role] || [];

  const handleLogout = async () => {
    stopNativeGps();
    await logoutAction();
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-border bg-surface px-4 md:hidden">
        <Link href={role === "SUPER_ADMIN" ? "/kesatrian" : "/"} className="text-lg font-semibold tracking-tight text-text-primary">
          Kesatrian
        </Link>
        <Button variant="ghost" size="icon" className="rounded-xl bg-surface-muted" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open}>
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
      </header>
      <SheetContent open={open} onOpenChange={setOpen} side="left" className="flex h-dvh w-[320px] max-w-[85vw] flex-col gap-0 overflow-hidden bg-surface p-4 text-text-primary" heading={
        <div>
          <p className="text-lg font-semibold tracking-tight">Kesatrian</p>
          <p className="text-xs text-text-secondary">Navigasi aplikasi</p>
        </div>
      }>
        <nav className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain pr-1" aria-label="Menu navigasi">
          <SidebarMenu items={items} pathname={pathname} iconMap={iconMap} variant="full" onNavigate={() => setOpen(false)} />
        </nav>
        <div className="mt-4 shrink-0 rounded-2xl border border-border bg-surface-muted p-3">
          <div className="flex items-center gap-3 px-2 py-1">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface font-semibold">{user.nama.charAt(0).toUpperCase()}</div>
          <div className="min-w-0">
          <p className="truncate text-sm font-medium text-text-primary">{user.nama}</p>
          <p className="text-label-sm capitalize text-text-secondary">
            {user.role === "PERSIT" ? "Keluarga" : user.role.toLowerCase().replace("_", " ")}
          </p>
          </div>
          </div>
          <Button variant="outline" className="mt-3 w-full rounded-xl" onClick={handleLogout}>
            Keluar
          </Button>
        </div>
      </SheetContent>
    </>
  );
}
