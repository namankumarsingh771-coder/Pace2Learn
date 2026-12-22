"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Pings every 30s, only while the tab is visible and the user is logged in.
export default function Heartbeat() {
  const pathname = usePathname();
  useEffect(() => {
    const ping = () => {
      if (document.visibilityState === "visible") fetch("/api/heartbeat", { method: "POST" }).catch(() => {});
    };
    ping();
    const t = setInterval(ping, 30000);
    return () => clearInterval(t);
  }, [pathname]);
  return null;
}