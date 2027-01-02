"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SidebarMenu } from "./sidebar-menu";
import { logoutAction } from "@/app/actions/auth";
import { stopNativeGps } from "@/lib/native-gps";
import { iconMap } from "./navigation-icons";
import { menuItems, type AppRole } from "./navigation-config";
import { PanelLeftClose, LogOut } from "lucide-react";

interface SidebarProps {
  role: AppRole;
  user: { nama: string; role: string };
  onToggle: () => void;
}


export function Sidebar({ role, user, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const items = menuItems[role] || [];

  const handleLogout = async () => {
    stopNativeGps();
    await logoutAction();
  };

  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-full w-[260px] flex-col border-r border-border bg-surface transition-transform duration-200 md:flex">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
        <Link href={role === "SUPER_ADMIN" ? "/kesatrian" : "/"} className="text-lg font-semibold tracking-tight text-text-primary">Kesatrian</Link>
        <Button variant="ghost" size="icon" className="rounded-xl bg-surface-muted" onClick={onToggle} aria-label="Tutup menu samping" title="Tutup menu">
          <PanelLeftClose className="h-5 w-5" />
        </Button>
      </div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-3" aria-label="Menu navigasi">
        <SidebarMenu items={items} pathname={pathname} iconMap={iconMap} variant="full" />
      </nav>
      <div className="m-3 flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface-muted p-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface">
            <span className="text-sm font-medium text-text-primary">{user.nama.charAt(0).toUpperCase()}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-text-primary">{user.nama}</p>
            <p className="text-label-sm capitalize text-text-secondary">{user.role === "PERSIT" ? "Keluarga" : user.role.toLowerCase().replace("_", " ")}</p>
          </div>
        </div>
        <Button variant="outline" size="icon" className="shrink-0 rounded-xl" onClick={handleLogout} aria-label="Keluar" title="Keluar">
          <LogOut className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>
    </aside>
  );
}