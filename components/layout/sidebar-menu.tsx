"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronRight } from "lucide-react";

export interface SidebarMenuItem {
  label: string;
  href?: string;
  icon?: string;
  children?: SidebarMenuItem[];
}

interface SidebarMenuProps {
  items: SidebarMenuItem[];
  pathname: string;
  iconMap: Record<string, React.ReactNode>;
}

function SidebarMenuItemComponent({
  item,
  pathname,
  iconMap,
  depth = 0,
}: {
  item: SidebarMenuItem;
  pathname: string;
  iconMap: Record<string, React.ReactNode>;
  depth: number;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const hasChildren = item.children && item.children.length > 0;
  const isActive = item.href ? pathname === item.href || pathname.startsWith(item.href + "/") : false;
  const isChildActive = hasChildren ? item.children!.some(c => pathname === c.href || pathname.startsWith((c.href || "") + "/")) : false;

  if (hasChildren) {
    return (
      <div className={cn("group", depth > 0 && "pl-4")}>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-sm font-medium transition-colors hover:bg-accent/10 hover:text-accent focus:bg-accent/10 focus:text-accent focus:outline-none",
            isActive || isChildActive ? "bg-accent/10 text-accent" : "text-text-secondary"
          )}
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
        >
          {item.icon && iconMap[item.icon]}
          <span className="flex-1">{item.label}</span>
          <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
        </button>
        <div
          className={cn(
            "overflow-hidden transition-all duration-200",
            isOpen ? "max-h-96 opacity-100 mt-1" : "max-h-0 opacity-0"
          )}
          role="group"
          aria-label={item.label}
        >
          {item.children!.map(child => (
            <SidebarMenuItemComponent key={child.href || child.label} item={child} pathname={pathname} iconMap={iconMap} depth={depth + 1} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <Link
      href={item.href || "#"}
      className={cn(
        "flex items-center gap-2 rounded-[8px] px-2 py-1.5 text-sm font-medium transition-colors hover:bg-accent/10 hover:text-accent focus:bg-accent/10 focus:text-accent focus:outline-none",
        depth > 0 && "pl-8",
        isActive ? "bg-accent/10 text-accent" : "text-text-secondary hover:text-text-primary"
      )}
      aria-current={isActive ? "page" : undefined}
    >
      {item.icon && iconMap[item.icon]}
      <span>{item.label}</span>
    </Link>
  );
}

export function SidebarMenu({ items, pathname, iconMap }: SidebarMenuProps) {
  return (
    <>
      {items.map(item => (
        <SidebarMenuItemComponent key={item.href || item.label} item={item} pathname={pathname} iconMap={iconMap} depth={0} />
      ))}
    </>
  );
}