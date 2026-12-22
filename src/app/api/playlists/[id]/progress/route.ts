import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { applyProgress } from "@/lib/progress";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { ytVideoId, deltaSec, ended } = await req.json();
  const video = await prisma.video.findFirst({
    where: { ytVideoId, playlist: { id: params.id, userId: user.id } },
  });
  if (!video) return new Response("Not found", { status: 404 });
  await applyProgress(video, user.timezone, deltaSec, Boolean(ended));
  return Response.json({ ok: true });
}