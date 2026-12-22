const INTERVAL = 5000;
let last = Date.now();
let lastVid = "";
let hooked = null;

const vidId = () => new URLSearchParams(location.search).get("v"); // Shorts have no ?v=, so they're skipped
const adShowing = () => !!document.querySelector(".html5-video-player.ad-showing");
const send = (body) => chrome.runtime.sendMessage(body);

setInterval(() => {
  const now = Date.now();
  const elapsed = Math.min((now - last) / 1000, 30); // real time since the last tick
  last = now;

  const v = document.querySelector("video.html5-main-video") || document.querySelector("video");
  if (!v) return;

  if (hooked !== v) {
    hooked = v;
    v.addEventListener("ended", () => {
      if (adShowing()) return;
      const id = vidId() || lastVid;
      if (id) send({ videoId: id, deltaSec: 0, ended: true });
    });
  }

  const id = vidId();
  if (!id || v.paused || v.ended || adShowing()) return; // ads never count
  lastVid = id;
  send({ videoId: id, deltaSec: elapsed * v.playbackRate });
}, INTERVAL);