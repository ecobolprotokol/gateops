"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { SidebarMenuItem } from "./navigation-config";
import { ChevronDown } from "lucide-react";

interface SidebarMenuProps {
  items: SidebarMenuItem[];
  pathname: string;
  iconMap: Record<string, React.ReactNode>;
  variant?: "rail" | "full";
  onNavigate?: () => void;
}

function SidebarMenuItemComponent({
  item,
  pathname,
  iconMap,
  variant,
  depth = 0,
  onNavigate,
  groupOpen,
  onGroupToggle,
}: {
  item: SidebarMenuItem;
  pathname: string;
  iconMap: Record<string, React.ReactNode>;
  variant: "rail" | "full";
  depth: number;
  onNavigate?: () => void;
  groupOpen?: boolean;
  onGroupToggle?: () => void;
}) {
  const [expanded, setExpanded] = React.useState<{ pathname: string; open: boolean } | null>(null);
  const groupId = React.useId();
  const hasChildren = item.children && item.children.length > 0;
  const isActive = item.href ? pathname === item.href || pathname.startsWith(item.href + "/") : false;
  const isChildActive = hasChildren
    ? item.children!.some(c => c.href ? pathname === c.href || pathname.startsWith(c.href + "/") : false)
    : false;

  const isOpen = groupOpen ?? (expanded?.pathname === pathname ? expanded.open : isChildActive);


  const rail = variant === "rail";
  const itemBase = cn(
    "flex w-full items-center min-h-11 justify-start gap-3 text-left [&>svg]:shrink-0 rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-200 hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
    rail && "md:justify-center lg:justify-start"
  );

  if (hasChildren) {
    const firstChildHref = item.children!.find(c => c.href)?.href || "#";
    return (
      <div className={cn("group", !rail && "rounded-xl border border-border bg-surface-muted/40 p-0.5", depth > 0 && (rail ? "md:pl-0 lg:pl-4" : "pl-4"))}>
        {rail && (
          <Link
            href={firstChildHref}
            onNavigate={onNavigate}
            className={cn(itemBase, "md:flex lg:hidden", isChildActive ? "bg-surface-muted text-accent" : "text-text-secondary")}
            aria-label={item.label}
          >
            {item.icon && iconMap[item.icon]}
          </Link>
        )}
        <button
          type="button"
          className={cn(
            itemBase,
            rail ? "hidden lg:flex" : "flex",
            isActive || isChildActive ? "text-accent" : "text-text-primary"
          )}
          onClick={onGroupToggle ?? (() => setExpanded({ pathname, open: !isOpen }))}
          aria-expanded={isOpen}
          aria-controls={groupId}
        >
          {item.icon && iconMap[item.icon]}
          <span className={cn("min-w-0 flex-1 text-left font-semibold", rail && "md:hidden lg:inline")}>{item.label}</span>
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", rail && "hidden lg:block", isOpen && "rotate-180")} />
        </button>
        <div
          className={cn(
            "overflow-hidden transition-all duration-200",
            rail && "md:mt-1",
            rail && (isOpen ? "lg:mt-1 lg:max-h-96 lg:opacity-100" : "lg:max-h-0 lg:opacity-0"),
            !rail && (isOpen ? "mb-1 space-y-0.5 border-l border-border ml-5 pl-2" : "hidden"),
            rail && !isOpen && "lg:invisible"
          )}
          id={groupId}
          role="group"
          aria-label={item.label}
        >
          {item.children!.map(child => (
            <SidebarMenuItemComponent
              key={child.href || child.label}
              item={child}
              pathname={pathname}
              iconMap={iconMap}
              variant={variant}
              depth={depth + 1}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <Link
      href={item.href || "#"}
      onNavigate={onNavigate}
      className={cn(
        itemBase,
        depth > 0 && (rail ? "md:pl-0 lg:pl-8" : "min-h-10 px-2 text-[13px] [&>svg]:h-4 [&>svg]:w-4"),
        isActive ? "bg-surface-muted font-semibold text-accent" : "text-text-secondary hover:text-text-primary"
      )}
      aria-current={isActive ? "page" : undefined}
      aria-label={item.label}
    >
      {item.icon && iconMap[item.icon]}
      <span className={cn(rail && "md:hidden lg:inline")}>{item.label}</span>
    </Link>
  );
}

export function SidebarMenu({ items, pathname, iconMap, variant = "rail", onNavigate }: SidebarMenuProps) {
  const [selection, setSelection] = React.useState<{ pathname: string; group: string | null } | null>(null);
  const activeGroup = items.find(item => item.children?.some(child => child.href && (pathname === child.href || pathname.startsWith(child.href + "/"))))?.label ?? null;
  const openGroup = selection?.pathname === pathname ? selection.group : activeGroup;
  return (
    <>
      {items.map(item => (
        <SidebarMenuItemComponent
          key={item.href || item.label}
          item={item}
          pathname={pathname}
          iconMap={iconMap}
          variant={variant}
          depth={0}
          groupOpen={variant === "full" ? openGroup === item.label : undefined}
          onGroupToggle={variant === "full" ? () => setSelection({ pathname, group: openGroup === item.label ? null : item.label }) : undefined}
          onNavigate={onNavigate}
        />
      ))}
    </>
  );
}