"use client";

import { usePathname } from "next/navigation";
import { PageGuide } from "@/components/help/page-guide";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      {pathname !== "/login" && <PageGuide floating />}
      {children}
    </>
  );
}
