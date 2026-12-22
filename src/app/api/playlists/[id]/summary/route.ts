import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { fetchTranscriptText } from "@/lib/transcript";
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

  let text = video.transcript?.text;
  if (text === undefined) {
    text = await fetchTranscriptText(video.ytVideoId);
    await prisma.transcript.upsert({
      where: { videoId: video.id },
      create: { videoId: video.id, text },
      update: { text },
    });
  }
  if (!text)
    return new Response("No captions are available for this video, so it can't be summarized.", { status: 422 });

  try {
    const summary = await summarizeVideo(video.title, text);
    return Response.json({ title: video.title, summary });
  } catch (e: any) {
    return new Response(`Gemini error: ${String(e?.message ?? e).slice(0, 300)}`, { status: 502 });
  }
}