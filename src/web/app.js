import { parseRecipe, plain, RecipeError } from "../core/recipe.js";
import { compile } from "../core/flake.js";
import { judge } from "../core/report.js";
import { sheetSvg } from "../core/sheets.js";
import { SCENES } from "../core/scenes.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { Paper } from "./view.js";
import { Snow } from "./snow.js";
import { backdrop, glowOf, rays } from "./scene.js";
import { chime, flutter, glass, isMuted, mute, rustle, shimmer, snip, tape, waltz, wake } from "./sound.js";
import { copyNow, send, shelfOf, chatTrip } from "./trip.js";
import { EXAMPLES } from "./examples.js";

const $ = (id) => document.getElementById(id), canvas = $("stage"), brush = canvas.getContext("2d"), online = location.protocol.startsWith("http"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, FONT = '"Avenir Next", "Nunito Sans", "Segoe UI", system-ui, sans-serif';
const paper = new Paper();
let current = null, made = null, problems = [], failed = null, link = "", film = null, act = "ready", shine = 0, time = 0, box = [0, 0, 100, 100], tick0 = 0, nextSnip = 0, step = 0, aim = [0, 0], key = null;

function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3200); }
const copy = async (value, done) => toast((await copyNow(value)) ? done : "Your browser didn't allow copying."), mine = shelfOf("snipflake");
function trouble(title, list, { fixable = true } = {}) {
  $("fix").textContent = failed && !/\{\s*["\u201c\u201d]/.test(failed) ? "Copy my request again" : "Copy a fix request for my AI";
  if (/^That isn/.test(title)) list = ["This looks like ordinary chat. If your AI asked you something, answer it there first. Then copy its whole answer and paste it here. If it only chatted, send my request again."];
  problems = list; $("fix").hidden = !fixable; $("trouble").hidden = !list.length; $("trouble").querySelector("h3").textContent = title;
  $("trouble").querySelector("ul").replaceChildren(...list.map((p) => Object.assign(document.createElement("li"), { textContent: p })));
}

// ready: folded, with the line to cut. snipping. folded: cut, and you can add your own snips. opening. open. closing.
const LABEL = { ready: "Snip it", snipping: "Snipping...", folded: "Unfold", opening: "Unfolding...", closing: "Folding...", snow: "Stop the snow" };
function become(next) { act = next; if (act === "open") $("go").innerHTML = "Fold<span> it again</span>"; else $("go").textContent = LABEL[act]; $("go").disabled = ["snipping", "opening", "closing"].includes(act); $("undo").hidden = act !== "folded" || !current?.snips?.length; document.body.dataset.act = act; $("own").hidden = !["open", "ready"].includes(act); $("tell").hidden = act !== "open"; $("go").classList.toggle("quiet", act === "open"); canvas.classList.toggle("cutting", act === "folded"); if (current) $("line").textContent = act === "snow" ? "Tap a snowflake to catch it. Swipe to blow." : act === "folded" && !film ? "Draw across the paper to cut your own bits." : act === "open" && !film && current.snips?.length ? "You cut this one. Press snow to watch it fall." : current.line; $("title").textContent = act === "snow" ? "Let it snow" : current?.name ?? ""; if (act === "open" && !film) { hush(); own(); nudge(); } if (act !== "snow") for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key)); }
$("go").onclick = () => {
  if (film || !made) return; wake();
  if (act === "ready") { become("snipping"); nextSnip = 0; } else if (act === "folded") { step = 0; become("opening"); } else if (act === "open") become("closing"); else if (act === "snow") thaw();
};
$("own").onclick = () => { if (film) return; document.querySelector("[name=mode][value=new]").checked = true; $("wish").placeholder = hints.new; $("wish").focus({ preventScroll: true }); $("wish").scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); };
// LET IT SNOW. Behind an open flake, small copies of it fall. In the snow scene all your flakes fall, and the examples too.
const flurry = new Snow(11, { much: 0.7, big: 0.6 }), storm = new Snow(29); let winter = 0, before = null, gust = null;
function picture(recipe, sheet) { const c = document.createElement("canvas"), p = new Paper(); c.width = c.height = 260; p.load(recipe, sheet); p.mini(c.getContext("2d"), 130, 130, 126); return c; }
function hush() { flurry.clear(); if (made && !calm && made.pieces.length) flurry.add({ picture: picture(current, made) }); }
// After the first unfolding, the snow button hops once, so that people find it.
let nudged = false; function nudge() { if (nudged || calm) return; nudged = true; setTimeout(() => $("shelf").querySelector("[data-key=snow]")?.classList.add("hop"), 1800); }
// A flake you cut yourself is kept once you have opened it.
function own() { if (!current.snips?.length || !judge(current, made).works) return; const r = plain(current), l = mine.list(), old = l[Number(key?.match(/^mine(\d+)$/)?.[1] ?? -1)]; if (old && JSON.stringify(old) === JSON.stringify(r)) return; mine.keep(r); key = "mine0"; chips(); }
function freeze() {
  if (film || act === "snow") return; wake(); before = act === "open" || act === "folded" ? act : null; paper.stroke = null; paper.bits = []; rustle(0); storm.clear(); storm.time = 0; const id = ++winter, seen = new Set(), all = [];
  for (const r of [current, ...mine.list(), ...Object.entries(EXAMPLES).filter(([k]) => k !== "blank").map(([, r]) => r)]) { try { const p = parseRecipe(r), s = JSON.stringify(plain(p)); if (!seen.has(s) && (p.figures.length || p.snips?.length)) { seen.add(s); all.push(p); } } catch { /* an old one that no longer opens */ } }
  become("snow"); for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === "snow")); if (innerWidth <= 820) scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  // One at a time, because working out a flake takes a moment.
  const next = () => { if (id !== winter || act !== "snow" || !all.length) return; const recipe = all.shift(), sheet = compile(recipe); storm.add({ recipe, sheet, picture: picture(recipe, sheet) }); glass(784 + 130 * storm.arts.length, 0, 0.05, 1.2); setTimeout(next, 30); }; setTimeout(next, 30);
}
function thaw() { winter++; waltz(false); storm.clear(); if (before === "open") { paper.open = paper.steps; become("open"); } else become(paper.way.length && paper.cut < paper.long - 1e-6 ? "ready" : "folded"); }
// The one you catch grows and opens in front of you.
function grab(b) { const { recipe } = storm.arts[b.art]; waltz(false); winter++; const own = mine.list().findIndex((r) => { try { return JSON.stringify(plain(parseRecipe(r))) === JSON.stringify(plain(recipe)); } catch { return false; } }), k = own >= 0 ? `mine${own}` : Object.keys(EXAMPLES).find((k) => EXAMPLES[k].name === recipe.name) ?? null; storm.clear(); history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; if (!open(recipe, { from: k })) return; paper.cut = paper.long; paper.open = paper.steps; shine = 0; grown = calm ? 1 : 0.12; become("open"); shimmer(); }
let grown = 1;
const PACE = 9; // cm of cutting in a second
// Moves everything on. Used for the page and for the video.
function advance(dt, room, fast = 1) {
  time += dt; paper.step(dt, film ? 2 : 1.25);
  if (act === "snipping") {
    const speed = Math.max(PACE, paper.long / 4) * fast, before = paper.cut, loose = paper.snipTo(before + speed * dt); nextSnip -= dt; paper.gap = Math.max(0, Math.min(1, nextSnip / 0.16)); if (nextSnip <= 0) { nextSnip = 0.19 / Math.sqrt(fast); snip(); }
    for (const i of loose) { paper.drop(i, room); flutter(); } if (paper.cut >= paper.long - 1e-6) { become("folded"); chime(2, 0.14); }
  } else if (act === "opening") {
    const u = paper.open, speed = (calm ? 6 : 1.15 + u * 0.12) * fast; paper.open = Math.min(paper.steps, u + dt * speed); rustle(Math.sin((u % 1) * Math.PI) * 1.1);
    if (Math.floor(paper.open + 1e-9) > step) { step++; chime(step - 1, 0.13 + step * 0.02); if (step === paper.steps) { shimmer(); rustle(0); become("open"); } }
  } else if (act === "closing") { const u = paper.open; paper.open = Math.max(0, u - dt * 2.6 * fast); rustle(Math.sin((u % 1) * Math.PI)); if (!paper.open) { rustle(0); become("folded"); } }
  else paper.gap = 0.45 + 0.35 * Math.sin(time * 5);
  grown += (1 - grown) * Math.min(1, dt * 5);
  shine += ((act === "open" ? 1 : 0) - shine) * Math.min(1, dt * 2.2);
  const wind = calm ? 0 : 1; if (!film) paper.spin = Math.sin(time * 0.3) * 5 * wind; paper.tilt[0] += ((Math.sin(time * 0.55) * 0.2 * wind + aim[0]) - paper.tilt[0]) * Math.min(1, dt * 3); paper.tilt[1] += ((Math.sin(time * 0.38 + 1) * 0.07 * wind + aim[1]) - paper.tilt[1]) * Math.min(1, dt * 3);
}
function paint(x, W, H, left, room, dpr) {
  x.save(); x.translate(left, 0); backdrop(x, act === "snow" ? "village" : current.scene, W - left, H, calm ? 3 : time, dpr); x.restore();
  if (act === "snow") { x.save(); x.translate(left, 0); storm.draw(x, Math.min(1, storm.time * 0.9), room[1] - 26); x.restore(); return; }
  if (shine > 0.02 && flurry.arts.length) { x.save(); x.translate(left, 0); flurry.draw(x, shine * 0.75, room[1] - 26, [(room[0] + room[2]) / 2 - left, (room[1] + room[3]) / 2, Math.min(room[2] - room[0], room[3] - room[1]) / 2]); x.restore(); } // never behind the holes
  if (grown < 0.995) { const a = (room[0] + room[2]) / 2, b = (room[1] + room[3]) / 2; room = [a + (room[0] - a) * grown, b + (room[1] - b) * grown, a + (room[2] - a) * grown, b + (room[3] - b) * grown]; }
  const glow = glowOf(current.scene), r = Math.min(room[2] - room[0], room[3] - room[1]) / 2; rays(x, (room[0] + room[2]) / 2, (room[1] + room[3]) / 2, r, shine, calm ? 0 : time, glow);
  paper.draw(x, room, { glow, dark: SCENES[current.scene].sky, scissors: ["ready", "snipping"].includes(act) || (act === "folded" && paper.stroke) });
}
function tick(now) {
  const dt = Math.min(0.05, (now - tick0) / 1000 || 0); tick0 = now;
  if (film) film.tick(dt);
  else if (made) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight, w = Math.round(W * dpr), h = Math.round(H * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const wide = innerWidth > 820, left = wide ? 362 : 0, words = $("words"), top = words.offsetTop + words.offsetHeight + 16, foot = $("controls").offsetTop - 54, pad = wide ? 40 : 12; box = [(wide ? 390 : 0) + pad, top, W - pad, foot];
    advance(dt, box); if (act === "snow") { storm.step(dt, W - left, H, { calm }); waltz(!isMuted()); } else if (shine > 0.02) flurry.step(dt, W - left, H, { calm }); brush.setTransform(dpr, 0, 0, dpr, 0, 0); paint(brush, W, H, left, box, dpr);
    if (act === "folded" && current.snips) { const r = Math.min(wide ? 84 : 46, (W - left) / 7, H / 7.5), cx = W - r - (wide ? 46 : 14), cy = wide ? foot - r - 10 : foot - r; paper.mini(brush, cx, cy, r); if (H > 540) { brush.fillStyle = "#fff8e6"; brush.font = `700 ${wide ? 15 : 13}px ${FONT}`; brush.textAlign = "center"; brush.fillText(wide ? "It opens to this" : "Opens to this", cx, cy - r - (wide ? 14 : 9)); } }
  }
  requestAnimationFrame(tick);
}

// Your own scissors: draw across the folded paper.
const spot = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const near = (p) => { const [x, y] = p, r = Math.hypot(x, y), a = Math.atan2(x, y); return r < 11 && a > -0.35 && a < made.wide + 0.35 && r > 0.2; };
const side = () => (innerWidth > 820 ? 362 : 0);
canvas.addEventListener("pointerdown", (e) => { if (act === "snow") gust = { x: e.clientX, y: e.clientY, on: storm.at(spot(e)[0] - side(), spot(e)[1]), far: 0 }; });
canvas.addEventListener("pointermove", (e) => { if (act !== "snow" || (!gust && e.pointerType === "touch")) return; const [a, b] = spot(e); if (gust) gust.far += Math.hypot(e.movementX, e.movementY); storm.blow(a - side(), b, e.movementX, e.movementY); });
canvas.addEventListener("pointerup", () => { const g = gust; gust = null; if (act === "snow" && g?.on && g.far < 9 && storm.bits.includes(g.on)) grab(g.on); }); canvas.addEventListener("pointercancel", () => { gust = null; });
canvas.addEventListener("pointerdown", (e) => { if (film || act !== "folded") return; const p = paper.spot(...spot(e), box); if (!near(p)) return; wake(); canvas.setPointerCapture(e.pointerId); paper.stroke = [p]; paper.finger = e.pointerId; });
canvas.addEventListener("pointermove", (e) => {
  const at = spot(e); if (e.pointerType !== "touch" && !film) { const c = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]; aim = [Math.max(-0.35, Math.min(0.35, ((at[0] - c[0]) / 900))), Math.max(-0.25, Math.min(0.25, ((at[1] - c[1]) / 900)))]; }
  if (!paper.stroke || paper.finger !== e.pointerId) return; const p = paper.spot(...at, box), l = paper.stroke, a = l.at(-1), d = Math.hypot(p[0] - a[0], p[1] - a[1]); if (d < 0.12 || l.length > 150) return; paper.heading = Math.atan2(p[1] - a[1], p[0] - a[0]); l.push(p.map((v) => Math.round(Math.max(-11, Math.min(11, v)) * 100) / 100)); paper.run = (paper.run ?? 0) + d; paper.gap = Math.abs(Math.sin(paper.run * 2)); if (paper.run > 0.8) { paper.run = 0; snip(0.8); }
});
canvas.addEventListener("pointerleave", () => { aim = [0, 0]; });
const room = (m) => Math.abs(m.tile.reduce((a, l) => a + l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), 0)); // how much paper is left
function endStroke(e, use) {
  if (!paper.stroke || paper.finger !== e.pointerId) return; const l = paper.stroke; paper.stroke = null; if (!use || film || act !== "folded" || l.length < 3) return;
  if ((current.snips?.length ?? 0) >= 40) { toast("40 snips is enough for any snowflake."); return; }
  l[0] = l[0].map((v) => Math.round(v * 100) / 100); const was = room(made); recut([...(current.snips ?? []), l], true); snip(); if (room(made) < was * 0.7) toast("Oops, a big piece came off. Undo brings it back.");
}
canvas.addEventListener("pointerup", (e) => endStroke(e, true)); canvas.addEventListener("pointercancel", (e) => endStroke(e, false));
function recut(snips, falls) {
  const old = made, next = { ...current }; if (snips.length) next.snips = snips; else delete next.snips; const fresh = compile(next);
  if (falls) { // whatever the old paper has and the new paper hasn't is what falls
    const v = paper.frame(box), size = Math.ceil(v.z * 10.4), c = document.createElement("canvas"), g = c.getContext("2d"); c.width = Math.ceil(size * 0.95); c.height = size; const ox = size * 0.1, oy = size * 0.95, shape = (m) => { const a = v.turn * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); g.beginPath(); for (const l of m.tile) { l.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](ox + (x * ca + y * sa) * v.z + size * 0.35, oy - (-x * sa + y * ca) * v.z)); g.closePath(); } g.fill("evenodd"); };
    g.fillStyle = current.paper; shape(old); g.globalCompositeOperation = "destination-out"; g.lineWidth = 2; shape(fresh); g.stroke(); paper.fall({ art: c, x: v.x - ox - size * 0.35 + c.width / 2, y: v.y - oy + c.height / 2, k: v.z / 50 }); paper.bits.at(-1).s *= 0.2; flutter(); glass(1046 + Math.random() * 500, 0.1, 0.1);
  }
  current = next; made = fresh; paper.load(current, made, true); paper.cut = paper.long; tell(); become(act); makeLink();
}
$("undo").onclick = () => { if (current?.snips) recut(current.snips.slice(0, -1), false); };
addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key === "z" && act === "folded" && current?.snips && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); $("undo").onclick(); } });

function tell() {
  const r = judge(current, made); if (!r.works) trouble("Not quite. Your AI can fix this. Copy the request and paste it into the same chat.", r.problems); else if (!failed) trouble("", []); const n = current.folds;
  $("facts").textContent = !r.works ? "" : !made.pieces.length ? "Nothing is cut yet. Draw your first snip on the paper." : `${r.layers} layers, ${r.cutting} cm of cutting, perhaps ${r.minutes} minutes. ${{ easy: "Easy.", medium: "Needs some patience.", tricky: "Tricky, for steady hands." }[r.level]}${r.layers > 12 ? " Thick to cut, so use very thin paper." : ""}${r.onePiece ? " Opens in one piece." : " It has a thin spot, so open it gently."}${r.knives ? ` ${r.knives === 1 ? "One small hole needs" : `${r.knives} small holes need`} a craft knife, or skip ${r.knives === 1 ? "it" : "them"}.` : ""}`;
  $("print").disabled = $("film").disabled = !r.works; canvas.setAttribute("aria-label", `${current.name}: a paper snowflake with ${n} main folds${current.figures.length ? `, showing ${current.figures.map((f) => f.name).join(", ")}` : ""}`); return r;
}
function open(input, { from = null, shared = false } = {}) {
  let recipe;
  try { recipe = parseRecipe(input); } catch (e) {
    if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input;
    trouble(typeof input === "string" && !/\{\s*["\u201c\u201d]/.test(input) ? "That isn't a snowflake yet" : "Your AI slipped up. Copy the request and paste it into the same chat.", e instanceof RecipeError ? e.problems : ["snipflake couldn't read this. Ask your AI for a simpler snowflake."], { fixable: !shared }); return false;
  }
  failed = null; key = from; current = recipe; made = compile(recipe); paper.stroke = null; paper.load(recipe, made); shine = 0; paper.angle = -0.6; rustle(0); $("title").textContent = recipe.name; document.title = `${recipe.name}, a snipflake`; document.body.style.setProperty("--back", SCENES[recipe.scene].sky);
  for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key)); if (!paper.way.length) { paper.cut = paper.long; become("folded"); } else become("ready"); tell(); makeLink(); return true;
}

const mode = () => document.querySelector("[name=mode]:checked").value, hints = { new: "Grandpa's tractor and his very fat hen", change: "Add a duck, and make it for Emma's 7th birthday" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[mode()]; })); $("wish").placeholder = hints.new;
const travel = chatTrip({ shelf: mine, say: toast, request: () => mode() === "change" && current ? changePrompt($("wish").value, plain(current)) : chatPrompt($("wish").value), answer: (t) => { $("answer").value = t; readAnswer(); if (problems.length) $("trouble").scrollIntoView({ block: "center" }); } });
$("fix").onclick = () => travel.leave(failed && !/\{\s*["\u201c\u201d]/.test(failed) ? chatPrompt($("wish").value) : fixPrompt(problems, failed ?? plain(current)));
let typing;
function readAnswer() {
  if (film) return; if (!$("answer").value.trim()) { failed = null; trouble("", []); return; }
  if (travel.own($("answer").value)) return;
  if (open($("answer").value)) { history.replaceState(null, "", location.pathname + location.search); if (innerWidth <= 820) scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); travel.home(!problems.length); if (!problems.length) { mine.keep(plain(current)); key = "mine0"; chips(); if (act === "ready") setTimeout(() => { if (act === "ready" && !film) $("go").onclick(); }, calm ? 0 : 900); } }
}
$("answer").addEventListener("paste", () => setTimeout(readAnswer));
$("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = SVG("M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"), OFF = SVG("m17 9 5 6m0-6-5 6");
$("sound").innerHTML = ON;
$("sound").onclick = () => { const m = !isMuted(); mute(m); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); };
$("print").onclick = () => { if (act === "snow") thaw(); if (film || !made) return; $("paper").innerHTML = `<div class="sheet">${sheetSvg(made, current)}</div>`; print(); };

// Films it in a square, with sound, right here in the browser.
const kind = typeof MediaRecorder === "undefined" ? null : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
if (!kind || !canvas.captureStream) $("film").hidden = true;
const slug = (n) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "snowflake";
function save(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
function caption(x, text, y, size, color, weight = 800) { x.textAlign = "center"; x.textBaseline = "alphabetic"; let s = size; do x.font = `${weight} ${s}px ${FONT}`; while (x.measureText(text).width > 1000 && --s > 20); x.fillStyle = color; x.fillText(text, 540, y); }
$("film").onclick = () => {
  if (film) { film.cancel(); return; } if (!made || $("film").disabled) return; if (act === "snow") thaw(); wake(); aim = [0, 0];
  const c = document.createElement("canvas"); c.width = c.height = 1080; const x = c.getContext("2d"), sound = tape(), chunks = [], blank = !paper.way.length, facts = judge(current, made), LONG = 13;
  const rec = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: kind, videoBitsPerSecond: 9e6 }); let dropped = false, t = 0, rest = 0, begun = false;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => { film = null; waltz(false); rustle(0); sound.stop(); $("film").textContent = "Save a video"; document.body.classList.remove("filming"); paper.load(current, made, true); paper.cut = paper.long; paper.open = 0; paper.bits = []; become("folded"); if (dropped) return; save(URL.createObjectURL(new Blob(chunks, { type: kind.split(";")[0] })), `${slug(current.name)}.${kind.includes("mp4") ? "mp4" : "webm"}`); toast("Your video is saved."); };
  film = {
    cancel() { dropped = true; rec.stop(); toast("Filming stopped."); },
    tick(dt) {
      if (!begun) { begun = true; paper.load(current, made); shine = 0; paper.cut = blank ? paper.long : 0; become(blank ? "folded" : "snipping"); rec.start(500); }
      t += dt; waltz(true); paper.spin = t < 6.1 ? Math.max(0, t - 2.6) * 7 : Math.max(0, t - 9) * 7; const lift = Math.max(0, Math.min(1, (t - 8.6) * 2.5)), space = [70, 215 - 15 * lift, 1010, 985 - 85 * lift];
      // Cut fast, open, admire, fold it up, and open it once more for the end.
      rest = act === "folded" ? rest + dt : 0; if (act === "folded" && (t < 6 ? rest > 0.5 : t > 8.1)) { step = 0; become("opening"); } if (act === "open" && t > 6.2 && t < 7) become("closing");
      advance(dt, space, act === "snipping" ? paper.long / 1.35 / Math.max(PACE, paper.long / 4) : act === "opening" ? 1.9 : act === "closing" ? 1.4 : 1);
      paint(x, 1080, 1080, 0, space, 1); caption(x, current.name, 102, 68, "#fff8e6"); caption(x, t < 3.4 || !facts.cuts ? "One sheet of paper. Fold it, snip it, open it." : `One piece of paper. ${facts.cutting} cm of cutting.`, 162, 36, "#fff8e6", 600);
      if (lift) { x.fillStyle = "#ffcb2e"; x.fillRect(0, 1080 - 130 * lift, 1080, 130); caption(x, "Ask any AI for yours, then print it: snipflake", 1080 - 130 * lift + 80, 42, "#16241f"); }
      $("film").textContent = `Stop filming (${Math.ceil(Math.max(0, LONG - t))} s)`; if (t > LONG && rec.state === "recording") rec.stop();
      const W = canvas.clientWidth, H = canvas.clientHeight, wide = innerWidth > 820, left = wide ? 390 : 0, s = Math.min(W - left - 20, H - 40); brush.setTransform(1, 0, 0, 1, 0, 0); canvas.width = Math.round(W); canvas.height = Math.round(H); brush.fillStyle = SCENES[current.scene].sky; brush.fillRect(0, 0, W, H); brush.drawImage(c, left + (W - left - s) / 2, (H - s) / 2, s, s);
    },
  };
  document.body.classList.add("filming"); if (innerWidth <= 820) scrollTo({ top: 0 }); toast("Filming. Keep this page open.");
};

// A link holds the whole recipe after the #, which browsers never send to a server.
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function pack(data) { const z = await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))); let s = ""; for (const b of z) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function unpack(s) {
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = "";
  for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 120000) { reader.cancel(); throw new Error("too long"); } }
  return out + decoder.decode();
}
// The link is made as soon as a snowflake opens, because Safari only allows copying right at the click.
function makeLink() { const r = current; link = ""; if (online) pack(plain(r)).then((z) => { if (r === current) link = `${location.origin}${location.pathname}#flake=${z}`; }, () => {}); }
$("share").onclick = () => { if (current) send({ title: `${current.name}, a paper snowflake`, url: link, text: JSON.stringify(plain(current)), say: toast, copied: link ? "Link copied. It opens folded, so don't spoil it." : "Copied. Your friend can paste it into step 2." }); };
$("tell").onclick = () => $("share").onclick();
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new snowflake."], { fixable: false });
async function fromLink() {
  if (!location.hash.startsWith("#flake=")) return false; const m = location.hash.match(/^#flake=([\w-]+)$/) ?? [];
  try { if (!m[1] || m[1].length > 40000) throw new Error("too long"); return open(JSON.parse(await unpack(m[1])), { shared: true }); } catch { brokenLink(); return false; }
}
addEventListener("hashchange", () => { if (!film) fromLink(); });

const FACES = { dogs: "🐶", cats: "🐈", spooky: "🎃", cake: "🧁", goal: "⚽", gran: "👵", blank: "✂️" };
function chip(k, r, face, small) {
  const b = document.createElement("button"); b.dataset.key = k; b.setAttribute("aria-label", r.name); b.title = r.name; b.textContent = face; if (small) b.append(Object.assign(document.createElement("small"), { textContent: small }));
  b.setAttribute("aria-current", String(k === key)); b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(r, { from: k }); if (innerWidth <= 820) scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); }; return b;
}
// Cut one yourself comes first, then your own snowflakes, then the examples.
function chips() {
  const own = mine.list().filter((r) => { try { parseRecipe(r); return true; } catch { return false; } }), { blank, ...rest } = EXAMPLES; $("forget").hidden = !own.length && !mine.wish;
  const snow = chip("snow", blank, "🌨️", "snow"); snow.title = "Let it snow"; snow.setAttribute("aria-label", "Let it snow"); snow.onclick = () => (act === "snow" ? thaw() : freeze());
  $("shelf").replaceChildren(chip("blank", blank, FACES.blank, "cut"), snow, ...own.map((r, i) => chip(`mine${i}`, r, "❄️", r.name === EXAMPLES.blank.name ? "mine" : r.name)), ...Object.entries(rest).map(([k, r]) => chip(k, r, FACES[k])));
}
$("forget").onclick = () => { mine.clear(); $("wish").value = ""; travel.home(); chips(); travel.clean(!!current?.snips?.length); toast("Forgotten. Nothing of yours is kept here now."); };
chips();
const given = $("flake-recipe"); // set when an AI agent saved this page with a snowflake inside
if (!(await fromLink())) { const [k, r] = Object.entries(EXAMPLES)[0]; if (!(given && open(given.textContent, { shared: true }))) open(r, { from: k }); if (location.hash.startsWith("#flake=")) brokenLink(); }
requestAnimationFrame(tick);
window.snipflake = { paper, storm, get act() { return act; }, get current() { return current; }, get made() { return made; }, get box() { return box; } };
