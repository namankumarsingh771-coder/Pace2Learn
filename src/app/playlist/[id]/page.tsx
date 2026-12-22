import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { computeStats, dayKey } from "@/lib/pace";
import Player from "@/components/Player";
import SyllabusCheck from "@/components/SyllabusCheck";
import AutoRefresh from "@/components/AutoRefresh";
import PlaylistActions from "@/components/PlaylistActions";
import VideoList from "@/components/VideoList";

export const dynamic = "force-dynamic";
const mins = (s: number) => `${Math.round(s / 60)} min`;

export default async function PlaylistPage({ params }: { params: { id: string } }) {
  const user = await getUser();
  if (!user) redirect("/login");

  const p = await prisma.playlist.findFirst({
    where: { id: params.id, userId: user.id },
    include: {
      videos: { orderBy: { position: "asc" } },
      snapshots: { orderBy: { date: "desc" } },
    },
  });
  if (!p) notFound();

  const s = computeStats(p.videos, p.snapshots, p.startedAt, user.timezone);
  const today = dayKey(new Date(), user.timezone);
  const done = p.videos.filter((v) => v.completedAt);
  const left = p.videos.filter((v) => !v.completedAt);

  return (
    <>
      <AutoRefresh />
      <Link href="/">← Back</Link>
      <h1>{p.title}</h1>
      <PlaylistActions playlistId={p.id} single={p.ytId.startsWith("v_")} />

      <div className="grid">
        <div className="card"><small>Progress</small><h2>{s.percent.toFixed(1)}%</h2></div>
        <div className="card"><small>Lectures</small><h2>{done.length}/{p.videos.length}</h2></div>
        <div className="card"><small>Pace</small><h2>{mins(s.perDaySec)}/day</h2></div>
        <div className="card">
          <small>Finish in</small>
          <h2>{s.daysLeft === null ? "-" : `${Math.ceil(s.daysLeft)} days`}</h2>
          <small>{s.etaDate?.toISOString().slice(0, 10)}</small>
        </div>
      </div>

      <div style={{ margin: "16px 0" }}>
        <Player playlistId={p.id} ytId={p.ytId} />
      </div>
      
      <div className="grid">
        <div className="card">
          <h3>Learned so far ({done.length})</h3>
          <VideoList
            items={done.map((v) => ({ id: v.id, title: v.title, ytVideoId: v.ytVideoId }))}
            playlistId={p.id}
            undo
            empty="Nothing completed yet."
          />
        </div>
        <div className="card">
          <h3>Left to learn ({left.length})</h3>
          <VideoList
            items={left.map((v) => ({ id: v.id, title: v.title, ytVideoId: v.ytVideoId }))}
            playlistId={p.id}
            empty="All lectures done!"
          />
        </div>
      </div>

      <div className="card">
        <h3>Daily history</h3>
        <table>
          <thead><tr><th>Date</th><th>Watched</th><th>Total %</th><th>Days left</th></tr></thead>
          <tbody>
            {p.snapshots.map((d) => {
              const live = d.date === today; // today's row shows live numbers
              const pct = live ? s.percent : d.percent;
              const dl = live ? s.daysLeft : d.daysLeft;
              return (
                <tr key={d.id}>
                  <td>{d.date}</td><td>{mins(d.watchedSec)}</td>
                  <td>{pct.toFixed(1)}</td><td>{dl === null ? "-" : Math.ceil(dl)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <SyllabusCheck playlistId={p.id} />
    </>
  );
}