"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { QrCode, Home, History } from "lucide-react";

interface MobileBottomNavProps {
  role: "PERSONEL" | "PERSIT" | "SUPER_ADMIN" | "KOMANDAN";
}

export function MobileBottomNav({ role }: MobileBottomNavProps) {
  const pathname = usePathname();

  if (role !== "PERSONEL" && role !== "PERSIT") return null;

  if (role === "PERSIT") {
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-[20px] lg:hidden" aria-label="Navigasi utama">
        <div className="grid grid-cols-1">
          <Link href="/keluarga" className="flex min-h-14 flex-col items-center justify-center gap-1 px-2 py-2 text-label-sm text-text-secondary hover:text-text-primary">
            Keluarga
          </Link>
        </div>
      </nav>
    );
  }

  const tabs = [
    { label: "Beranda", href: "/beranda", icon: Home },
    { label: "Scan", href: "/keluar-masuk/scan", icon: QrCode, center: true },
    { label: "Riwayat", href: "/keluar-masuk/riwayat", icon: History },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-[20px] lg:hidden" aria-label="Navigasi utama">
      <div className="grid grid-cols-3 items-end">
        {tabs.map(tab => {
          const isActive = pathname === tab.href || pathname.startsWith(tab.href + "/");
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 px-2 py-2 text-label-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent",
                isActive ? "font-semibold text-accent" : "text-text-secondary hover:text-text-primary"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {tab.center ? (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-lg">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
              ) : (
                <Icon className="h-5 w-5" aria-hidden="true" />
              )}
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
