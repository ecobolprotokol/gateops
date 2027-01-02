"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Settings } from "lucide-react";
import { availableServiceModules } from "@/core/modules/registry";
import { iconMap } from "./navigation-icons";

const links = [
  { href: "/kesatrian", label: "Beranda", icon: <Home className="h-5 w-5" aria-hidden="true" /> },
  ...availableServiceModules("SUPER_ADMIN").map(module => ({ ...module, icon: iconMap[module.icon] })),
  { href: "/pengaturan", label: "Pengaturan", icon: <Settings className="h-5 w-5" aria-hidden="true" /> },
];

export function AdminBottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigasi layanan administratif" className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)_+_0.5rem)] z-30 flex gap-1 rounded-2xl border border-border bg-surface p-1.5 shadow-lg md:hidden">
      {links.map(({ href, label, icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${active ? "bg-surface-muted text-accent font-semibold" : "text-text-secondary hover:bg-surface-muted"}`}>
            <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
