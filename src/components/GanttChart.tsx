import type { GanttDiagram } from "@/lib/summarize";

const COLORS = ["#D41551", "#3B82A0", "#8A6FD1", "#2F9E6D", "#C98A1B", "#7D8590"];
const isIdle = (p: string) => /idle/i.test(p);

export default function GanttChart({ diagram }: { diagram: GanttDiagram }) {
  const { blocks } = diagram;
  const t0 = blocks[0].start;
  const t1 = Math.max(...blocks.map((b) => b.end));
  const total = t1 - t0 || 1;
  const names = [...new Set(blocks.map((b) => b.process))].filter((n) => !isIdle(n));
  const color = (p: string) => (isIdle(p) ? "#4b4f55" : COLORS[names.indexOf(p) % COLORS.length]);
  const pos = (t: number) => ((t - t0) / total) * 100;
  const marks = [...new Set(blocks.flatMap((b) => [b.start, b.end]))].sort((a, b) => a - b);

  return (
    <div style={{ padding: "4px 14px 0" }}>
      <div style={{ position: "relative", height: 40, background: "var(--track)", borderRadius: 6 }}>
        {blocks.map((b, i) => (
          <div
            key={i}
            title={`${b.process}: ${b.start} to ${b.end}`}
            style={{
              position: "absolute", left: `${pos(b.start)}%`, width: `${pos(b.end) - pos(b.start)}%`,
              top: 0, bottom: 0, background: color(b.process), color: "#fff",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 12, fontWeight: 500, borderRight: "1px solid rgba(0,0,0,.35)",
              overflow: "hidden", borderRadius: 4,
            }}
          >
            {b.process}
          </div>
        ))}
      </div>
      <div style={{ position: "relative", height: 20, marginTop: 4 }}>
        {marks.map((t) => (
          <span
            key={t}
            style={{ position: "absolute", left: `${pos(t)}%`, transform: "translateX(-50%)", fontSize: 11, color: "var(--muted)" }}
          >
            {t}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 6 }}>
        {names.map((n) => (
          <small key={n} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: color(n), display: "inline-block" }} />
            {n}
          </small>
        ))}
      </div>
    </div>
  );
}