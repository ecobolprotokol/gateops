"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SidebarMenu } from "./sidebar-menu";
import { logoutAction } from "@/app/actions/auth";
import { stopNativeGps } from "@/lib/native-gps";
import { iconMap } from "./navigation-icons";
import { menuItems, type AppRole, type SidebarMenuItem } from "./navigation-config";
import { PanelLeftClose } from "lucide-react";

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
    <aside className="fixed left-0 top-0 z-40 hidden h-full w-[260px] flex-col border-r border-border bg-surface/80 backdrop-blur-[20px] transition-transform duration-200 md:flex">
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        <Link href="/" className="text-page-title font-semibold tracking-tight">Yonzipur 9/LLB</Link>
        <Button variant="ghost" size="icon" onClick={onToggle} aria-label="Tutup menu samping" title="Tutup menu">
          <PanelLeftClose className="h-5 w-5" />
        </Button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-4" aria-label="Menu navigasi">
        <SidebarMenu items={items} pathname={pathname} iconMap={iconMap} variant="full" />
      </nav>
      <div className="hidden border-t border-border p-4 lg:block">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/10">
            <span className="text-sm font-medium text-accent">{user.nama.charAt(0).toUpperCase()}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-text-primary">{user.nama}</p>
            <p className="text-label-sm capitalize text-text-secondary">{user.role === "PERSIT" ? "Keluarga" : user.role.toLowerCase().replace("_", " ")}</p>
          </div>
        </div>
        <Button variant="outline" className="mt-3 w-full" onClick={handleLogout}>
          Keluar
        </Button>
      </div>
    </aside>
  );
}