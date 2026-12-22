"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AddPlaylist() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const router = useRouter();

  async function add() {
    setBusy(true); setErr("");
    const r = await fetch("/api/playlists", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }),
    });
    if (r.ok) router.push(`/playlist/${(await r.json()).id}`);
    else setErr(await r.text());
    setBusy(false);
  }

  return (
    <div className="row">
      <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste YouTube playlist or video URL" />
      <button disabled={busy || !url} onClick={add}>{busy ? "Adding..." : "Track"}</button>
      {err && <p className="err">{err}</p>}
    </div>
  );
}