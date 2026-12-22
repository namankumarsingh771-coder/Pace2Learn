import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
const MAX_CHARS = 300_000;

export type GanttDiagram = {
  type: "gantt";
  title: string;
  blocks: { process: string; start: number; end: number }[];
};
export type FlowDiagram = {
  type: "flow";
  title: string;
  direction: "TD" | "LR";
  nodes: { id: string; label: string }[];
  edges: { from: string; to: string; label: string }[];
};
export type Diagram = GanttDiagram | FlowDiagram;

export type Summary = {
  oneLiner: string;
  overview: string;
  chapters: { start: number; title: string; summary: string }[];
  concepts: { term: string; meaning: string }[];
  formulas: { name: string; formula: string; meaning: string }[];
  diagrams: Diagram[];
  examPoints: string[];
  mistakes: string[];
};

const text = (x: unknown, max = 60) =>
  String(x ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);

// Keeps only diagrams that are well-formed, so a bad answer from Gemini can't break the page.
function cleanDiagrams(raw: unknown): Diagram[] {
  if (!Array.isArray(raw)) return [];
  const out: Diagram[] = [];
  for (const d of raw.slice(0, 3)) {
    if (d?.type === "gantt" && Array.isArray(d.blocks)) {
      const blocks = d.blocks
        .map((b: any) => ({ process: text(b?.process, 12) || "?", start: Number(b?.start), end: Number(b?.end) }))
        .filter((b: any) => Number.isFinite(b.start) && Number.isFinite(b.end) && b.start >= 0 && b.end > b.start)
        .sort((a: any, b: any) => a.start - b.start)
        .slice(0, 40);
      if (blocks.length >= 2) out.push({ type: "gantt", title: text(d.title) || "Gantt chart", blocks });
    } else if (d?.type === "flow" && Array.isArray(d.nodes) && Array.isArray(d.edges)) {
      const nodes = d.nodes
        .slice(0, 20)
        .map((n: any) => ({ id: text(n?.id, 20), label: text(n?.label, 40) }))
        .filter((n: any) => n.id && n.label);
      const ids = new Set(nodes.map((n: any) => n.id));
      const edges = d.edges
        .slice(0, 40)
        .map((e: any) => ({ from: text(e?.from, 20), to: text(e?.to, 20), label: text(e?.label, 30) }))
        .filter((e: any) => ids.has(e.from) && ids.has(e.to));
      if (nodes.length >= 2 && edges.length >= 1)
        out.push({
          type: "flow",
          title: text(d.title) || "Flow diagram",
          direction: d.direction === "TD" ? "TD" : "LR",
          nodes,
          edges,
        });
    }
  }
  return out;
}

export async function summarizeVideo(title: string, transcript: string, timed: boolean): Promise<Summary> {
  const prompt = `You are a study assistant. Turn this lecture transcript into notes a student can revise from.

VIDEO TITLE: ${title}

TRANSCRIPT${timed ? " (blocks start with a marker like [125s], the time in seconds)" : ""}:
${transcript.slice(0, MAX_CHARS)}

Rules:
- Use only what the transcript says. Do not add outside facts.
- Write in simple English. If the lecture is in Hindi or mixed, translate, but keep technical terms in English.
- Be specific: include names, steps, numbers and examples the teacher gives.
- Ignore greetings, "subscribe" requests and other filler.
- Formulas: list every formula or equation the teacher states or uses. Write each in plain text using symbols like × ÷ − + =, never LaTeX. If there are none, return an empty list. Do not invent formulas.
- Diagrams: include a diagram ONLY if the teacher clearly explains one aloud. Never invent numbers, steps or states. If unsure, return an empty list. At most 3 diagrams.
  * "gantt": for a CPU scheduling example the teacher works through, give the execution order as blocks with start and end times in the same time unit, using the numbers from the example (for example P1 0 to 24, then P2 24 to 27). Use the process name "Idle" where the CPU is idle.
  * "flow": for a process, cycle or set of states the teacher explains (for example process states, or the steps of paging). Give nodes (short unique ids like "a", "b", "c", with a short label) and edges (from, to, and a short label that may be empty). Use direction "LR" for sequences and "TD" for hierarchies or cycles.
${timed ? "- Each chapter's start must be a marker time (a number of seconds) taken from the transcript." : "- There are no timestamps, so set every chapter start to 0."}

Return ONLY JSON in exactly this shape:
{
  "oneLiner": "one sentence: what this lecture teaches",
  "overview": "3-4 sentence summary",
  "chapters": [{"start": 0, "title": "short title", "summary": "1-2 sentences"}],
  "concepts": [{"term": "...", "meaning": "clear definition in 1-2 sentences"}],
  "formulas": [{"name": "short name", "formula": "A = B − C", "meaning": "what it calculates, and what the symbols mean"}],
  "diagrams": [
    {"type": "gantt", "title": "FCFS example", "blocks": [{"process": "P1", "start": 0, "end": 24}, {"process": "P2", "start": 24, "end": 27}]},
    {"type": "flow", "title": "Process states", "direction": "LR", "nodes": [{"id": "a", "label": "New"}, {"id": "b", "label": "Ready"}], "edges": [{"from": "a", "to": "b", "label": "admitted"}]}
  ],
  "examPoints": ["important points likely to be asked in exams or interviews"],
  "mistakes": ["common mistakes or confusions the teacher warns about; empty list if none"]
}
Give 4-8 chapters (fewer for short videos), 4-10 concepts and 4-8 exam points.`;

  const call = ai.models.generateContent({
    model: process.env.GEMINI_MODEL!,
    contents: prompt,
    config: { responseMimeType: "application/json", temperature: 0.2 },
  });
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Gemini took longer than 2 minutes")), 120_000)
  );

  const res = await Promise.race([call, timeout]);
  try {
    const d = JSON.parse((res.text ?? "{}").replace(/```json|```/g, ""));
    const arr = (x: unknown) => (Array.isArray(x) ? x : []);
    return {
      oneLiner: String(d.oneLiner ?? ""),
      overview: String(d.overview ?? ""),
      chapters: arr(d.chapters),
      concepts: arr(d.concepts),
      formulas: arr(d.formulas),
      diagrams: cleanDiagrams(d.diagrams),
      examPoints: arr(d.examPoints),
      mistakes: arr(d.mistakes),
    };
  } catch {
    throw new Error("Gemini returned an unreadable answer, try again");
  }
}