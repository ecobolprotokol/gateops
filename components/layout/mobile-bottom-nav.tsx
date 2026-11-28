"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Home, QrCode, History, Settings, Users, type LucideIcon } from "lucide-react";

interface MobileBottomNavProps {
  role: "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT";
}

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const personelItems: NavItem[] = [
  { label: "Beranda", href: "/beranda", icon: Home },
  { label: "Scan QR", href: "/keluar-masuk/scan", icon: QrCode },
  { label: "Riwayat", href: "/keluar-masuk/riwayat", icon: History },
  { label: "Pengaturan", href: "/pengaturan", icon: Settings },
];

const persitItems: NavItem[] = [
  { label: "Beranda", href: "/beranda", icon: Home },
  { label: "Scan QR", href: "/keluar-masuk/scan", icon: QrCode },
  { label: "Riwayat", href: "/keluar-masuk/riwayat", icon: History },
  { label: "Keluarga", href: "/keluarga", icon: Users },
  { label: "Pengaturan", href: "/pengaturan", icon: Settings },
];

export function MobileBottomNav({ role }: MobileBottomNavProps) {
  const pathname = usePathname();

  if (role === "SUPER_ADMIN" || role === "KOMANDAN") {
    return null;
  }

  const items = role === "PERSONEL" ? personelItems : persitItems;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-[20px] border-t border-border lg:hidden"
      aria-label="Navigasi mobile"
    >
      <div className={`grid ${items.length === 5 ? "grid-cols-5" : "grid-cols-4"}`}>
        {items.map(item => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-2 py-2.5 text-label-sm transition-colors duration-200",
                isActive ? "text-accent" : "text-text-secondary"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}