"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

declare global {
  interface Window { YT: any; onYouTubeIframeAPIReady: () => void }
}

export default function Player({ playlistId, ytId }: { playlistId: string; ytId: string }) {
  const host = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<{ title: string; summary: string } | null>(null);

  useEffect(() => {
    let player: any;
    let lastVid = "";
    let lastTick = Date.now();

    const send = (body: object) =>
      fetch(`/api/playlists/${playlistId}/progress`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });

    const tick = setInterval(() => {
      const now = Date.now();
      const elapsed = Math.min((now - lastTick) / 1000, 30);
      lastTick = now;
      if (player?.getPlayerState?.() !== 1) return; // 1 = playing
      lastVid = player.getVideoData().video_id;
      send({ ytVideoId: lastVid, deltaSec: elapsed * player.getPlaybackRate() });
    }, 5000);

    const onStateChange = async (e: any) => {
      if (e.data === 1) lastVid = player.getVideoData().video_id;
      if (e.data === 0 && lastVid) {
        await send({ ytVideoId: lastVid, deltaSec: 0, ended: true });
        router.refresh();
      }
    };

    const init = () => {
      const single = ytId.startsWith("v_");
      player = new window.YT.Player(host.current!, {
        width: "100%", height: "480",
        events: { onStateChange },
        ...(single ? { videoId: ytId.slice(2) } : { playerVars: { listType: "playlist", list: ytId } }),
      });
      playerRef.current = player;
    };
    if (window.YT?.Player) init();
    else {
      window.onYouTubeIframeAPIReady = init;
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(s);
    }
    return () => { clearInterval(tick); player?.destroy?.(); playerRef.current = null; };
  }, [playlistId, ytId, router]);

  async function summarize() {
    setErr(""); setResult(null);
    const id = playerRef.current?.getVideoData?.()?.video_id;
    if (!id) { setErr("Press play on a video first, then try again."); return; }
    setBusy(true);
    try {
      const r = await fetch(`/api/playlists/${playlistId}/summary`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ytVideoId: id }),
      });
      if (!r.ok) throw new Error(await r.text());
      setResult(await r.json());
    } catch (e: any) {
      setErr(e.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div ref={host} />
      <button disabled={busy} onClick={summarize}>
        {busy ? "Summarizing..." : "Summarize this video"}
      </button>
      {err && <p className="err">{err}</p>}
      {result && (
        <div className="card">
          <h3>Summary: {result.title}</h3>
          <div style={{ whiteSpace: "pre-wrap" }}>{result.summary}</div>
        </div>
      )}
    </div>
  );
}