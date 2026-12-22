import { YoutubeTranscript } from "youtube-transcript";
import { prisma } from "./prisma";

const MAX_CHARS = 2_500_000; // stays inside Gemini's ~1M-token context

export async function fetchTranscriptText(ytVideoId: string) {
  try {
    const t = await YoutubeTranscript.fetchTranscript(ytVideoId);
    return t.map((x) => x.text).join(" ");
  } catch {
    return ""; // no captions available
  }
}

export async function buildCorpus(playlistId: string) {
  const videos = await prisma.video.findMany({
    where: { playlistId }, orderBy: { position: "asc" }, include: { transcript: true },
  });
  const pending = videos.filter((v) => !v.transcript).length;
  const noCaptions = videos.filter((v) => v.transcript && !v.transcript.text).map((v) => v.title);
  const text = videos
    .filter((v) => v.transcript?.text)
    .map((v, i) => `## Video ${i + 1}: ${v.title}\n${v.transcript!.text}`)
    .join("\n\n")
    .slice(0, MAX_CHARS);
  return { text, noCaptions, pending };
}
export async function fetchTranscriptSegments(ytVideoId: string) {
  try {
    return await YoutubeTranscript.fetchTranscript(ytVideoId);
  } catch {
    return [];
  }
}

// Groups captions into ~30s blocks, each starting with a marker like [125s].
export function chunkTranscript(segs: { text: string; offset: number }[], durationSec: number) {
  const last = segs[segs.length - 1]?.offset ?? 0;
  const scale = last > durationSec * 3 ? 1 / 1000 : 1; // some versions return milliseconds
  let out = "";
  let nextMark = 0;
  for (const s of segs) {
    const t = s.offset * scale;
    if (t >= nextMark) {
      out += `\n[${Math.floor(t)}s] `;
      nextMark = t + 30;
    }
    out += s.text + " ";
  }
  return out.trim();
}