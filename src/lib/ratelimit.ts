import { prisma } from "./prisma";

export function clientIp(h: any): string {
  const v = typeof h?.get === "function" ? h.get("x-forwarded-for") : h?.["x-forwarded-for"];
  return String(v ?? "unknown").split(",")[0].trim();
}

/** Returns true if the action is allowed. */
export async function rateLimit(key: string, max: number, windowSec: number) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowSec * 1000);
  const row = await prisma.rateLimit.findUnique({ where: { key } });
  if (!row || row.windowStart < cutoff) {
    await prisma.rateLimit.upsert({
      where: { key },
      create: { key, count: 1, windowStart: now },
      update: { count: 1, windowStart: now },
    });
    return true;
  }
  if (row.count >= max) return false;
  await prisma.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
  return true;
}