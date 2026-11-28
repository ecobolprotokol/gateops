"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SidebarMenu, type SidebarMenuItem } from "./sidebar-menu";

interface SidebarProps {
  role: "SUPER_ADMIN" | "KOMANDAN" | "PERSONEL" | "PERSIT";
  user: { nama: string; role: string };
  onLogout: () => void;
}

const menuItems: Record<string, SidebarMenuItem[]> = {
  SUPER_ADMIN: [
    { label: "Dashboard Komando", href: "/komando", icon: "LayoutDashboard" },
    { label: "Data Personel", href: "/personel", icon: "Users" },
    { label: "Keluar-Masuk", href: "/keluar-masuk/scan", icon: "LogOut" },
    { label: "GPS Tracking", href: "/gps", icon: "MapPin" },
    { label: "Riwayat dan Laporan", href: "/riwayat", icon: "History" },
    { label: "Keluarga (Persit)", href: "/keluarga/verifikasi", icon: "UserCheck" },
    {
      label: "Pengelolaan",
      icon: "Settings",
      children: [
        { label: "Gate", href: "/pengelolaan/gate", icon: "DoorOpen" },
        { label: "Pendaftaran", href: "/pengelolaan/pendaftaran", icon: "UserPlus" },
        { label: "Akun", href: "/pengelolaan/akun", icon: "UserCog" },
        { label: "Audit Log", href: "/pengelolaan/audit", icon: "FileText" },
      ],
    },
    { label: "Pengaturan", href: "/pengaturan", icon: "Settings" },
  ],
  KOMANDAN: [
    { label: "Dashboard Komando", href: "/komando", icon: "LayoutDashboard" },
    { label: "Data Personel", href: "/personel", icon: "Users" },
    { label: "GPS Tracking", href: "/gps", icon: "MapPin" },
    { label: "Riwayat dan Laporan", href: "/riwayat", icon: "History" },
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

const iconMap: Record<string, React.ReactNode> = {
  LayoutDashboard: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>,
  Users: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
  LogOut: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>,
  MapPin: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  History: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  UserCheck: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  Settings: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  DoorOpen: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>,
  UserPlus: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>,
  UserCog: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
  FileText: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  Home: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>,
  QrCode: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h.01M17 12h.01" /></svg>,
};

export function Sidebar({ role, user, onLogout }: SidebarProps) {
  const pathname = usePathname();
  const items = menuItems[role] || [];

  return (
    <aside className="fixed left-0 top-0 z-40 h-full w-64 bg-surface/80 backdrop-blur-[20px] border-r border-border flex flex-col transition-all duration-200 lg:w-64">
      <div className="flex h-16 items-center justify-between px-4 border-b border-border">
        <Link href="/" className="text-page-title font-semibold tracking-tight">
          GATEOPS
        </Link>
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onLogout} aria-label="Logout">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
        </Button>
      </div>
      <nav className="flex-1 overflow-y-auto p-4 space-y-1" aria-label="Menu navigasi">
        <SidebarMenu items={items} pathname={pathname} iconMap={iconMap} />
      </nav>
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="h-9 w-9 rounded-full bg-accent/10 flex items-center justify-center">
            <span className="text-accent font-medium text-sm">{user.nama.charAt(0).toUpperCase()}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">{user.nama}</p>
            <p className="text-label-sm text-text-secondary capitalize">{user.role.toLowerCase().replace("_", " ")}</p>
          </div>
        </div>
        <Button variant="outline" className="w-full mt-3" onClick={onLogout}>
          Keluar
        </Button>
      </div>
    </aside>
  );
}