import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { fetchSource } from "@/lib/youtube";
import { rateLimit } from "@/lib/ratelimit";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!(await rateLimit(`sync:${user.id}`, 30, 3600))) return new Response("Too many syncs", { status: 429 });

  const pl = await prisma.playlist.findFirst({
    where: { id: params.id, userId: user.id },
    include: { videos: { select: { ytVideoId: true, position: true } } },
  });
  if (!pl) return new Response("Not found", { status: 404 });
  if (pl.ytId.startsWith("v_")) return Response.json({ added: 0 });

  try {
    const src = await fetchSource(`https://www.youtube.com/playlist?list=${pl.ytId}`);
    const have = new Set(pl.videos.map((v) => v.ytVideoId));
    const maxPos = Math.max(-1, ...pl.videos.map((v) => v.position));
    const fresh = src.videos.filter((v) => !have.has(v.ytVideoId));
    if (fresh.length)
      await prisma.video.createMany({
        data: fresh.map((v, i) => ({
          playlistId: pl.id, ytVideoId: v.ytVideoId, title: v.title,
          durationSec: v.durationSec, position: maxPos + 1 + i,
        })),
      });
    return Response.json({ added: fresh.length });
  } catch (e: any) {
    return new Response(e.message ?? "Sync failed", { status: 400 });
  }
}