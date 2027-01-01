import { Suspense } from "react";
import { PasskeyRecoveryPage } from "@/components/passkey-recovery-page";

export default function Page() {
  return <Suspense fallback={<main className="mx-auto max-w-md p-6">Memuat pemulihan...</main>}>
    <PasskeyRecoveryPage />
  </Suspense>;
}
