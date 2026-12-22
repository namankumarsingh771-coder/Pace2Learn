const API = "https://www.googleapis.com/youtube/v3";

async function yt(path: string, params: Record<string, string>) {
  const qs = new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY! });
  const r = await fetch(`${API}/${path}?${qs}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`YouTube API error ${r.status}`);
  return r.json();
}

export function parseUrl(input: string) {
  const u = new URL(input.trim());
  const list = u.searchParams.get("list");
  if (list) return { kind: "playlist" as const, id: list };
  const v = u.searchParams.get("v") ?? (u.hostname === "youtu.be" ? u.pathname.slice(1) : null);
  if (v) return { kind: "video" as const, id: v };
  throw new Error("Not a YouTube playlist or video URL");
}

function isoToSec(iso: string) {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return Number(m?.[1] ?? 0) * 3600 + Number(m?.[2] ?? 0) * 60 + Number(m?.[3] ?? 0);
}

export type VideoInfo = { ytVideoId: string; title: string; durationSec: number };

async function details(ids: string[]) {
  const out = new Map<string, VideoInfo>();
  for (let i = 0; i < ids.length; i += 50) {
    const d = await yt("videos", { part: "contentDetails,snippet", id: ids.slice(i, i + 50).join(",") });
    for (const it of d.items ?? []) {
      out.set(it.id, {
        ytVideoId: it.id,
        title: it.snippet.title,
        durationSec: isoToSec(it.contentDetails.duration),
      });
    }
  }
  return out;
}

export async function fetchSource(input: string) {
  const p = parseUrl(input);
  if (p.kind === "video") {
    const v = (await details([p.id])).get(p.id);
    if (!v || v.durationSec === 0) throw new Error("Video not found, private, or live");
    return { ytId: `v_${p.id}`, title: v.title, videos: [v] };
  }
  const meta = await yt("playlists", { part: "snippet", id: p.id });
  if (!meta.items?.length) throw new Error("Playlist not found. It may be private.");
  const title: string = meta.items[0].snippet.title ?? "Untitled playlist";

  const ids: string[] = [];
  let token: string | undefined;
  do {
    const d = await yt("playlistItems", {
      part: "contentDetails", maxResults: "50", playlistId: p.id,
      ...(token ? { pageToken: token } : {}),
    });
    ids.push(...d.items.map((i: any) => i.contentDetails.videoId));
    token = d.nextPageToken;
  } while (token);

  const unique = [...new Set(ids)];
  const info = await details(unique);
  const videos = unique
    .map((id) => info.get(id))
    .filter((v): v is VideoInfo => !!v && v.durationSec > 0); // skips deleted, private, live
  if (!videos.length) throw new Error("No watchable videos in this playlist");
  return { ytId: p.id, title, videos };
}