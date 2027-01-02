"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { SidebarMenu } from "./sidebar-menu";
import type { SidebarMenuItem } from "./navigation-config";
import { menuItems } from "./navigation-config";
import { iconMap } from "./navigation-icons";
import { logoutAction } from "@/app/actions/auth";
import { stopNativeGps } from "@/lib/native-gps";
import { Menu, LogOut, X } from "lucide-react";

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
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-border bg-surface px-4 md:hidden">
        <Link href={role === "SUPER_ADMIN" ? "/kesatrian" : "/"} className="text-lg font-semibold tracking-tight text-text-primary">
          Kesatrian
        </Link>
        <Dialog.Trigger asChild>
        <Button variant="ghost" size="icon" className="rounded-xl bg-surface-muted" aria-label="Buka menu">
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
        </Dialog.Trigger>
      </header>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-[320px] max-w-[85vw] flex-col overflow-hidden bg-surface px-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] text-text-primary shadow-xl">
          <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
            <div>
              <Dialog.Title className="text-lg font-semibold tracking-tight">Kesatrian</Dialog.Title>
              <Dialog.Description className="text-xs text-text-secondary">Navigasi aplikasi</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" className="rounded-xl bg-surface-muted" aria-label="Tutup menu">
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain" aria-label="Menu navigasi">
          <SidebarMenu items={items} pathname={pathname} iconMap={iconMap} variant="full" onNavigate={() => setOpen(false)} />
        </nav>
        <div className="mt-3 flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface-muted p-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface font-semibold">{user.nama.charAt(0).toUpperCase()}</div>
          <div className="min-w-0">
          <p className="truncate text-sm font-medium text-text-primary">{user.nama}</p>
          <p className="text-label-sm capitalize text-text-secondary">
            {user.role === "PERSIT" ? "Keluarga" : user.role.toLowerCase().replace("_", " ")}
          </p>
          </div>
          </div>
          <Button variant="outline" size="icon" className="shrink-0 rounded-xl" onClick={handleLogout} aria-label="Keluar" title="Keluar">
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
