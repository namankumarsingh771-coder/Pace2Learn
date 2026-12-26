import { YoutubeTranscript } from "youtube-transcript";
import { prisma } from "./prisma";

const MAX_CHARS = 400_000; // about 100k tokens: fits Gemini's free-tier limits

export async function fetchTranscriptText(ytVideoId: string) {
  try {
    const t = await YoutubeTranscript.fetchTranscript(ytVideoId);
    return t.map((x) => x.text).join(" ");
  } catch {
    return ""; // no captions available
  }
}

// Keeps a share of every video (start, middle and end) so no lecture is dropped.
function shrink(text: string, cap: number) {
  if (text.length <= cap) return text;
  const part = Math.floor(cap / 3);
  const mid = Math.floor(text.length / 2 - part / 2);
  return [text.slice(0, part), text.slice(mid, mid + part), text.slice(-part)].join(" ... ");
}

export async function buildCorpus(playlistId: string) {
  const videos = await prisma.video.findMany({
    where: { playlistId },
    orderBy: { position: "asc" },
    include: { transcript: true },
  });
  const pending = videos.filter((v) => !v.transcript).length;
  const noCaptions = videos.filter((v) => v.transcript && !v.transcript.text).map((v) => v.title);

  const withText = videos.filter((v) => v.transcript?.text);
  const share = Math.floor(MAX_CHARS / Math.max(1, withText.length));
  const text = withText
    .map((v, i) => `## Video ${i + 1}: ${v.title}\n${shrink(v.transcript!.text, share)}`)
    .join("\n\n");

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