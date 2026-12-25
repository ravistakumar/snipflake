// The paper itself: a folded slice, the scissors, and the unfolding. Every flap really turns around its fold line.
import { copies } from "../core/flake.js";
import { SHEET, foldPlan, foldUp } from "../core/folds.js";
import { mix } from "../core/scenes.js";
const rad = Math.PI / 180, dir = (a, r) => [r * Math.sin(a * rad), r * Math.cos(a * rad)], ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
export class Paper {
  constructor() { this.open = 0; this.cut = 0; this.bits = []; this.time = 0; this.tilt = [0, 0]; this.stroke = null; this.angle = 0; this.gap = 0.5; this.spin = 0; }
  load(recipe, made, keep = false) {
    this.recipe = recipe; this.made = made; this.plan = foldPlan(made.n); this.steps = this.plan.length; this.w = 180 / made.n; if (!keep) { this.open = 0; this.cut = 0; this.bits = []; }
    // For every number of folds: where each slice lies, and which slices the next unfolding will move.
    const where = copies(made.n); this.stages = Array.from({ length: this.steps + 1 }, (_, k) => { const at = new Map(foldUp(made.n, k).map((s) => [s.slice, s])); return where.map((c) => ({ ...c, at: at.get(c.slice) })); });
    // What each stage needs to fit on the screen: the ends of the sector, turned so that the slice stands straight.
    this.frames = this.stages.map((_, k) => { const [a, b] = k ? this.plan[k - 1].keep : [-180, 180], turn = k === this.steps ? -this.w / 2 : 0, pts = [[0, 0]]; for (let i = 0; i <= 60; i++) pts.push(dir(a + ((b - a) * i) / 60 + turn, SHEET)); const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; return { turn, x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, wide: box[2] - box[0], high: box[3] - box[1] }; });
    // The way of the scissors: every piece in turn, with a hop between the cuts.
    const way = []; let t = 0; made.pieces.forEach((p, i) => { const slit = made.slits.filter((l) => p.cuts.some((c) => c.some((q) => Math.hypot(q[0] - l[1][0], q[1] - l[1][1]) < 0.12 || Math.hypot(q[0] - l[0][0], q[1] - l[0][1]) < 0.12))); for (const line of [...slit, ...p.cuts]) { let long = 0; const at = line.map((q, j) => (long += j ? Math.hypot(q[0] - line[j - 1][0], q[1] - line[j - 1][1]) : 0)); way.push({ from: t, to: t + long, line, at }); t += long + 1.1; } way.at(-1).drops = i; }); this.way = way; this.long = t; this.dropped = new Set(); if (keep) made.pieces.forEach((_, i) => this.dropped.add(i));
  }
  frame(box) { // where the middle of the sheet is, how big a centimetre is, and how far the slice is turned
    const s = this.steps - this.open, k = Math.min(this.steps, Math.floor(s + 1e-9)), t = s - k, a = this.frames[k], b = this.frames[Math.min(this.steps, k + 1)], W = box[2] - box[0], H = box[3] - box[1], zoom = (f) => Math.min(W / f.wide, H / f.high, (Math.min(W, H * 1.2) / SHEET) * 0.95), e = ease(t), m = (p, q) => p + (q - p) * e, z = Math.exp(m(Math.log(zoom(a)), Math.log(zoom(b))));
    return { z, turn: m(a.turn, b.turn), x: (box[0] + box[2]) / 2 - m(a.x, b.x) * z, y: (box[1] + box[3]) / 2 + m(a.y, b.y) * z };
  }
  spot(px, py, box) { const v = this.frame(box), x = (px - v.x) / v.z, y = (v.y - py) / v.z, a = -v.turn * rad; return [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)]; } // a point on the screen, on the paper
  place(v, [x, y]) { const a = v.turn * rad; return [v.x + (x * Math.cos(a) + y * Math.sin(a)) * v.z, v.y - (-x * Math.sin(a) + y * Math.cos(a)) * v.z]; }
  step(dt, hurry = 1) { this.time += dt; dt *= hurry; for (const b of this.bits) { b.t += dt; b.v += 900 * dt * b.k; b.v *= 1 - dt * 1.4; b.y += b.v * dt; b.x += (b.vx + Math.sin(b.t * b.f + b.p) * 70 * b.k) * dt; b.a += b.s * dt; } this.bits = this.bits.filter((b) => b.t < 4); }
  // Moves the scissors on. Returns the pieces that just came loose.
  snipTo(s) { const loose = []; this.cut = Math.min(this.long, s); for (const w of this.way) if (w.drops !== undefined && w.to <= this.cut + 1e-6 && !this.dropped.has(w.drops)) { this.dropped.add(w.drops); loose.push(w.drops); } return loose; }
  drop(i, box) { const v = this.frame(box), p = this.made.pieces[i], n = i === this.made.pieces.length - 1 ? 2 : Math.min(4, this.made.n / 2 + 1), loops = p.loops.map((l) => l.map((q) => this.place(v, q))), all = loops.flat(), x = all.reduce((a, q) => a + q[0], 0) / all.length, y = all.reduce((a, q) => a + q[1], 0) / all.length; const path = new Path2D(); for (const l of loops) { l.forEach((q, j) => path[j ? "lineTo" : "moveTo"](q[0] - x, q[1] - y)); path.closePath(); } for (let j = 0; j < n; j++) this.fall({ path, x, y, j, k: v.z / 50 }); }
  fall({ path, art, x, y, j = 0, k = 1 }) { this.bits.push({ path, art, x, y, t: 0, v: -120 * k * Math.random(), vx: (Math.random() - 0.5) * 170 * k, k, a: 0, s: (Math.random() - 0.5) * 5, f: 3 + Math.random() * 3, p: Math.random() * 6, j }); }
  // The scissors' place: on the line, or on the way to the next one.
  blade() { const s = this.cut; let w = this.way.find((q) => s <= q.to) ?? this.way.at(-1); if (!w) return null; if (s < w.from) { const i = this.way.indexOf(w), a = this.way[i - 1]?.line.at(-1) ?? w.line[0], b = w.line[0], t = 1 - (w.from - s) / 1.1, far = Math.atan2(w.line[1][1] - b[1], w.line[1][0] - b[0]); return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], a: far, hop: true }; } const d = s - w.from; let j = 1; while (j < w.at.length - 1 && w.at[j] < d) j++; const a = w.line[j - 1], b = w.line[j], t = (d - w.at[j - 1]) / (w.at[j] - w.at[j - 1] || 1); return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }

  draw(x, box, { glow = "#ffffff", dark = "#000000", scissors = false } = {}) {
    if (!this.made) return; const v = this.frame(box), { made } = this, paper = this.recipe.paper, whole = this.open >= this.steps - 1e-6, left = this.steps - this.open, k = Math.ceil(left - 1e-9), turning = k - left, sway = Math.max(0, this.open - this.steps + 1), tx = this.tilt[0] * sway, ty = this.tilt[1] * sway; v.turn += this.spin * sway;
    const ca = Math.cos(v.turn * rad), sa = Math.sin(v.turn * rad), far = SHEET * 4.2, cx = Math.cos(tx), sx = Math.sin(tx), cy = Math.cos(ty), sy = Math.sin(ty);
    const show = (px, py, pz, out) => { const a = px * ca + py * sa, b = -px * sa + py * ca, a2 = a * cx + pz * sx, z = -a * sx + pz * cx, b2 = b * cy - z * sy, z2 = b * sy + z * cy, p = far / (far - z2); out[0] = v.x + a2 * p * v.z; out[1] = v.y - b2 * p * v.z; };
    // One layer for every place: what lies behind a layer has exactly the same holes.
    const stage = this.stages[Math.max(0, k - (turning > 0 || k === 0 ? 1 : 0))], moving = turning > 0 ? this.plan[k - 1] : null, seen = new Set(), list = [];
    const theta = moving ? Math.PI * (1 - ease(turning)) : 0, ct = Math.cos(theta), st = Math.sin(theta), ax = moving ? dir(moving.line, 1) : [0, 1];
    for (const s of [...stage].sort((a, b) => a.at.depth - b.at.depth)) { const at = ((s.at.angle % 360) + 720) % 360, id = Math.round(at * 10); if (seen.has(id)) continue; seen.add(id); const flap = moving && !((((at - moving.keep[0]) % 360) + 360) % 360 < moving.keep[1] - moving.keep[0]), [a, b, c, d] = s.at.move, [e, f, g, h] = s.m; list.push({ flap, odd: Math.round(at / this.w - 0.5) % 2, m: [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h] }); }
    const q = [0, 0], trace = (loops, s, shut = true) => { x.beginPath(); for (const l of loops) { for (let i = 0; i < l.length; i++) { let px = s.m[0] * l[i][0] + s.m[1] * l[i][1], py = s.m[2] * l[i][0] + s.m[3] * l[i][1], pz = 0; if (s.flap) { const along = px * ax[0] + py * ax[1], ox = px - along * ax[0], oy = py - along * ax[1]; pz = -Math.hypot(ox, oy) * st; px = along * ax[0] + ox * ct; py = along * ax[1] + oy * ct; } show(px, py, pz, q); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } if (shut) x.closePath(); } };
    const still = this.cut < this.long && this.open === 0, thick = Math.min(made.n * 2, 2 ** k) - 1, gone = still ? made.pieces.filter((_, i) => !this.dropped.has(i)) : [];
    const layer = (s, color, dx, dy) => { x.save(); x.translate(dx, dy); x.fillStyle = color; trace(made.tile, s); x.fill("evenodd"); for (const p of gone) { trace(p.loops, s); x.fill("evenodd"); x.strokeStyle = color; x.lineWidth = v.z * 0.15; x.stroke(); } x.restore(); }; // the wide line covers the seams, so an uncut sheet looks uncut
    x.lineJoin = x.lineCap = "round"; const flaps = [...list.filter((s) => s.flap), ...list.filter((s) => !s.flap)], u = v.z / 40;
    x.globalAlpha = 0.28; for (const s of flaps) layer(s, dark, 5 * u + 3, 12 * u + 5); x.globalAlpha = 1;
    if (k > 0) for (let i = Math.min(6, thick); i > 0; i--) for (const s of flaps) if (!s.flap) layer(s, mix(paper, dark, i % 2 ? 0.34 : 0.16), i * 0.55 * u, i * 0.9 * u); // the edges of the layers below
    for (const s of flaps) {
      const shade = s.flap ? 0.05 + 0.38 * st : 0; layer(s, mix(mix(paper, glow, s.odd ? 0.02 : 0.13), dark, shade + (s.odd ? 0.075 : 0)), 0, 0);
      if (!still && made.slits.length) { trace(made.slits, s, false); x.strokeStyle = dark; x.globalAlpha = 0.3; x.lineWidth = Math.max(0.8, v.z * 0.03); x.stroke(); x.globalAlpha = 1; }
    }
    const top = flaps.at(-1); if (still) { // the lines to follow, and how far the scissors have come
      const alive = this.way.filter((w) => w.to > this.cut); x.strokeStyle = dark; x.lineWidth = Math.max(1.3, v.z * 0.035); x.setLineDash([v.z * 0.16, v.z * 0.13]); trace(alive.map((w) => w.line), top, false); x.globalAlpha = 0.75; x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
      const now = this.way.filter((w) => w.from < this.cut && !(w.to <= this.cut && this.dropped.has(this.owner(w)))); x.lineWidth = Math.max(2, v.z * 0.07); trace(now.map((w) => { const d = this.cut - w.from, l = w.line.filter((_, i) => w.at[i] <= d), b = d < w.to - w.from ? this.blade()?.p : null; return b ? [...l, b] : l; }).filter((l) => l.length > 1), top, false); x.stroke();
    }
    if (this.stroke?.length > 1 && this.open === 0) { x.strokeStyle = "#ff3d2e"; x.lineWidth = Math.max(2.5, v.z * 0.07); trace([this.stroke], { m: [1, 0, 0, 1] }, false); x.stroke(); }
    for (const b of this.bits) { x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(b.t * b.f * 0.8))); x.globalAlpha = Math.min(1, (4 - b.t) * 2); if (b.art) x.drawImage(b.art, -b.art.width / 2, -b.art.height / 2); else { x.fillStyle = mix(paper, dark, b.j * 0.06); x.fill(b.path, "evenodd"); } x.restore(); }
    if (scissors && this.open === 0) { const b = this.stroke ? { p: this.stroke.at(-1), a: this.heading ?? 1.2 } : still ? this.blade() : null; if (b) { const p = this.place(v, b.p), to = -b.a + v.turn * rad; let d = ((to - this.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this.angle += d * 0.25; drawScissors(x, p[0], p[1], this.angle, Math.min(1.5, v.z / 46), this.gap); } }
    return { v, whole };
  }
  owner(w) { for (let i = this.way.indexOf(w); i < this.way.length; i++) if (this.way[i].drops !== undefined) return this.way[i].drops; return -1; }
  mini(x, cx, cy, r) { const k = r / SHEET; x.save(); x.translate(cx, cy); x.scale(k, -k); x.fillStyle = this.recipe.paper; for (const { m } of copies(this.made.n)) { x.save(); x.transform(m[0], m[2], m[1], m[3], 0, 0); x.beginPath(); for (const l of this.made.tile) { l.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); } x.fill("evenodd"); x.restore(); } x.restore(); }
}
export function drawScissors(x, px, py, turn, k, gap) { // the point is at px, py and the blades look along `turn`
  x.save(); x.translate(px, py); x.rotate(turn); x.scale(k, k); x.lineJoin = "round"; const open = 0.07 + gap * 0.36;
  for (const s of [1, -1]) { x.save(); x.translate(-62, 0); x.rotate(s * open); x.fillStyle = s > 0 ? "#dfe9ee" : "#b5c6cf"; x.strokeStyle = "#16241f"; x.lineWidth = 3; x.beginPath(); x.moveTo(-14, s * -7); x.lineTo(66, s * -1); x.quadraticCurveTo(76, s * 2, 62, s * 5); x.lineTo(-14, s * 7); x.closePath(); x.stroke(); x.fill(); x.lineWidth = 15; x.strokeStyle = "#16241f"; x.beginPath(); x.ellipse(-52, s * 20, 25, 17, s * 0.35, 0, 7); x.stroke(); x.beginPath(); x.moveTo(-8, 0); x.lineTo(-31, s * 9); x.stroke(); x.lineWidth = 9; x.strokeStyle = "#ff4b38"; x.stroke(); x.beginPath(); x.ellipse(-52, s * 20, 25, 17, s * 0.35, 0, 7); x.stroke(); x.restore(); }
  x.fillStyle = "#16241f"; x.beginPath(); x.arc(-62, 0, 4.5, 0, 7); x.fill(); x.restore();
}
