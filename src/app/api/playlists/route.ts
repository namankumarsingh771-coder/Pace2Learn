import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { fetchSource } from "@/lib/youtube";
import { rateLimit } from "@/lib/ratelimit";

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!(await rateLimit(`add:${user.id}`, 20, 3600)))
    return new Response("Too many playlists added. Try again later.", { status: 429 });
  try {
    const { url } = await req.json();
    const src = await fetchSource(url);
    const existing = await prisma.playlist.findUnique({
      where: { userId_ytId: { userId: user.id, ytId: src.ytId } },
    });
    if (existing) return Response.json({ id: existing.id });
    const pl = await prisma.playlist.create({
      data: {
        userId: user.id, ytId: src.ytId, title: src.title,
        videos: { create: src.videos.map((v, i) => ({ ...v, position: i })) },
      },
    });
    return Response.json({ id: pl.id });
  } catch (e: any) {
    return new Response(e.message ?? "Failed", { status: 400 });
  }
}