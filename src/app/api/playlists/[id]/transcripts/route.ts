import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { fetchTranscriptText } from "@/lib/transcript";

export const maxDuration = 60;

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const pl = await prisma.playlist.findFirst({ where: { id: params.id, userId: user.id } });
  if (!pl) return new Response("Not found", { status: 404 });

  const videos = await prisma.video.findMany({
    where: { playlistId: pl.id }, orderBy: { position: "asc" },
    select: { id: true, ytVideoId: true, transcript: { select: { videoId: true } } },
  });
  const todo = videos.filter((v) => !v.transcript);
  const batch = todo.slice(0, 8);

  await Promise.all(
    batch.map(async (v) => {
      const text = await fetchTranscriptText(v.ytVideoId);
      await prisma.transcript.upsert({
        where: { videoId: v.id }, create: { videoId: v.id, text }, update: { text },
      });
    })
  );
  return Response.json({ remaining: todo.length - batch.length, total: videos.length });
}