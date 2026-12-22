import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { buildCorpus } from "@/lib/transcript";
import { analyzeCoverage } from "@/lib/gemini";
import { rateLimit } from "@/lib/ratelimit";

export const maxDuration = 60;

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!(await rateLimit(`analyze:${user.id}`, 20, 3600))) return new Response("Too many analyses", { status: 429 });

  const { syllabus } = await req.json();
  if (typeof syllabus !== "string" || syllabus.trim().length < 20)
    return new Response("Write your syllabus in more detail", { status: 400 });

  const pl = await prisma.playlist.findFirst({ where: { id: params.id, userId: user.id } });
  if (!pl) return new Response("Not found", { status: 404 });

  const { text, noCaptions, pending } = await buildCorpus(pl.id);
  if (pending > 0) return new Response("Transcripts aren't ready yet", { status: 409 });
  if (!text) return new Response("No captions available for any video", { status: 422 });

  const topics = await analyzeCoverage(syllabus, text);
  if (!topics.length) return new Response("Analysis failed, try again", { status: 502 });

  const missing = topics.filter((t) => !t.covered);
  const coverage = Math.round(((topics.length - missing.length) / topics.length) * 100);
  const verdict =
    coverage >= 80 ? "Start it: covers almost everything you need."
    : coverage >= 50 ? `Worth starting, but you'll need another source for ${missing.length} topic(s).`
    : `Skip it: it misses ${missing.length} of ${topics.length} topics.`;

  await prisma.syllabusAnalysis.create({
    data: { playlistId: pl.id, syllabus, topics, coveragePercent: coverage, verdict },
  });
  return Response.json({ topics, coverage, verdict, noCaptions });
}