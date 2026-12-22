import { prisma } from "@/lib/prisma";
import { userFromToken } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { applyProgress } from "@/lib/progress";

// The extension asks which video IDs to report, so it never sends anything else.
export async function GET(req: Request) {
  const user = await userFromToken(req);
  if (!user) return new Response("Unauthorized", { status: 401 });
  const rows = await prisma.video.findMany({
    where: { playlist: { userId: user.id }, completedAt: null },
    select: { ytVideoId: true },
    distinct: ["ytVideoId"],
  });
  return Response.json({ ids: rows.map((r) => r.ytVideoId) });
}

export async function POST(req: Request) {
  const user = await userFromToken(req);
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!(await rateLimit(`track:${user.id}`, 90, 60))) return new Response("Slow down", { status: 429 });

  const { videoId, deltaSec, ended } = await req.json();
  if (typeof videoId !== "string") return new Response("Bad request", { status: 400 });

  const videos = await prisma.video.findMany({
    where: { ytVideoId: videoId, playlist: { userId: user.id } },
  });
  for (const v of videos) await applyProgress(v, user.timezone, deltaSec, Boolean(ended));
  return Response.json({ tracked: videos.length });
}