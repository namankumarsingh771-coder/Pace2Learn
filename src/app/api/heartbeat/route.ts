import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { dayKey } from "@/lib/pace";

export async function POST() {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const now = new Date();
  const gap = user.lastSeenAt ? (now.getTime() - user.lastSeenAt.getTime()) / 1000 : Infinity;
  if (gap < 20) return Response.json({ ok: true }); // second tab or duplicate ping

  const add = Math.round(Math.min(gap, 30)); // never more than 30s per ping
  const date = dayKey(now, user.timezone);
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { lastSeenAt: now } }),
    prisma.dailyUsage.upsert({
      where: { userId_date: { userId: user.id, date } },
      create: { userId: user.id, date, seconds: add },
      update: { seconds: { increment: add } },
    }),
  ]);
  return Response.json({ ok: true });
}