"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/app/actions/auth";
import { stopNativeGps } from "@/lib/native-gps";

export function LogoutButton() {
  const [pending, setPending] = useState(false);

  const handleLogout = async () => {
    if (pending) return;
    setPending(true);
    // Stop Android-native foreground GPS before ending the session so location
    // tracking does not continue after logout.
    stopNativeGps();
    try {
      await logoutAction();
    } finally {
      setPending(false);
    }
  };

  return (
    <Button type="button" variant="destructive" className="w-full" onClick={handleLogout} disabled={pending}>
      {pending ? "Mengeluarkan..." : "Keluar dari akun"}
    </Button>
  );
}
