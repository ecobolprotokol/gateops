"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { menuItems, type AppRole, type SidebarMenuItem } from "@/components/layout/navigation-config";
import { iconMap } from "@/components/layout/navigation-icons";

interface MobileBottomNavProps {
  role: AppRole;
}

export function MobileBottomNav({ role }: MobileBottomNavProps) {
  const pathname = usePathname();

  if (role !== "PERSONEL" && role !== "PERSIT") return null;

  const items = menuItems[role].filter((item): item is SidebarMenuItem & { href: string } => Boolean(item.href));
  const gridColumns = role === "PERSONEL" ? "grid-cols-4" : "grid-cols-2";

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-[20px] lg:hidden"
      aria-label="Navigasi utama"
    >
      <div className={cn("grid", gridColumns)}>
        {items.map(item => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 px-2 py-2 text-label-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent",
                isActive ? "font-semibold text-accent" : "text-text-secondary hover:text-text-primary"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {item.icon ? iconMap[item.icon] : null}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
