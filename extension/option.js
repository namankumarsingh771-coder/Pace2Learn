const $ = (id) => document.getElementById(id);
chrome.storage.sync.get(["server", "token"], (v) => {
  $("server").value = v.server || "";
  $("token").value = v.token || "";
});
$("save").onclick = () =>
  chrome.storage.sync.set({ server: $("server").value.trim(), token: $("token").value.trim() }, () => {
    $("msg").textContent = "Saved";
  });