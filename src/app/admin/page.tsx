import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { dayKey, shiftDay } from "@/lib/pace";

export const dynamic = "force-dynamic";

const TZ = process.env.APP_TZ ?? "Asia/Kolkata";
const fmt = (s: number) => (s >= 3600 ? `${(s / 3600).toFixed(1)} h` : `${Math.round(s / 60)} min`);
const date10 = (d: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : "-");

type TopRow = {
  username: string; createdAt: Date; lastSeenAt: Date | null;
  siteSec: number; learnSec: number; playlists: number; done: number;
};

function Bars({ days, values, label }: { days: string[]; values: number[]; label: (v: number) => string }) {
  const max = Math.max(1, ...values);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 110 }}>
      {values.map((v, i) => (
        <div
          key={days[i]}
          title={`${days[i]}: ${label(v)}`}
          style={{
            flex: 1, height: `${(v / max) * 100}%`, minHeight: v ? 3 : 1,
            background: v ? "var(--accent)" : "var(--track)", borderRadius: 2,
          }}
        />
      ))}
    </div>
  );
}

export default async function Admin() {
  const me = await getUser();
  if (!me || me.username !== process.env.ADMIN_USERNAME) notFound();

  const today = dayKey(new Date(), TZ);
  const from7 = shiftDay(today, -6);
  const from30 = shiftDay(today, -29);
  const since = (d: number) => new Date(Date.now() - d * 86_400_000);
  const active = async (from: string) =>
    (await prisma.$queryRaw<{ n: number }[]>`
      SELECT COUNT(DISTINCT "userId")::int AS n FROM "DailyUsage" WHERE "date" >= ${from}`)[0].n;

  const [users, new7, new30, dau, wau, mau, siteAgg, learnAgg, playlists, lectures, signups, usage, top] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: since(7) } } }),
      prisma.user.count({ where: { createdAt: { gte: since(30) } } }),
      active(today), active(from7), active(from30),
      prisma.dailyUsage.aggregate({ _sum: { seconds: true } }),
      prisma.dailySnapshot.aggregate({ _sum: { watchedSec: true } }),
      prisma.playlist.count(),
      prisma.video.count({ where: { completedAt: { not: null } } }),
      prisma.$queryRaw<{ day: string; n: number }[]>`
        SELECT to_char("createdAt" AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS day, COUNT(*)::int AS n
        FROM "User" WHERE "createdAt" > now() - interval '31 days' GROUP BY 1`,
      prisma.$queryRaw<{ day: string; users: number; sec: number }[]>`
        SELECT "date" AS day, COUNT(*)::int AS users, SUM("seconds")::int AS sec
        FROM "DailyUsage" WHERE "date" >= ${from30} GROUP BY "date"`,
      prisma.$queryRaw<TopRow[]>`
        SELECT u.username, u."createdAt", u."lastSeenAt",
          COALESCE((SELECT SUM(d."seconds") FROM "DailyUsage" d WHERE d."userId" = u.id), 0)::int AS "siteSec",
          COALESCE((SELECT SUM(s."watchedSec") FROM "DailySnapshot" s
                    JOIN "Playlist" p ON p.id = s."playlistId" WHERE p."userId" = u.id), 0)::int AS "learnSec",
          (SELECT COUNT(*) FROM "Playlist" p WHERE p."userId" = u.id)::int AS playlists,
          (SELECT COUNT(*) FROM "Video" v JOIN "Playlist" p ON p.id = v."playlistId"
            WHERE p."userId" = u.id AND v."completedAt" IS NOT NULL)::int AS done
        FROM "User" u ORDER BY "siteSec" DESC LIMIT 50`,
    ]);

  const days = Array.from({ length: 30 }, (_, i) => shiftDay(today, -(29 - i)));
  const su = new Map(signups.map((r) => [r.day, r.n]));
  const us = new Map(usage.map((r) => [r.day, r]));
  const todaySec = us.get(today)?.sec ?? 0;
  const totalSite = siteAgg._sum.seconds ?? 0;
  const totalLearn = learnAgg._sum.watchedSec ?? 0;

  const stats: [string, string][] = [
    ["Total users", String(users)],
    ["New in 7 days", String(new7)],
    ["New in 30 days", String(new30)],
    ["Active today", String(dau)],
    ["Active in 7 days", String(wau)],
    ["Active in 30 days", String(mau)],
    ["Time on app (all time)", fmt(totalSite)],
    ["Time on app today", fmt(todaySec)],
    ["Avg per active user today", fmt(dau ? todaySec / dau : 0)],
    ["Lecture time watched", fmt(totalLearn)],
    ["Playlists tracked", String(playlists)],
    ["Lectures completed", String(lectures)],
  ];

  return (
    <>
      <h1>Admin</h1>
      <div className="grid">
        {stats.map(([label, value]) => (
          <div className="card" key={label}><small>{label}</small><h2>{value}</h2></div>
        ))}
      </div>

      <div className="grid">
        <div className="card">
          <h3>Sign-ups per day (30 days)</h3>
          <Bars days={days} values={days.map((d) => su.get(d) ?? 0)} label={(v) => `${v} new`} />
        </div>
        <div className="card">
          <h3>Active users per day</h3>
          <Bars days={days} values={days.map((d) => us.get(d)?.users ?? 0)} label={(v) => `${v} users`} />
        </div>
        <div className="card">
          <h3>Time on app per day</h3>
          <Bars days={days} values={days.map((d) => us.get(d)?.sec ?? 0)} label={fmt} />
        </div>
      </div>

      <div className="card" style={{ overflowX: "auto" }}>
        <h3>Users (top 50 by time on app)</h3>
        <table>
          <thead>
            <tr>
              <th>User</th><th>Joined</th><th>Last seen (UTC)</th>
              <th>Time on app</th><th>Learning time</th><th>Playlists</th><th>Lectures done</th>
            </tr>
          </thead>
          <tbody>
            {top.map((r) => (
              <tr key={r.username}>
                <td>{r.username}</td>
                <td>{date10(r.createdAt)}</td>
                <td>{r.lastSeenAt ? new Date(r.lastSeenAt).toISOString().slice(0, 16).replace("T", " ") : "-"}</td>
                <td>{fmt(r.siteSec)}</td><td>{fmt(r.learnSec)}</td>
                <td>{r.playlists}</td><td>{r.done}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}