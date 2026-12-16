(async () => {
const LIVES = 3;                    // wrong guesses allowed across the whole run
const SIZES = [2, 3, 4];         // grid side length for each level
const $ = id => document.getElementById(id);
const key = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

// each day's pictures live in images/dd-mm-yyyy/  (real01.png..., ai1.png, ai2.png, ai3.png)
const flip = d => d.split("-").reverse().join("-");
const iso = d => /^\d\d-/.test(d) ? flip(d) : d;
const two = n => String(n).padStart(2, "0");
const entries = Object.fromEntries((window.PUZZLES || []).map(x => [iso(x.date), x]));   // optional extras per day
const today = key(new Date());
const first = window.FIRST_DAY ? iso(window.FIRST_DAY) : Object.keys(entries).sort()[0] || today;   // puzzle No. 1
const pathIn = date => f => f.includes("/") ? f : "images/" + flip(date) + "/" + f;
const aiFiles = date => SIZES.map((_, n) => pathIn(date)(entries[date]?.levels?.[n]?.ai || "ai" + (n + 1) + ".png"));
const realFile = (date, n) => pathIn(date)("real" + two(n) + ".png");

// Every day has exactly ai1-ai3.png and real01-real26.png, so nothing is ever searched for.
// A day exists if its ai1.png exists: one small request per day, remembered for the visit.
const REAL_COUNT = 26;
const probe = src => new Promise(done => { const i = new Image(); i.onload = () => done(true); i.onerror = () => done(false); i.src = src; });
const known = {};   // file -> Promise<boolean>
const memo = (() => { try { return JSON.parse(sessionStorage.getItem("spotai-found")) || {}; } catch { return {}; } })();
const remember = (src, ok) => { memo[src] = ok; try { sessionStorage.setItem("spotai-found", JSON.stringify(memo)); } catch {} return ok; };
const exists = src => src in memo ? Promise.resolve(memo[src]) : known[src] || (known[src] = (location.protocol.startsWith("http")
  ? fetch(src, { method: "HEAD" }).then(r => r.status === 404 ? false : r.ok || probe(src), () => probe(src))
  : probe(src)).then(ok => remember(src, ok)));

// can this day be played? Future days and days before the first are decided without any request.
const inRange = date => date >= first && date <= today;
const dayKnown = date => !inRange(date) ? false : (aiFiles(date)[0] in memo ? memo[aiFiles(date)[0]] : undefined);
const ready = date => inRange(date) ? exists(aiFiles(date)[0]) : Promise.resolve(false);

function getDay(date) {
  const x = entries[date] || {};
  const real = x.real ? x.real.map(pathIn(date)) : Array.from({ length: REAL_COUNT }, (_, i) => realFile(date, i + 1));
  const levels = aiFiles(date).map((ai, n) => ({ ai, tell: x.levels?.[n]?.tell || x.tells?.[n] || "" }));
  return { date, real, levels };
}

// opening day: the newest puzzle up to today
const shift = (date, n) => { const d = new Date(date + "T12:00"); d.setDate(d.getDate() + n); return key(d); };
async function openingDay() {
  for (let d = today, n = 0; d >= first && n < 60; d = shift(d, -1), n++) if (await ready(d)) return d;
}
const latest = await openingDay();
if (!latest) { $("loading").hidden = true; $("lead").textContent = "No puzzle yet. Check back soon."; $("actions").hidden = true; return; }
let p, num, levels, g;
let total = SIZES.length;     // the bonus round has just one level
let isBonus = false;
const lives = () => isBonus ? 1 : LIVES;   // the bonus round allows a single guess

// repeatable shuffle: the same text always gives the same order
function shuffle(arr, text) {
  let seed = [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// deal real photos from the pool level by level, reshuffling only when it runs out
function deal(day, sizes = SIZES) {
  let deck = [], round = 0;
  return sizes.map((size, n) => {
    const need = Math.min(size * size - 1, new Set(day.real).size), real = [];
    while (real.length < need) {
      if (!deck.length) deck = shuffle(day.real, day.date + "deck" + round++);
      const at = deck.findIndex(s => !real.includes(s));
      if (at < 0) { deck = []; continue; }
      real.push(deck.splice(at, 1)[0]);
    }
    const ai = day.levels[n].ai;
    const pics = shuffle([ai, ...real], String(Math.random()));   // new positions every visit
    const old = shuffle([ai, ...real], day.date + "level" + n);   // only for reading older saves
    return { size, ai, pics, old, answer: pics.indexOf(ai), tell: day.levels[n].tell };
  });
}

const load = () => { try { return JSON.parse(localStorage.getItem("spotai-levels3")) || {}; } catch { return {}; } };
const data = load(); data.games = data.games || {};
const save = () => { try { localStorage.setItem("spotai-levels3", JSON.stringify(data)); } catch {} };
let sel = null, view = 0, cells = [];

const lv = () => levels[g.level];
const picks = () => g.picks[g.level] || (g.picks[g.level] = []);
const flags = () => ((g.flags || (g.flags = []))[g.level] || (g.flags[g.level] = []));   // suspicious pictures
// guesses and flags are saved by file name, because positions change between visits
const has = (saved, i) => saved.includes(lv().pics[i]);
const solved = () => picks().includes(lv().ai);
const wrongTotal = () => g.picks.reduce((sum, ps, n) => sum + (ps || []).filter(f => f !== levels[n].ai).length, 0);
const over = () => g.done || solved();   // current grid is finished

// the clock runs only while an unsolved grid is on screen
const elapsed = () => (g.time || 0) + (g.since ? Date.now() - g.since : 0);
const clock = ms => { const t = Math.floor(ms / 100); return Math.floor(t / 600) + ":" + String(Math.floor(t / 10) % 60).padStart(2, "0") + "." + t % 10; };
const resume = () => { if (!g.since) g.since = Date.now(); save(); };
const pause = () => { g.time = elapsed(); g.since = null; };
const showTime = () => { $("time").textContent = "⏱ " + clock(elapsed()); };

$("lead").textContent = "Find the AI image in each grid. " + total + " levels, " + LIVES + " wrong guesses for the whole run.";

const circle = '<svg viewBox="0 0 100 100" aria-hidden="true"><path pathLength="400" d="M62 9C32 0 6 22 7 52s27 44 52 40 36-24 33-47S71 8 40 12"/></svg>';

// spinner while pictures are on their way
let token = 0;
function setLoading(on) {
  $("loading").hidden = !on;
  $("board").classList.toggle("busy", on);
  $("actions").style.visibility = on ? "hidden" : "";
}
const preload = pics => pics.forEach(src => { new Image().src = src; });

function build() {
  const mine = ++token;
  setLoading(true);
  const grid = $("grid");
  grid.textContent = "";
  grid.style.gridTemplateColumns = grid.style.gridTemplateRows = "repeat(" + lv().size + ",minmax(0,1fr))";
  cells = lv().pics.map((src, i) => {
    const b = document.createElement("button");
    b.className = "cell";
    b.onclick = () => {
      if (over() || has(picks(), i)) { open(i); return; }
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
  Promise.all(cells.map(b => b.querySelector("img").decode().catch(() => {}))).then(() => {
    if (mine !== token) return;   // the player has moved on to another day
    setLoading(false);
    if (g.started && !over()) resume();   // the clock waits for the pictures
    if (levels[g.level + 1]) preload(levels[g.level + 1].pics);
  });
}

function draw() {
  const { size, answer } = lv();
  cells.forEach((b, i) => {
    b.querySelectorAll("span,svg").forEach(e => e.remove());
    const wrong = has(picks(), i) && i !== answer, isAI = over() && i === answer;
    b.className = "cell" + (sel === i ? " sel" : "") + (wrong ? " wrong" : "") + (isAI ? " ai" : "");
    b.insertAdjacentHTML("beforeend", '<span class="n">' + (i + 1) + "</span>");
    const flagged = !over() && !wrong && has(flags(), i);
    if (flagged) { b.classList.add("flagged"); b.insertAdjacentHTML("beforeend", '<span class="flag">⚑</span>'); }
    b.setAttribute("aria-label", "Picture " + (i + 1) + (flagged ? ", flagged" : ""));
    if (isAI) b.insertAdjacentHTML("beforeend", circle + '<span class="tag">AI</span>');
    else if (wrong) b.insertAdjacentHTML("beforeend", '<span class="tag">REAL</span>');
  });
  $("level").textContent = (isBonus ? "Bonus" : "Level " + (g.level + 1) + " of " + total) + " · " + size + "×" + size;
  const left = lives() - wrongTotal();
  $("lives").innerHTML = Array.from({ length: lives() }, (_, i) => '<i class="' + (i >= left ? "used" : "") + '"></i>').join("") + " " + left + " left";
  $("zoom").disabled = sel === null; $("guess").disabled = sel === null;
  $("zoom").hidden = $("guess").hidden = $("flag").hidden = over();
  $("flag").disabled = sel === null || has(picks(), sel);
  $("flag").textContent = has(flags(), sel) ? "⚑ Unflag" : "⚑ Flag";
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
  for (const [d, v] of done.filter(([, v]) => !v.late)) {   // archive plays do not count toward streaks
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
  if (isBonus) {
    r.innerHTML = "<h2></h2><p class='yourtime'>Your time <b>" + clock(g.time || 0) + "</b></p>";
    r.querySelector("h2").textContent = g.cleared ? "Bonus cleared." : "Out of guesses. It was picture " + (lv().answer + 1) + ".";
    return;
  }
  r.innerHTML = "<h2></h2><p id='tell'></p>";
  const h = r.querySelector("h2");
  $("tell").textContent = lv().tell;
  if (g.time !== undefined) {
    const full = Object.values(data.games).filter(v => v.done && v.cleared === total && v.time !== undefined).map(v => v.time);
    r.insertAdjacentHTML("beforeend", "<p class='yourtime'>Your time <b>" + clock(g.time) + "</b>" + (full.length ? " · best full clear " + clock(Math.min(...full)) : "") + "</p>");
  }
  h.textContent = g.cleared === total ? "You beat all " + total + " levels." : "Out of guesses. It was picture " + (lv().answer + 1) + ".";
  const rows = g.picks.map((ps, n) => (n + 1) + " " + ps.map(f => f === levels[n].ai ? "🟩" : "🟥").join(""));
  const share = "Spot the AI " + (num > 0 ? "No. " + num : flip(p.date)) + " " + g.cleared + "/" + total + (g.time !== undefined ? " ⏱ " + clock(g.time) : "") + "\n" + rows.join("\n") +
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
  if (i === null || over() || has(picks(), i)) return;
  const at = flags().indexOf(lv().pics[i]);
  at < 0 ? flags().push(lv().pics[i]) : flags().splice(at, 1);
  save(); draw();
}

// switch to another day without reloading the page
const dealt = {};
async function pickDay(date) {
  const mine = ++token;
  isBonus = false; total = SIZES.length;
  $("lead").textContent = "Find the AI image in each grid. " + total + " levels, " + LIVES + " wrong guesses for the whole run.";
  if (g && g.since) { pause(); save(); }   // stop the clock on the day being left
  setLoading(true);
  const day = getDay(date);
  if (mine !== token) return;
  p = day; levels = dealt[date] || (dealt[date] = deal(day));
  num = Math.round((new Date(date + "T12:00") - new Date(first + "T12:00")) / 864e5) + 1;
  g = data.games[date] || (data.games[date] = { level: 0, picks: [], cleared: 0, done: false });
  // older saves stored positions; turn them into file names
  for (const saved of [g.picks, g.flags || []])
    saved.forEach((list, n) => list && list.forEach((v, k) => { if (typeof v === "number") list[k] = levels[n].old[v]; }));
  $("meta").textContent = "📅 " + (num > 0 ? "No. " + num + " · " : "") + new Date(date + "T12:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });
  $("msg").textContent = "";
  const title = entries[date]?.title || "";
  $("daytitle").textContent = title;
  $("daytitle").hidden = !title;
  build();
  if (g.done) showResult();
}

// bonus round: one 2x2 grid from images/bonus/  (ai.png, real1.png, real2.png, real3.png)
const BONUS = ["ai", "real1", "real2", "real3"].map(n => "images/bonus/" + n + ".png");
const bonusReady = () => exists(BONUS[0]);   // ai.png present means the bonus level is set up

async function playBonus() {
  const mine = ++token;
  if (g && g.since) { pause(); save(); }
  setLoading(true);
  const [ai, ...real] = BONUS;
  const ready = await bonusReady();
  if (mine !== token || !ready) return;
  isBonus = true; total = 1; num = 0;
  p = { date: "bonus", real, levels: [{ ai, tell: "" }] };
  levels = deal(p, [2]);
  g = { level: 0, picks: [], cleared: 0, done: false };   // not saved, so it never affects stats
  $("meta").textContent = "📅 Bonus";
  $("lead").textContent = "Bonus level. Find the AI image. You only get one guess.";
  $("daytitle").hidden = true;
  $("msg").textContent = "";
  build();
}

// calendar of past puzzles
let month;
function calendar() {
  const y = month.getFullYear(), m = month.getMonth();
  $("calmonth").textContent = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const box = $("days"), checking = [];
  box.textContent = "";
  $("checking").hidden = false;
  ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].forEach(d => box.insertAdjacentHTML("beforeend", "<span>" + d + "</span>"));
  for (let i = new Date(y, m, 1).getDay(); i > 0; i--) box.append(document.createElement("span"));
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const date = key(new Date(y, m, d)), saved = data.games[date];
    const state = !saved || !saved.started && !saved.done ? "" : saved.done ? (saved.cleared === total ? "won" : "lost") : "going";
    const b = document.createElement("button");
    b.textContent = d;
    const cached = dayKnown(date);
    b.disabled = cached !== true;   // locked unless the day is known to exist
    if (cached === undefined) checking.push(ready(date).then(ok => { b.disabled = !ok; }));
    b.className = state + (date === p.date ? " current" : "");
    b.setAttribute("aria-label", b.textContent + " " + $("calmonth").textContent + (state ? ", " + { won: "solved", lost: "missed", going: "in progress" }[state] : ""));
    b.onclick = () => { $("cal").close(); if (date !== p.date) pickDay(date); };
    box.append(b);
  }
  $("checking").hidden = !checking.length;
  Promise.all(checking).then(() => { if (month.getMonth() === m && month.getFullYear() === y) $("checking").hidden = true; });
  const at = s => +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1, away = y * 12 + m - at(first);
  $("calprev").disabled = away <= -12;
  $("calnext").disabled = y * 12 + m >= at(today);
}
$("meta").onclick = () => {
  month = new Date((isBonus ? today : p.date) + "T12:00");
  calendar();
  bonusReady().then(ok => { $("bonus").disabled = !ok; });   // needs all four bonus pictures
  $("cal").showModal();
};
$("bonus").onclick = () => { $("cal").close(); playBonus(); };
$("calprev").onclick = () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); calendar(); };
$("calnext").onclick = () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); calendar(); };
$("calclose").onclick = () => $("cal").close();

function showResult() {
  result();
  $("res").showModal();
}

function guess(i) {
  if (i === null || over() || has(picks(), i)) return;
  picks().push(lv().pics[i]);
  if (i === lv().answer) {
    pause();
    g.cleared = g.level + 1;
    g.done = g.cleared === total;
    g.of = total;
    $("msg").textContent = "";
  } else {
    g.done = wrongTotal() >= lives();
    if (g.done) pause();
    $("msg").textContent = g.done ? "" : "That one is a real photo. Try again.";
  }
  if (g.done) g.late = p.date !== latest;
  sel = null; save(); draw();
  if (g.done) showResult();
}

function open(i) {
  const n = lv().pics.length;
  view = (i + n) % n;
  const big = $("big");
  // size the enlarged picture to its own shape, as large as fits on screen
  big.onload = () => { $("stage").style.width = "min(100%, calc(" + big.naturalWidth / big.naturalHeight + " * (100dvh - 270px)))"; };
  setZoom(1);
  big.src = lv().pics[view]; $("big").alt = "Picture " + (view + 1);
  $("count-big").textContent = "Picture " + (view + 1) + " of " + n;
  $("pick").hidden = over();
  $("pick").disabled = has(picks(), view);
  $("bigflag").hidden = over() || has(picks(), view);
  $("bigflag").textContent = has(flags(), view) ? "⚑ Unflag" : "⚑ Flag";
  if (!$("dlg").open) $("dlg").showModal();
}

// magnifying glass: tap or scroll to zoom the enlarged picture, drag to move around, pinch on phones
const stage = $("stage"), fingers = new Map();
let zoom = 1, panX = 0, panY = 0, moved = 0;
function place() {
  const w = stage.clientWidth, h = stage.clientHeight;
  panX = Math.min(0, Math.max(w * (1 - zoom), panX));
  panY = Math.min(0, Math.max(h * (1 - zoom), panY));
  $("big").style.transform = "translate(" + panX + "px," + panY + "px) scale(" + zoom + ")";
  stage.classList.toggle("zoomed", zoom > 1);
  $("level-zoom").textContent = +zoom.toFixed(1) + "×";
  $("loupe").setAttribute("aria-label", zoom >= 6 ? "Reset zoom" : "Zoom in");
}
function setZoom(next, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
  next = Math.min(6, Math.max(1, next));
  panX = x - (x - panX) * next / zoom;   // keep the spot under the pointer still
  panY = y - (y - panY) * next / zoom;
  zoom = next;
  place();
}
const spot = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left - stage.clientLeft, y: e.clientY - r.top - stage.clientTop }; };
const step = () => zoom >= 6 ? 1 : zoom >= 3 ? 6 : zoom >= 2 ? 3.5 : 2;
$("loupe").onclick = () => setZoom(step());
stage.addEventListener("wheel", e => { e.preventDefault(); const p = spot(e); setZoom(zoom * (e.deltaY < 0 ? 1.25 : 0.8), p.x, p.y); }, { passive: false });
stage.addEventListener("pointerdown", e => {
  if (e.target.closest("#loupe")) return;
  if (!fingers.size) moved = 0;
  fingers.set(e.pointerId, spot(e));
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener("pointermove", e => {
  const was = fingers.get(e.pointerId);
  if (!was) return;
  const now = spot(e), other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
  fingers.set(e.pointerId, now);
  moved += Math.hypot(now.x - was.x, now.y - was.y);
  if (other) {   // pinch
    const before = Math.hypot(was.x - other.x, was.y - other.y), after = Math.hypot(now.x - other.x, now.y - other.y);
    moved += 10;
    if (before) setZoom(zoom * after / before, (now.x + other.x) / 2, (now.y + other.y) / 2);
  } else { panX += now.x - was.x; panY += now.y - was.y; place(); }
});
stage.addEventListener("pointerup", e => {
  if (!fingers.delete(e.pointerId) || fingers.size || moved > 8) return;
  const p = spot(e);
  setZoom(step(), p.x, p.y);   // a plain tap or click
});
stage.addEventListener("pointercancel", e => fingers.delete(e.pointerId));

$("guess").onclick = () => guess(sel);
$("go").onclick = () => { g.level++; save(); $("msg").textContent = ""; build(); };
$("start").onclick = () => { g.started = true; resume(); draw(); };
setInterval(() => { if (g && g.since) showTime(); }, 100);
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
  if (key(now) !== today) { location.reload(); return; }   // a new day has started
  const c = $("count");
  if (!c) return;
  const s = Math.floor((mid - now) / 1000), f = n => String(n).padStart(2, "0");
  c.textContent = "Next puzzle in " + f(s / 3600 | 0) + ":" + f(s / 60 % 60 | 0) + ":" + f(s % 60);
}, 1000);

await pickDay(latest);
})();
