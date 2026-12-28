"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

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
  variant?: "rail" | "full";
}

function SidebarMenuItemComponent({
  item,
  pathname,
  iconMap,
  variant,
  depth = 0,
}: {
  item: SidebarMenuItem;
  pathname: string;
  iconMap: Record<string, React.ReactNode>;
  variant: "rail" | "full";
  depth: number;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const hasChildren = item.children && item.children.length > 0;
  const isActive = item.href ? pathname === item.href || pathname.startsWith(item.href + "/") : false;
  const isChildActive = hasChildren
    ? item.children!.some(c => c.href ? pathname === c.href || pathname.startsWith(c.href + "/") : false)
    : false;

  React.useEffect(() => {
    if (isChildActive) setIsOpen(true);
  }, [isChildActive]);

  const rail = variant === "rail";
  const itemBase = cn(
    "flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-sm font-medium transition-colors duration-200 hover:bg-accent/10 hover:text-accent focus:bg-accent/10 focus:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
    rail && "md:justify-center lg:justify-start"
  );

  if (hasChildren) {
    const firstChildHref = item.children!.find(c => c.href)?.href || "#";
    return (
      <div className={cn("group", depth > 0 && (rail ? "md:pl-0 lg:pl-4" : "pl-4"))}>
        {rail && (
          <Link
            href={firstChildHref}
            className={cn(itemBase, "md:flex lg:hidden", isChildActive ? "bg-accent/10 text-accent" : "text-text-secondary")}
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
            isActive || isChildActive ? "bg-accent/10 text-accent" : "text-text-secondary"
          )}
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
        >
          {item.icon && iconMap[item.icon]}
          <span className={cn("flex-1", rail && "md:hidden lg:inline")}>{item.label}</span>
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", rail && "hidden lg:block", isOpen && "rotate-180")} />
        </button>
        <div
          className={cn(
            "overflow-hidden transition-all duration-200",
            rail && "md:mt-1",
            isOpen ? "lg:mt-1 lg:max-h-96 lg:opacity-100" : "lg:max-h-0 lg:opacity-0",
            !rail && (isOpen ? "mt-1" : "max-h-0 opacity-0")
          )}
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
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <Link
      href={item.href || "#"}
      className={cn(
        itemBase,
        depth > 0 && (rail ? "md:pl-0 lg:pl-8" : "pl-8"),
        isActive ? "bg-accent/10 text-accent" : "text-text-secondary hover:text-text-primary"
      )}
      aria-current={isActive ? "page" : undefined}
      aria-label={item.label}
    >
      {item.icon && iconMap[item.icon]}
      <span className={cn(rail && "md:hidden lg:inline")}>{item.label}</span>
    </Link>
  );
}

export function SidebarMenu({ items, pathname, iconMap, variant = "rail" }: SidebarMenuProps) {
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
        />
      ))}
    </>
  );
}