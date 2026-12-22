"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PlaylistActions({ playlistId, single }: { playlistId: string; single: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");

  async function sync() {
    setMsg("Checking for new videos...");
    const r = await fetch(`/api/playlists/${playlistId}/sync`, { method: "POST" });
    if (r.ok) { setMsg(`Added ${(await r.json()).added} new video(s)`); router.refresh(); }
    else setMsg(await r.text());
  }
  async function remove() {
    if (!confirm("Remove this playlist and its progress? This can't be undone.")) return;
    const r = await fetch(`/api/playlists/${playlistId}`, { method: "DELETE" });
    if (r.ok) { router.push("/"); router.refresh(); }
  }

  return (
    <div className="row" style={{ alignItems: "center" }}>
      {!single && <button className="ghost" onClick={sync}>Sync new videos</button>}
      <button className="ghost" onClick={remove}>Remove playlist</button>
      <small>{msg}</small>
    </div>
  );
}