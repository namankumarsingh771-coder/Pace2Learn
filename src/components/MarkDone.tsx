"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MarkDone({
  playlistId, ytVideoId, undo = false,
}: { playlistId: string; ytVideoId: string; undo?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="ghost"
      style={{ padding: "2px 8px", marginTop: 0, marginLeft: 8 }}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch(`/api/playlists/${playlistId}/complete`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ytVideoId, done: !undo }),
        });
        router.refresh();
        setBusy(false);
      }}
    >
      {undo ? "Undo" : "Mark done"}
    </button>
  );
}