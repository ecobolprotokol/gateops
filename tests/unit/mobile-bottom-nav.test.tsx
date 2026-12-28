// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";

vi.mock("next/navigation", () => ({
  usePathname: () => "/beranda",
}));

vi.mock("@/components/layout/navigation-config", () => ({
  menuItems: {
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
  },
  iconMap: {},
}));

describe("MobileBottomNav", () => {
  it("shows the personel destinations, including QR scanning", () => {
    render(<MobileBottomNav role="PERSONEL" />);

    const navigation = screen.getByRole("navigation", { name: "Navigasi utama" });
    expect(within(navigation).getByRole("link", { name: "Scan QR" }).getAttribute("href")).toBe(
      "/keluar-masuk/scan"
    );
    expect(within(navigation).getByRole("link", { name: "Riwayat" }).getAttribute("href")).toBe(
      "/keluar-masuk/riwayat"
    );
    expect(within(navigation).getAllByRole("link")).toHaveLength(4);
  });

  it("shows only destinations available to the keluarga role", () => {
    render(<MobileBottomNav role="PERSIT" />);

    const navigation = screen.getByRole("navigation", { name: "Navigasi utama" });
    expect(within(navigation).getByRole("link", { name: "Keluarga" }).getAttribute("href")).toBe(
      "/keluarga"
    );
    expect(within(navigation).getByRole("link", { name: "Pengaturan" }).getAttribute("href")).toBe(
      "/pengaturan"
    );
    expect(within(navigation).queryByRole("link", { name: "Beranda" })).toBeNull();
    expect(within(navigation).getAllByRole("link")).toHaveLength(2);
  });

  it("does not render a bottom navigation for administrative roles", () => {
    const { container } = render(<MobileBottomNav role="KOMANDAN" />);
    expect(container.innerHTML).toBe("");
  });
});
