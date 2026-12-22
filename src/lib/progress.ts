import type { Prisma, Video } from "@/generated/prisma/client";
import { prisma } from "./prisma";
import { dayKey } from "./pace";

/** Single entry point for progress from the site player, the extension and manual buttons. */
export async function applyProgress(video: Video, tz: string, deltaSec: number, ended: boolean, countPace = true) {
  let add = Math.max(0, Math.min(60, Number(deltaSec) || 0));
  if (!ended && video.lastProgressAt) {
    // can't watch more than 2x real time: blocks double counting from two tabs
    const wall = (Date.now() - video.lastProgressAt.getTime()) / 1000;
    add = Math.min(add, wall * 2 + 2);
  }
  let watched = Math.min(video.durationSec, video.watchedSec + Math.round(add));
  if (ended) watched = video.durationSec;

  const delta = watched - video.watchedSec;
  const done = ended || watched >= video.durationSec * 0.9;
  if (delta <= 0 && !(done && !video.completedAt)) return;

  const ops: Prisma.PrismaPromise<unknown>[] = [
    prisma.video.update({
      where: { id: video.id },
      data: {
        watchedSec: watched,
        lastProgressAt: new Date(),
        completedAt: done && !video.completedAt ? new Date() : undefined,
      },
    }),
  ];
  // Manual "mark done" skips this so ticking off old lectures doesn't distort your pace.
  if (delta > 0 && countPace) {
    const date = dayKey(new Date(), tz);
    ops.push(
      prisma.dailySnapshot.upsert({
        where: { playlistId_date: { playlistId: video.playlistId, date } },
        create: { playlistId: video.playlistId, date, watchedSec: delta },
        update: { watchedSec: { increment: delta } },
      })
    );
  }
  await prisma.$transaction(ops);
}

export const resetVideo = (video: Video) =>
  prisma.video.update({
    where: { id: video.id },
    data: { watchedSec: 0, completedAt: null, lastProgressAt: null },
  });