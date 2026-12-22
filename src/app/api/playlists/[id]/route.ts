import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const res = await prisma.playlist.deleteMany({ where: { id: params.id, userId: user.id } });
  return res.count ? Response.json({ ok: true }) : new Response("Not found", { status: 404 });
}