"use client";
import { useEffect, useState } from "react";

export default function InstallButton() {
  const [evt, setEvt] = useState<any>(null);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setEvt(e); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (!evt) return null;
  return (
    <button className="ghost" onClick={async () => { evt.prompt(); await evt.userChoice; setEvt(null); }}>
      Install app
    </button>
  );
}