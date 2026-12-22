"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";

export default function SettingsForm({ timezone }: { timezone: string }) {
  const [tz, setTz] = useState(timezone);
  const [msg, setMsg] = useState("");
  const router = useRouter();
  const all: string[] = (Intl as any).supportedValuesOf("timeZone");
  const zones = all.includes(tz) ? all : [tz, ...all];

  async function save() {
    const r = await fetch("/api/me", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ timezone: tz }),
    });
    setMsg(r.ok ? "Saved" : await r.text());
    router.refresh();
  }
  async function del() {
    if (!confirm("Delete your account and all progress? This can't be undone.")) return;
    await fetch("/api/me", { method: "DELETE" });
    signOut({ callbackUrl: "/login" });
  }

  return (
    <div className="card">
      <h3>Timezone</h3>
      <p>Your day (and the midnight update) follows this timezone.</p>
      <select value={tz} onChange={(e) => setTz(e.target.value)}>
        {zones.map((z) => <option key={z}>{z}</option>)}
      </select>
      <button onClick={save}>Save</button> <small>{msg}</small>
      <h3 style={{ marginTop: 24 }}>Delete account</h3>
      <button className="ghost" onClick={del}>Delete my account</button>
    </div>
  );
}