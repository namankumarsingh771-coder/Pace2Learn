import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { fetchTranscriptSegments, chunkTranscript } from "@/lib/transcript";
import { summarizeVideo } from "@/lib/summarize";

export const maxDuration = 60;

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!(await rateLimit(`summary:${user.id}`, 20, 86400)))
    return new Response("Daily summary limit reached (20). Try again tomorrow.", { status: 429 });

  const { ytVideoId } = await req.json();
  const video = await prisma.video.findFirst({
    where: { ytVideoId, playlist: { id: params.id, userId: user.id } },
    include: { transcript: true },
  });
  if (!video) return new Response("This video isn't in this playlist", { status: 404 });

  // Fresh captions give us timestamps; fall back to the saved plain text if YouTube blocks the fetch.
  const segs = await fetchTranscriptSegments(video.ytVideoId);
  let text = "";
  let timed = false;
  if (segs.length) {
    text = chunkTranscript(segs, video.durationSec);
    timed = true;
    if (!video.transcript?.text) {
      const plain = segs.map((s) => s.text).join(" ");
      await prisma.transcript.upsert({
        where: { videoId: video.id },
        create: { videoId: video.id, text: plain },
        update: { text: plain },
      });
    }
  } else {
    text = video.transcript?.text ?? "";
  }
  if (!text)
    return new Response("No captions are available for this video, so it can't be summarized.", { status: 422 });

  try {
    const summary = await summarizeVideo(video.title, text, timed);
    summary.chapters = summary.chapters
      .map((c) => ({
        ...c,
        start: Math.max(0, Math.min(video.durationSec, Math.floor(Number(c.start) || 0))),
      }))
      .sort((a, b) => a.start - b.start);
    return Response.json({ title: video.title, ytVideoId: video.ytVideoId, summary, timed });
  } catch (e: any) {
    return new Response(`Gemini error: ${String(e?.message ?? e).slice(0, 300)}`, { status: 502 });
  }
}