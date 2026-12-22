import { prisma } from "@/lib/prisma";
import { computeStats, dayKey, shiftDay } from "@/lib/pace";

// Closes out "yesterday" in each user's own timezone and fills any missed days.
// Idempotent, so it's safe to run more than once a day.
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return new Response("Unauthorized", { status: 401 });

  const now = new Date();
  const playlists = await prisma.playlist.findMany({
    include: {
      user: { select: { timezone: true } },
      videos: { select: { durationSec: true, watchedSec: true } },
      snapshots: { select: { date: true, watchedSec: true } },
    },
  });

  for (const p of playlists) {
    const tz = p.user.timezone;
    const yesterday = shiftDay(dayKey(now, tz), -1);
    const start = dayKey(p.startedAt, tz);
    if (start > yesterday) continue; // started today
    const lookback = shiftDay(yesterday, -30);
    const from = start > lookback ? start : lookback;
    const have = new Set(p.snapshots.map((s) => s.date));

    const statsFor = (d: string) => {
      const s = computeStats(p.videos, p.snapshots, p.startedAt, tz, d);
      return { cumulativeSec: s.watchedSec, percent: s.percent, daysLeft: s.daysLeft, etaDate: s.etaDate };
    };

    const gaps: any[] = [];
    for (let d = from; d < yesterday; d = shiftDay(d, 1))
      if (!have.has(d)) gaps.push({ playlistId: p.id, date: d, watchedSec: 0, ...statsFor(d) });
    if (gaps.length) await prisma.dailySnapshot.createMany({ data: gaps, skipDuplicates: true });

    const y = statsFor(yesterday);
    await prisma.dailySnapshot.upsert({
      where: { playlistId_date: { playlistId: p.id, date: yesterday } },
      create: { playlistId: p.id, date: yesterday, watchedSec: 0, ...y },
      update: y,
    });
  }
  return Response.json({ ok: true, playlists: playlists.length });
}