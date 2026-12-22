"use client";
import { useEffect, useId, useState } from "react";
import type { FlowDiagram } from "@/lib/summarize";

let counter = 0;
const clean = (s: string) => s.replace(/["`\\]/g, "'").replace(/[\[\]{}<>|]/g, " ").trim();

function toMermaid(d: FlowDiagram) {
  const idx = new Map(d.nodes.map((n, i) => [n.id, `n${i}`]));
  const lines = [`flowchart ${d.direction}`];
  d.nodes.forEach((n) => lines.push(`  ${idx.get(n.id)}["${clean(n.label)}"]`));
  d.edges.forEach((e) =>
    lines.push(
      e.label
        ? `  ${idx.get(e.from)} -->|"${clean(e.label)}"| ${idx.get(e.to)}`
        : `  ${idx.get(e.from)} --> ${idx.get(e.to)}`
    )
  );
  return lines.join("\n");
}

export default function FlowChart({ diagram }: { diagram: FlowDiagram }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [svg, setSvg] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({ startOnLoad: false, theme: "dark", securityLevel: "strict" });
        const { svg } = await mermaid.render(`mm${uid}_${++counter}`, toMermaid(diagram));
        if (alive) setSvg(svg);
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => { alive = false; };
  }, [diagram, uid]);

  if (failed) return <small className="err">This diagram couldn't be drawn.</small>;
  if (!svg) return <small>Drawing diagram...</small>;
  return <div style={{ overflowX: "auto" }} dangerouslySetInnerHTML={{ __html: svg }} />;
}