"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SidebarMenu, type SidebarMenuItem } from "./sidebar-menu";
import { logoutAction } from "@/app/actions/auth";
import {
  LayoutDashboard,
  Users,
  LogOut,
  MapPin,
  History,
  UserCheck,
  Settings,
  DoorOpen,
  UserPlus,
  UserCog,
  FileText,
  Home,
  QrCode,
  Activity,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";

interface SidebarProps {
  role: "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT";
  user: { nama: string; role: string };
}

export const menuItems: Record<string, SidebarMenuItem[]> = {
  SUPER_ADMIN: [
    { label: "Dashboard Komando", href: "/komando", icon: "LayoutDashboard" },
    {
      label: "Pemantauan",
      icon: "Activity",
      children: [
        { label: "Data Personel", href: "/personel", icon: "Users" },
        { label: "Data Keluarga", href: "/pengelolaan/keluarga", icon: "Users" },
        { label: "GPS Tracking", href: "/gps", icon: "MapPin" },
        { label: "Riwayat dan Laporan", href: "/riwayat", icon: "History" },
      ],
    },
    {
      label: "Verifikasi",
      icon: "ShieldCheck",
      children: [
        { label: "Verifikasi Keluarga", href: "/keluarga/verifikasi", icon: "UserCheck" },
      ],
    },
    {
      label: "Administrasi",
      icon: "SlidersHorizontal",
      children: [
        { label: "Gate", href: "/pengelolaan/gate", icon: "DoorOpen" },
        { label: "Pendaftaran", href: "/pengelolaan/pendaftaran", icon: "UserPlus" },
        { label: "Akun", href: "/pengelolaan/akun", icon: "UserCog" },
        { label: "Audit Log", href: "/pengelolaan/audit", icon: "FileText" },
        { label: "Reset Data Pabrik", href: "/pengelolaan/reset-data", icon: "SlidersHorizontal" },
      ],
    },
    { label: "Pengaturan", href: "/pengaturan", icon: "Settings" },
  ],
  KOMANDAN: [
    { label: "Dashboard Komando", href: "/komando", icon: "LayoutDashboard" },
    {
      label: "Pemantauan",
      icon: "Activity",
      children: [
        { label: "Data Personel", href: "/personel", icon: "Users" },
        { label: "Data Keluarga", href: "/pengelolaan/keluarga", icon: "Users" },
        { label: "GPS Tracking", href: "/gps", icon: "MapPin" },
        { label: "Riwayat dan Laporan", href: "/riwayat", icon: "History" },
      ],
    },
    { label: "Pengaturan", href: "/pengaturan", icon: "Settings" },
  ],
  PERSONEL: [
    { label: "Beranda", href: "/beranda", icon: "Home" },
    { label: "Scan QR", href: "/keluar-masuk/scan", icon: "QrCode" },
    { label: "Riwayat", href: "/keluar-masuk/riwayat", icon: "History" },
    { label: "Pengaturan", href: "/pengaturan", icon: "Settings" },
  ],
  PERSIT: [
    { label: "Keluarga", href: "/keluarga", icon: "Users" },
    { label: "Pengaturan", href: "/pengaturan", icon: "Settings" },
  ],
};

export const iconMap: Record<string, React.ReactNode> = {
  LayoutDashboard: <LayoutDashboard className="h-5 w-5" aria-hidden="true" />,
  Users: <Users className="h-5 w-5" aria-hidden="true" />,
  LogOut: <LogOut className="h-5 w-5" aria-hidden="true" />,
  MapPin: <MapPin className="h-5 w-5" aria-hidden="true" />,
  History: <History className="h-5 w-5" aria-hidden="true" />,
  UserCheck: <UserCheck className="h-5 w-5" aria-hidden="true" />,
  Settings: <Settings className="h-5 w-5" aria-hidden="true" />,
  DoorOpen: <DoorOpen className="h-5 w-5" aria-hidden="true" />,
  UserPlus: <UserPlus className="h-5 w-5" aria-hidden="true" />,
  UserCog: <UserCog className="h-5 w-5" aria-hidden="true" />,
  FileText: <FileText className="h-5 w-5" aria-hidden="true" />,
  Home: <Home className="h-5 w-5" aria-hidden="true" />,
  QrCode: <QrCode className="h-5 w-5" aria-hidden="true" />,
  Activity: <Activity className="h-5 w-5" aria-hidden="true" />,
  ShieldCheck: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
  SlidersHorizontal: <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />,
};

export function Sidebar({ role, user }: SidebarProps) {
  const pathname = usePathname();
  const items = menuItems[role] || [];

  const handleLogout = async () => {
    await logoutAction();
  };

  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-full flex-col border-r border-border bg-surface/80 backdrop-blur-[20px] transition-all duration-200 md:flex md:w-[72px] lg:w-[260px]">
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        <Link href="/" className="text-page-title font-semibold tracking-tight md:hidden lg:block">
          Yonzipur 9/LLB
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="md:flex lg:hidden"
          onClick={handleLogout}
          aria-label="Keluar"
        >
          <LogOut className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-4 md:px-2 lg:px-4" aria-label="Menu navigasi">
        <SidebarMenu items={items} pathname={pathname} iconMap={iconMap} variant="rail" />
      </nav>
      <div className="hidden border-t border-border p-4 lg:block">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/10">
            <span className="text-sm font-medium text-accent">{user.nama.charAt(0).toUpperCase()}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-text-primary">{user.nama}</p>
            <p className="text-label-sm capitalize text-text-secondary">{user.role === "PERSIT" ? "Keluarga" : user.role.toLowerCase().replace("_", " ")}</p>
          </div>
        </div>
        <Button variant="outline" className="mt-3 w-full" onClick={handleLogout}>
          Keluar
        </Button>
      </div>
    </aside>
  );
}