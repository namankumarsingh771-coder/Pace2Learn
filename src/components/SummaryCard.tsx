"use client";
import { useState } from "react";
import type { Summary } from "@/lib/summarize";
import GanttChart from "./GanttChart";
import FlowChart from "./FlowChart";

const stamp = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(Math.floor(s % 60)).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

export default function SummaryCard({
  title, data, timed, onSeek,
}: { title: string; data: Summary; timed: boolean; onSeek: (s: number) => void }) {
  const [copied, setCopied] = useState(false);

  function notes() {
    const out = [title, "", data.oneLiner, "", data.overview, ""];
    if (data.chapters.length) {
      out.push("CHAPTERS");
      data.chapters.forEach((c) => out.push(`${timed ? stamp(c.start) + " " : ""}${c.title}: ${c.summary}`));
      out.push("");
    }
    if (data.concepts.length) {
      out.push("KEY CONCEPTS");
      data.concepts.forEach((c) => out.push(`- ${c.term}: ${c.meaning}`));
      out.push("");
    }
    if (data.formulas.length) {
      out.push("FORMULA SHEET");
      data.formulas.forEach((f) => out.push(`- ${f.name}: ${f.formula}${f.meaning ? ` (${f.meaning})` : ""}`));
      out.push("");
    }
    if (data.diagrams.length) {
      out.push("DIAGRAMS");
      data.diagrams.forEach((d) => {
        out.push(d.title);
        if (d.type === "gantt") out.push(d.blocks.map((b) => `${b.process} (${b.start}-${b.end})`).join(" | "));
        else {
          const label = (id: string) => d.nodes.find((n) => n.id === id)?.label ?? id;
          d.edges.forEach((e) => out.push(`${label(e.from)} -> ${label(e.to)}${e.label ? ` (${e.label})` : ""}`));
        }
        out.push("");
      });
    }
    if (data.examPoints.length) {
      out.push("EXAM POINTS");
      data.examPoints.forEach((p) => out.push(`- ${p}`));
      out.push("");
    }
    if (data.mistakes.length) {
      out.push("COMMON MISTAKES");
      data.mistakes.forEach((p) => out.push(`- ${p}`));
    }
    return out.join("\n");
  }

  async function copy() {
    await navigator.clipboard.writeText(notes());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="card">
      <div className="row" style={{ alignItems: "center" }}>
        <h3 style={{ flex: 1, margin: 0 }}>{title}</h3>
        <button className="ghost" style={{ marginTop: 0 }} onClick={copy}>
          {copied ? "Copied" : "Copy notes"}
        </button>
      </div>

      {data.oneLiner && <p><b>{data.oneLiner}</b></p>}
      {data.overview && <p>{data.overview}</p>}

      {data.chapters.length > 0 && (
        <>
          <h4>Chapters{timed ? " (click a time to jump there)" : ""}</h4>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {data.chapters.map((c, i) => (
              <li key={i} style={{ margin: "10px 0" }}>
                {timed && (
                  <button
                    className="ghost"
                    style={{ padding: "2px 8px", marginTop: 0, marginRight: 8 }}
                    onClick={() => onSeek(c.start)}
                  >
                    {stamp(c.start)}
                  </button>
                )}
                <b>{c.title}</b>
                <br />
                <small>{c.summary}</small>
              </li>
            ))}
          </ul>
        </>
      )}

      {data.concepts.length > 0 && (
        <>
          <h4>Key concepts</h4>
          <ul>
            {data.concepts.map((c, i) => (
              <li key={i}><b>{c.term}:</b> {c.meaning}</li>
            ))}
          </ul>
        </>
      )}

      {data.formulas.length > 0 && (
        <>
          <h4>Formula sheet</h4>
          <div style={{ display: "grid", gap: 8 }}>
            {data.formulas.map((f, i) => (
              <div key={i} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: "8px 12px" }}>
                <small>{f.name}</small>
                <div style={{ fontFamily: "ui-monospace, Consolas, monospace", fontSize: 16, margin: "4px 0" }}>
                  {f.formula}
                </div>
                {f.meaning && <small>{f.meaning}</small>}
              </div>
            ))}
          </div>
        </>
      )}

      {data.diagrams.length > 0 && (
        <>
          <h4>Diagrams</h4>
          <small>Auto-drawn from what the teacher says. Check them against the video.</small>
          {data.diagrams.map((d, i) => (
            <div key={i} style={{ margin: "14px 0" }}>
              <b>{d.title}</b>
              {d.type === "gantt" ? <GanttChart diagram={d} /> : <FlowChart diagram={d} />}
            </div>
          ))}
        </>
      )}

      {data.examPoints.length > 0 && (
        <>
          <h4>Exam-ready points</h4>
          <ul>{data.examPoints.map((p, i) => <li key={i}>{p}</li>)}</ul>
        </>
      )}

      {data.mistakes.length > 0 && (
        <>
          <h4>Common mistakes</h4>
          <ul>{data.mistakes.map((p, i) => <li key={i}>{p}</li>)}</ul>
        </>
      )}
    </div>
  );
}