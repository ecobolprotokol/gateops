"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Newspaper, Settings } from "lucide-react";

const links = [
  { href: "/kesatrian", label: "Beranda", Icon: Home },
  { href: "/pengelolaan/berita", label: "Connect", Icon: Newspaper },
  { href: "/pengaturan", label: "Pengaturan", Icon: Settings },
];

export function AdminBottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigasi layanan administratif" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {links.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs ${active ? "text-accent font-semibold" : "text-text-secondary"}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
