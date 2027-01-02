// @vitest-environment jsdom
import * as React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SidebarMenu } from "../../components/layout/sidebar-menu";

const items = [
  { label: "Dokumen", children: [{ label: "Arsip", href: "/arsip" }] },
  { label: "Layanan", children: [{ label: "Informasi", href: "/informasi" }] },
  { label: "Beranda", href: "/beranda" },
];

afterEach(cleanup);

describe("full sidebar navigation", () => {
  it("opens only one group and allows closing it", () => {
    render(<SidebarMenu items={items} pathname="/beranda" iconMap={{}} variant="full" />);
    const docs = screen.getByRole("button", { name: "Dokumen" });
    const services = screen.getByRole("button", { name: "Layanan" });
    expect(docs.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(docs);
    expect(docs.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(services);
    expect(docs.getAttribute("aria-expanded")).toBe("false");
    expect(services.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(services);
    expect(services.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens the active group and updates it after navigation", () => {
    const { rerender } = render(<SidebarMenu items={items} pathname="/arsip/detail" iconMap={{}} variant="full" />);
    expect(screen.getByRole("button", { name: "Dokumen" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Arsip").closest("a")?.getAttribute("aria-current")).toBe("page");
    rerender(<SidebarMenu items={items} pathname="/informasi" iconMap={{}} variant="full" />);
    expect(screen.getByRole("button", { name: "Dokumen" }).getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("button", { name: "Layanan" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Informasi").closest("a")?.getAttribute("aria-current")).toBe("page");
  });
});
