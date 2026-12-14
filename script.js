(() => {
const LIVES = 3;                    // wrong guesses allowed across the whole run
const SIZES = [2, 3, 4];         // grid side length for each level
const $ = id => document.getElementById(id);
const key = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

const list = [...(window.PUZZLES || [])].sort((a, b) => a.date.localeCompare(b.date));
const today = key(new Date());
const p = list.filter(x => x.date <= today).pop();
if (!p) { $("lead").textContent = "No puzzle yet. Check back soon."; $("actions").hidden = true; return; }
const num = list.indexOf(p) + 1;
const total = Math.min(SIZES.length, p.levels.length);

// same shuffle for every player on a given day
function shuffle(arr, text) {
  let seed = [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// deal real photos from the pool level by level, reshuffling only when it runs out
let deck = [], round = 0;
const levels = SIZES.slice(0, total).map((size, n) => {
  const need = size * size - 1, real = [];
  if (new Set(p.real).size < need) console.warn("Level " + (n + 1) + " needs " + need + " real photos.");
  while (real.length < need && p.real.length) {
    if (!deck.length) deck = shuffle(p.real, p.date + "deck" + round++);
    const at = deck.findIndex(s => !real.includes(s));
    if (at < 0) { deck = []; if (new Set(p.real).size <= real.length) break; continue; }
    real.push(deck.splice(at, 1)[0]);
  }
  const pics = shuffle([p.levels[n].ai, ...real], p.date + "level" + n);
  return { size, pics, answer: pics.indexOf(p.levels[n].ai), tell: p.levels[n].tell || "" };
});

const load = () => { try { return JSON.parse(localStorage.getItem("spotai-levels3")) || {}; } catch { return {}; } };
const data = load(); data.games = data.games || {};
const g = data.games[p.date] || (data.games[p.date] = { level: 0, picks: [], cleared: 0, done: false });
const save = () => { try { localStorage.setItem("spotai-levels3", JSON.stringify(data)); } catch {} };
let sel = null, view = 0, cells = [];

const lv = () => levels[g.level];
const picks = () => g.picks[g.level] || (g.picks[g.level] = []);
const flags = () => ((g.flags || (g.flags = []))[g.level] || (g.flags[g.level] = []));   // suspicious pictures
const solved = () => picks().includes(lv().answer);
const wrongTotal = () => g.picks.reduce((sum, ps, n) => sum + (ps || []).filter(i => i !== levels[n].answer).length, 0);
const over = () => g.done || solved();   // current grid is finished

// the clock runs only while an unsolved grid is on screen
const elapsed = () => (g.time || 0) + (g.since ? Date.now() - g.since : 0);
const clock = ms => { const t = Math.floor(ms / 100); return Math.floor(t / 600) + ":" + String(Math.floor(t / 10) % 60).padStart(2, "0") + "." + t % 10; };
const resume = () => { if (!g.since) g.since = Date.now(); save(); };
const pause = () => { g.time = elapsed(); g.since = null; };
const showTime = () => { $("time").textContent = "⏱ " + clock(elapsed()); };

$("meta").innerHTML = "No. " + num + "<br>" + new Date(p.date + "T12:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
$("lead").textContent = "Find the AI image in each grid. " + total + " levels, " + LIVES + " wrong guesses for the whole run.";

const circle = '<svg viewBox="0 0 100 100" aria-hidden="true"><path pathLength="400" d="M62 9C32 0 6 22 7 52s27 44 52 40 36-24 33-47S71 8 40 12"/></svg>';

function build() {
  const grid = $("grid");
  grid.textContent = "";
  grid.style.gridTemplateColumns = grid.style.gridTemplateRows = "repeat(" + lv().size + ",minmax(0,1fr))";
  cells = lv().pics.map((src, i) => {
    const b = document.createElement("button");
    b.className = "cell";
    b.onclick = () => {
      if (over() || picks().includes(i)) { open(i); return; }
      if (sel === i) { open(i); return; }   // second tap enlarges
      sel = i; $("msg").textContent = "Picture " + (i + 1) + " selected. Tap again to enlarge."; draw();
    };
    const img = new Image();
    img.src = src; img.alt = "Picture " + (i + 1);
    b.append(img); grid.append(b);
    return b;
  });
  sel = null;
  draw();
}

function draw() {
  const { size, answer } = lv();
  cells.forEach((b, i) => {
    b.querySelectorAll("span,svg").forEach(e => e.remove());
    const wrong = picks().includes(i) && i !== answer, isAI = over() && i === answer;
    b.className = "cell" + (sel === i ? " sel" : "") + (wrong ? " wrong" : "") + (isAI ? " ai" : "");
    b.insertAdjacentHTML("beforeend", '<span class="n">' + (i + 1) + "</span>");
    const flagged = !over() && !wrong && flags().includes(i);
    if (flagged) { b.classList.add("flagged"); b.insertAdjacentHTML("beforeend", '<span class="flag">⚑</span>'); }
    b.setAttribute("aria-label", "Picture " + (i + 1) + (flagged ? ", flagged" : ""));
    if (isAI) b.insertAdjacentHTML("beforeend", circle + '<span class="tag">AI</span>');
    else if (wrong) b.insertAdjacentHTML("beforeend", '<span class="tag">REAL</span>');
  });
  $("level").textContent = "Level " + (g.level + 1) + " of " + total + " · " + size + "×" + size;
  const left = LIVES - wrongTotal();
  $("lives").innerHTML = Array.from({ length: LIVES }, (_, i) => '<i class="' + (i >= left ? "used" : "") + '"></i>').join("") + " " + left + " left";
  $("zoom").disabled = sel === null; $("guess").disabled = sel === null;
  $("zoom").hidden = $("guess").hidden = $("flag").hidden = over();
  $("flag").disabled = sel === null || picks().includes(sel);
  $("flag").textContent = flags().includes(sel) ? "⚑ Unflag" : "⚑ Flag";
  $("go").hidden = !solved() || g.done;
  $("show").hidden = !g.done;
  if (solved() && !g.done) $("msg").textContent = "Level " + (g.level + 1) + " cleared. " + lv().tell;
  if (g.done) $("msg").textContent = lv().tell;
  const waiting = !g.started && !g.done;   // pictures stay hidden until Start
  $("start").hidden = !waiting;
  $("grid").style.visibility = waiting ? "hidden" : "";
  $("time").hidden = g.done && g.time === undefined;
  showTime();
}

function stats() {
  const done = Object.entries(data.games).filter(([, v]) => v.done).sort();
  let streak = 0, prev = null;
  for (const [d, v] of done) {
    const next = prev && (() => { const x = new Date(prev + "T12:00"); x.setDate(x.getDate() + 1); return key(x); })();
    streak = v.cleared === total ? (d === next ? streak + 1 : 1) : 0;
    prev = d;
  }
  if (prev) { const y = new Date(); y.setDate(y.getDate() - 1); if (prev < key(y)) streak = 0; }
  const wins = done.filter(([, v]) => v.cleared === total).length;
  const best = Math.max(0, ...done.map(([, v]) => v.cleared));
  return [[done.length, "played"], [done.length ? Math.round(wins / done.length * 100) + "%" : "0%", "beat all"], [streak, "streak"], [best, "best level"]];
}

function result() {
  const r = $("result");
  r.innerHTML = "<h2></h2><p id='tell'></p>";
  const h = r.querySelector("h2");
  $("tell").textContent = lv().tell;
  if (g.time !== undefined) {
    const full = Object.values(data.games).filter(v => v.done && v.cleared === total && v.time !== undefined).map(v => v.time);
    r.insertAdjacentHTML("beforeend", "<p class='yourtime'>Your time <b>" + clock(g.time) + "</b>" + (full.length ? " · best full clear " + clock(Math.min(...full)) : "") + "</p>");
  }
  h.textContent = g.cleared === total ? "You beat all " + total + " levels." : "Out of guesses. It was picture " + (lv().answer + 1) + ".";
  const rows = g.picks.map((ps, n) => (n + 1) + " " + ps.map(i => i === levels[n].answer ? "🟩" : "🟥").join(""));
  const share = "Spot the AI No. " + num + " " + g.cleared + "/" + total + (g.time !== undefined ? " ⏱ " + clock(g.time) : "") + "\n" + rows.join("\n") +
    (location.protocol.startsWith("http") ? "\n" + location.href.split("#")[0] : "");
  r.insertAdjacentHTML("beforeend",
    "<div class='stats'>" + stats().map(([v, l]) => "<div><b>" + v + "</b>" + l + "</div>").join("") + "</div>" +
    "<div id='shareText'></div><div class='actions'><button class='primary' id='copy'>Copy result</button></div><p class='meta' id='count' style='text-align:left'></p>");
  $("shareText").textContent = share;
  $("copy").onclick = () => {
    const b = $("copy");
    const fail = () => { getSelection().selectAllChildren($("shareText")); b.textContent = "Selected, now copy it"; };
    navigator.clipboard ? navigator.clipboard.writeText(share).then(() => b.textContent = "Copied", fail) : fail();
  };
}

function toggleFlag(i) {
  if (i === null || over() || picks().includes(i)) return;
  const at = flags().indexOf(i);
  at < 0 ? flags().push(i) : flags().splice(at, 1);
  save(); draw();
}

function showResult() {
  result();
  $("res").showModal();
}

function guess(i) {
  if (i === null || over() || picks().includes(i)) return;
  picks().push(i);
  if (i === lv().answer) {
    pause();
    g.cleared = g.level + 1;
    g.done = g.cleared === total;
    $("msg").textContent = "";
  } else {
    g.done = wrongTotal() >= LIVES;
    if (g.done) pause();
    $("msg").textContent = g.done ? "" : "That one is a real photo. Try again.";
  }
  sel = null; save(); draw();
  if (g.done) showResult();
}

function open(i) {
  const n = lv().pics.length;
  view = (i + n) % n;
  const big = $("big");
  // size the enlarged picture to its own shape, as large as fits on screen
  big.onload = () => { big.style.width = "min(100%, calc(" + big.naturalWidth / big.naturalHeight + " * (100dvh - 270px)))"; };
  big.src = lv().pics[view]; $("big").alt = "Picture " + (view + 1);
  $("count-big").textContent = "Picture " + (view + 1) + " of " + n;
  $("pick").hidden = over();
  $("pick").disabled = picks().includes(view);
  $("bigflag").hidden = over() || picks().includes(view);
  $("bigflag").textContent = flags().includes(view) ? "⚑ Unflag" : "⚑ Flag";
  if (!$("dlg").open) $("dlg").showModal();
}

$("guess").onclick = () => guess(sel);
$("go").onclick = () => { g.level++; resume(); $("msg").textContent = ""; build(); };
$("start").onclick = () => { g.started = true; resume(); draw(); };
setInterval(() => { if (g.since) showTime(); }, 100);
$("show").onclick = showResult;
$("resclose").onclick = () => $("res").close();
$("pick").onclick = () => { $("dlg").close(); guess(view); };
$("zoom").onclick = () => open(sel);
$("flag").onclick = () => toggleFlag(sel);
$("bigflag").onclick = () => { toggleFlag(view); open(view); };
$("prev").onclick = () => open(view - 1);
$("next").onclick = () => open(view + 1);
$("close").onclick = () => $("dlg").close();
$("dlg").addEventListener("keydown", e => { if (e.key === "ArrowLeft") open(view - 1); if (e.key === "ArrowRight") open(view + 1); });

setInterval(() => {
  const now = new Date(), mid = new Date(now);
  mid.setHours(24, 0, 0, 0);
  if (key(now) !== today && list.some(x => x.date === key(now))) { location.reload(); return; }
  const c = $("count");
  if (!c) return;
  const s = Math.floor((mid - now) / 1000), f = n => String(n).padStart(2, "0");
  c.textContent = "Next puzzle in " + f(s / 3600 | 0) + ":" + f(s / 60 % 60 | 0) + ":" + f(s % 60);
}, 1000);

build();
if (g.done) showResult();
})();
