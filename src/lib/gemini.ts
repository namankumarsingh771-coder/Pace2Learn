import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export type Topic = { name: string; covered: boolean; evidence: string };

export async function analyzeCoverage(syllabus: string, corpus: string): Promise<Topic[]> {
  const prompt = `You are checking whether a course covers a student's syllabus.

SYLLABUS:
${syllabus}

COURSE TRANSCRIPTS:
${corpus}

Split the syllabus into discrete topics. For each topic, mark covered=true only if the transcripts actually teach it (not just mention it in passing). evidence = title of the video that covers it, or "" if missing.
Return ONLY JSON: {"topics":[{"name":string,"covered":boolean,"evidence":string}]}`;

  const res = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
    contents: prompt,
    config: { responseMimeType: "application/json", temperature: 0 },
  });
  return JSON.parse(res.text ?? "{}").topics ?? [];
}