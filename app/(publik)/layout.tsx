import { PageGuide } from "@/components/help/page-guide";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageGuide floating />
      {children}
    </>
  );
}
