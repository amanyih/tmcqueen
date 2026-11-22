// Seeds a demo typist with ~120 results spread over 90 days (dev only).
const B = "http://localhost:3000";
const API = "http://localhost:5000/api";
const email = `dash-${Date.now()}@example.test`;
const jar = [];
const r = await fetch(`${B}/api/auth/sign-up/email`, { method: "POST", headers: { "Content-Type": "application/json", Origin: B }, body: JSON.stringify({ email, password: "password123", name: "Dash Board" }) });
const cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
const { token } = await (await fetch(`${B}/api/auth/token`, { headers: { cookie } })).json();
const H = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
const letters = "abcdefghijklmnopqrstuvwxyz";
let seed = 7; const rand = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const kinds = ["free", "free", "free", "adaptive", "adaptive", "drill", "lesson", "text"];
for (let i = 0; i < 120; i++) {
  const progress = i / 120;
  const wpm = 45 + progress * 25 + (rand() - 0.5) * 14;
  const keyStats = {}; const bigramStats = {};
  for (const l of letters) {
    const weak = "zqxv".includes(l) ? 3 : "bpy".includes(l) ? 1.8 : 1;
    const n = 5 + Math.floor(rand() * 20);
    keyStats[l] = [n, Math.min(n, Math.round(n * 0.02 * weak * (1 + rand()))), Math.round(n * (150 + 60 * weak) * (1.2 - progress * 0.3)), n];
  }
  for (const b of ["th", "he", "in", "er", "qu", "zy", "ex", "ve", "an", "on"]) {
    const n = 3 + Math.floor(rand() * 8);
    bigramStats[b] = [n, "quzyex".includes(b[0]) ? Math.round(n * 0.2) : 0, Math.round(n * ("quzyex".includes(b[0]) ? 330 : 170)), n];
  }
  const kind = kinds[Math.floor(rand() * kinds.length)];
  const words = rand() < 0.5;
  const res = await fetch(`${API}/result`, { method: "POST", headers: H, body: JSON.stringify({
    kind, wpm, rawWpm: wpm + 4 + rand() * 6, accuracy: 92 + rand() * 7.5, charactersTotal: 200,
    mode: words ? "WORDS" : "TIME", submode: words ? [25, 50, 100][i % 3] : [15, 30, 60][i % 3],
    punctuation: rand() < 0.2, numbers: rand() < 0.1, testLanguage: rand() < 0.85 ? "english" : "spanish",
    keySpacing: Array.from({ length: 50 }, () => 120 + rand() * 120), keyDuration: [], duration: 30000,
    consistency: 70 + rand() * 25, burst: wpm + 30, wpmSeries: Array.from({ length: 30 }, (_, s) => wpm - 5 + (s % 7)), rawSeries: Array.from({ length: 30 }, () => wpm + 5), errorSeries: Array.from({ length: 30 }, (_, s) => (s % 9 === 0 ? 1 : 0)),
    charStats: { correct: 190, incorrect: 4, corrected: 6, keystrokes: 200 }, keyStats, bigramStats,
  }) });
  if (!res.ok) { console.error(i, res.status, await res.text()); process.exit(1); }
}
const me = await (await fetch(`${API}/user/me`, { headers: H })).json();
console.log(JSON.stringify({ email, id: me.data.id, username: me.data.username }));
