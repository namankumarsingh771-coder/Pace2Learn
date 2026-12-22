import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { computeStats } from "@/lib/pace";
import AddPlaylist from "@/components/AddPlaylist";
import AutoRefresh from "@/components/AutoRefresh";
import InstallButton from "@/components/InstallButton";
import { SignOut } from "@/components/AuthButtons";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getUser();
  if (!user) redirect("/login");

  const playlists = await prisma.playlist.findMany({
    where: { userId: user.id },
    include: {
      videos: { select: { durationSec: true, watchedSec: true } },
      snapshots: { select: { date: true, watchedSec: true } },
    },
    orderBy: { startedAt: "desc" },
  });

  const isAdmin = user.username === process.env.ADMIN_USERNAME;

  return (
    <>
      <AutoRefresh />

      <div className="row" style={{ alignItems: "center" }}>
        <h1 style={{ flex: 1, margin: "8px 0" }}>
          Pace<span style={{ color: "var(--accent)" }}>2</span>Learn
        </h1>
        <InstallButton />
        {isAdmin && (
          <Link href="/admin" style={{ textDecoration: "none" }}>
            <button className="ghost">Admin</button>
          </Link>
        )}
        <Link href="/settings" style={{ textDecoration: "none" }}>
          <button className="ghost">Settings</button>
        </Link>
        <SignOut />
      </div>

      <p>
        <small>Hi, {user.username}</small>
      </p>

      <AddPlaylist />

      {playlists.length === 0 && (
        <p>
          <small>No playlists yet. Paste a YouTube playlist or video link above and click Track.</small>
        </p>
      )}

      {playlists.map((p) => {
        const s = computeStats(p.videos, p.snapshots, p.startedAt, user.timezone);
        return (
          <Link
            key={p.id}
            href={`/playlist/${p.id}`}
            style={{ textDecoration: "none", color: "inherit", display: "block" }}
          >
            <div className="card">
              <b>{p.title}</b>
              <div className="bar" style={{ margin: "8px 0" }}>
                <div style={{ width: `${s.percent}%` }} />
              </div>
              <small>
                {s.percent.toFixed(1)}% ·{" "}
                {s.daysLeft === null ? "no pace yet" : `${Math.ceil(s.daysLeft)} days left`}
              </small>
            </div>
          </Link>
        );
      })}
    </>
  );
}