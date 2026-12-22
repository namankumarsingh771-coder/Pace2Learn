import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { validTz } from "@/lib/pace";

export async function PATCH(req: Request) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { timezone } = await req.json();
  if (typeof timezone !== "string" || !validTz(timezone))
    return new Response("Invalid timezone", { status: 400 });
  await prisma.user.update({ where: { id: user.id }, data: { timezone } });
  return Response.json({ ok: true });
}

export async function DELETE() {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  await prisma.user.delete({ where: { id: user.id } }); // cascades to all their data
  return Response.json({ ok: true });
}