import "dotenv/config";

let token = "";
const all = [];
do {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${process.env.GEMINI_API_KEY}` +
    (token ? `&pageToken=${token}` : "");
  const r = await fetch(url);
  const d = await r.json();
  if (!r.ok) {
    console.log("Error", r.status, JSON.stringify(d).slice(0, 300));
    process.exit(1);
  }
  all.push(...d.models);
  token = d.nextPageToken || "";
} while (token);

console.log("Total models:", all.length);
const names = all
  .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
  .map((m) => m.name.replace("models/", ""))
  .filter((n) => /flash|pro/.test(n) && !/tts|image|live|audio|robotics|computer|transcribe|embedding/.test(n));
console.log(names.join("\n"));