"use client";
import { useState } from "react";

type Result = {
  topics: { name: string; covered: boolean; evidence: string }[];
  coverage: number; verdict: string; noCaptions: string[];
};

export default function SyllabusCheck({ playlistId }: { playlistId: string }) {
  const [syllabus, setSyllabus] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [err, setErr] = useState("");
  const [res, setRes] = useState<Result | null>(null);

  async function run() {
    setBusy(true); setErr(""); setRes(null);
    try {
      let remaining = 1, last = Infinity;
      while (remaining > 0) {
        const r = await fetch(`/api/playlists/${playlistId}/transcripts`, { method: "POST" });
        if (!r.ok) throw new Error(await r.text());
        const j = await r.json();
        remaining = j.remaining;
        setStatus(`Fetching transcripts: ${j.total - j.remaining}/${j.total}`);
        if (remaining >= last) throw new Error("Transcript fetching stalled. Try again.");
        last = remaining;
      }
      setStatus("Analyzing with Gemini...");
      const r = await fetch(`/api/playlists/${playlistId}/analyze`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ syllabus }),
      });
      if (!r.ok) throw new Error(await r.text());
      setRes(await r.json());
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false); setStatus("");
    }
  }

  const missing = res?.topics.filter((t) => !t.covered) ?? [];
  return (
    <section>
      <h2>Syllabus check</h2>
      <textarea rows={8} value={syllabus} onChange={(e) => setSyllabus(e.target.value)}
        placeholder="Paste your full syllabus here, topic by topic..." />
      <button disabled={busy || syllabus.length < 20} onClick={run}>{busy ? "Working..." : "Analyze"}</button>
      {status && <p>{status}</p>}
      {err && <p className="err">{err}</p>}
      {res && (
        <div>
          <h3>{res.coverage}% covered: {res.verdict}</h3>
          <h4>Missing ({missing.length})</h4>
          <ul>{missing.map((t) => <li key={t.name}>{t.name}</li>)}</ul>
          <h4>Covered</h4>
          <ul>{res.topics.filter((t) => t.covered).map((t) => <li key={t.name}>{t.name} <small>({t.evidence})</small></li>)}</ul>
          {res.noCaptions.length > 0 && <p className="err">No captions for: {res.noCaptions.join(", ")}</p>}
        </div>
      )}
    </section>
  );
}