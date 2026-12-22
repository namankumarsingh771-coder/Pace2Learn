const DEFAULT_TZ = process.env.APP_TZ ?? "Asia/Kolkata";
const DAY = 86_400_000;

export const dayKey = (d = new Date(), tz = DEFAULT_TZ) =>
  d.toLocaleDateString("en-CA", { timeZone: tz });

export const shiftDay = (key: string, days: number) =>
  new Date(new Date(`${key}T00:00:00Z`).getTime() + days * DAY).toISOString().slice(0, 10);

export function validTz(tz: string) {
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; }
}

type V = { durationSec: number; watchedSec: number };
type S = { date: string; watchedSec: number };

/** Pace = average watched seconds/day over the last 7 days (fewer if just started). */
export function computeStats(videos: V[], snaps: S[], startedAt: Date, tz: string, asOf = dayKey(new Date(), tz)) {
  const total = videos.reduce((a, v) => a + v.durationSec, 0);
  const watched = videos.reduce((a, v) => a + Math.min(v.watchedSec, v.durationSec), 0);
  const remaining = total - watched;

  const span =
    Math.round(
      (new Date(`${asOf}T00:00:00Z`).getTime() - new Date(`${dayKey(startedAt, tz)}T00:00:00Z`).getTime()) / DAY
    ) + 1;
  const windowDays = Math.min(7, Math.max(1, span));
  const keys = new Set(Array.from({ length: windowDays }, (_, i) => shiftDay(asOf, -i)));
  const recent = snaps.filter((s) => keys.has(s.date)).reduce((a, s) => a + s.watchedSec, 0);

  const perDay = recent / windowDays;
  const daysLeft = remaining <= 0 ? 0 : perDay > 0 ? remaining / perDay : null;
  const etaDate = daysLeft === null ? null : new Date(`${shiftDay(asOf, Math.ceil(daysLeft))}T00:00:00Z`);

  return {
    totalSec: total, watchedSec: watched, remainingSec: remaining,
    percent: total ? (watched / total) * 100 : 0,
    perDaySec: perDay, daysLeft, etaDate,
  };
}