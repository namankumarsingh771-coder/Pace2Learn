let cache = { ids: new Set(), at: 0 };

async function api(path, init = {}) {
  const { token, server } = await chrome.storage.sync.get(["token", "server"]);
  if (!token || !server) throw new Error("not configured");
  return fetch(server.replace(/\/$/, "") + path, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
  });
}

async function refreshIds(force) {
  if (!force && Date.now() - cache.at < 120000) return;
  const r = await api("/api/track");
  if (r.ok) cache = { ids: new Set((await r.json()).ids), at: Date.now() };
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  (async () => {
    try {
      await refreshIds(false);
      // a just-added playlist: re-check at most every 20 seconds
      if (!cache.ids.has(msg.videoId) && Date.now() - cache.at > 20000) await refreshIds(true);
      if (!cache.ids.has(msg.videoId)) return reply({ ok: true, tracked: false }); // nothing leaves your machine
      const r = await api("/api/track", { method: "POST", body: JSON.stringify(msg) });
      reply({ ok: r.ok, tracked: true });
    } catch {
      reply({ ok: false });
    }
  })();
  return true;
});