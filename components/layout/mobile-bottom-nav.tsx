"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Home, History, Settings, type LucideIcon } from "lucide-react";

interface MobileBottomNavProps {
  role: "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT";
}

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const navItems: NavItem[] = [
  { label: "Beranda", href: "/beranda", icon: Home },
  { label: "Riwayat", href: "/keluar-masuk/riwayat", icon: History },
  { label: "Pengaturan", href: "/pengaturan", icon: Settings },
];

export function MobileBottomNav({ role }: MobileBottomNavProps) {
  const pathname = usePathname();

  if (role !== "PERSONEL" && role !== "PERSIT") return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-[20px] lg:hidden"
      aria-label="Navigasi mobile"
    >
      <div className="grid grid-cols-3">
        {navItems.map(item => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 px-2 py-2 text-label-sm transition-colors duration-200",
                isActive ? "font-semibold text-accent" : "text-text-secondary"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
