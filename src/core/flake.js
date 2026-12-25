// Turns a recipe into one slice of the snowflake: what stays paper, what is cut, and where the scissors go.
// The slice lies between straight up (the main fold) and one fold further right (the side fold), with the middle of the sheet at 0, 0.
import { away, box, capsule, outlines } from "./shapes.js";
import { contours, reach, regions, thin } from "./grid.js";
import { LEAST, SHEET } from "./folds.js";
const STEP = 0.05, PAD = 1.2, STRUT = 0.42, HALF = LEAST.paper / 2;

// A grid that covers one slice and a bit of its neighbours, which are always its mirror image. Its size depends only on the sheet.
function slice(n) {
  const wide = Math.PI / n, nx = Math.ceil((SHEET * Math.sin(wide) + PAD * 2) / STEP) + 1, ny = Math.ceil((SHEET + PAD * 2) / STEP) + 1, home = Math.round(PAD / STEP), c = Math.cos(wide), s = Math.sin(wide);
  const X = (i) => (i - home) * STEP, Y = (j) => (j - home) * STEP, cell = (x, y) => Math.max(0, Math.min(ny - 1, Math.round(y / STEP) + home)) * nx + Math.max(0, Math.min(nx - 1, Math.round(x / STEP) + home));
  const tuck = (x, y) => { const r = Math.hypot(x, y); let a = Math.abs(Math.atan2(x, y)) % (2 * wide); if (a > wide) a = 2 * wide - a; return [r * Math.sin(a), r * Math.cos(a)]; };
  const fx = new Float64Array(nx * ny), fy = new Float64Array(nx * ny), edge = new Float64Array(nx * ny); // where each cell lands in the slice, and how far it is outside of it
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = X(i), y = Y(j); [fx[k], fy[k]] = tuck(x, y); edge[k] = Math.max(-x, x * c - y * s); }
  const look = (f, x, y) => { const u = Math.max(0, Math.min(nx - 1.001, x / STEP + home)), v = Math.max(0, Math.min(ny - 1.001, y / STEP + home)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * nx + i; return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + nx] * (1 - a) + f[k + nx + 1] * a) * b; };
  return { n, wide, nx, ny, home, c, s, X, Y, cell, tuck, fx, fy, edge, look, place: (i, j) => [(i - home) * STEP, (j - home) * STEP], inside: (k) => edge[k] <= STEP * 0.6, main: (x) => x, side: (x, y) => y * s - x * c };
}

// Adds paper (or takes it away) in the form of outlines.
function put(g, f, polys, hole, half = false) { // half: only inside the slice, when a mirror() follows
  for (const poly of polys) {
    const [a, b, c, d] = box([poly]), pad = 0.25;
    for (let k = 0; k < f.length; k++) { if (half && !g.inside(k)) continue; const x = g.fx[k], y = g.fy[k]; if (x < a - pad || x > c + pad || y < b - pad || y > d + pad) continue; const v = away(poly, x, y); if (hole) { if (-v > f[k]) f[k] = -v; } else if (v < f[k]) f[k] = v; }
  }
}
const mirror = (g, f) => { const old = f.slice(); for (let k = 0; k < f.length; k++) if (g.edge[k] > 0) f[k] = g.look(old, g.fx[k], g.fy[k]); }; // the neighbours always match
function patch(g, f, cells, value) { // changes some cells, and smooths the edge that this leaves
  if (!cells.length) return; for (const k of cells) f[k] = value; const near = new Set(); for (const k of cells) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = k + b * g.nx + a; if (q > g.nx && q < f.length - g.nx) near.add(q); }
  mirror(g, f); for (let i = 0; i < 2; i++) { const old = f.slice(); for (const k of near) { let t = 0; for (const o of [0, 1, -1, g.nx, -g.nx]) t += Math.max(-0.1, Math.min(0.1, old[k + o])); f[k] = t / 5; } } mirror(g, f);
}

// The outside edge of the body: how far out it goes at every angle, as a share of its size. t runs from 0 at the main fold to 1 at the side fold.
const wave = (t, k) => Math.cos(Math.PI * k * t), saw = (t, k) => { const u = (t * k) % 2; return 1 - 2 * (u > 1 ? 2 - u : u); };
export const EDGES = { round: () => 1, waves: (t) => 1 + 0.05 * wave(t, 4), petals: (t) => 0.82 + 0.18 * Math.sqrt(Math.abs(Math.cos((Math.PI / 2) * t))), points: (t) => 1.06 - 0.22 * t, star: (t) => 1.1 - 0.5 * t, zigzag: (t) => 1 + 0.06 * saw(t, 4) };
function bodyOutline(body, wide) { const N = 720, out = []; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; let t = a % (2 * wide); if (t > wide) t = 2 * wide - t; const r = Math.min(SHEET + 1, body.size * EDGES[body.edge](t / wide)); out.push([r * Math.sin(a), r * Math.cos(a)]); } return out; }

// Scales a figure, stands it on its fold and makes sure that it fits into the slice.
function stand(fig, g) {
  const solid = fig.parts.filter((p) => !p.flip), raw = solid.length ? solid.flatMap((p) => outlines(p)) : [], [a0, b0, a1, b1] = box(raw), midX = fig.on === "between" ? (a0 + a1) / 2 : 0, midY = (b0 + b1) / 2, t = (-fig.turn * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), spin = ([x, y]) => { x -= midX; y -= midY; return [x * c - y * s, x * s + y * c]; };
  const turned = raw.map((l) => l.map(spin)), [l, low, r, high] = box(turned), tall = high - low, wide = r - l, asked = fig.to - fig.from, k0 = asked / tall, w = `"${fig.name}"`, bad = (problem) => ({ ...fig, problem });
  if (!raw.length || !(tall > 0) || !(wide > 0) || !Number.isFinite(k0)) return bad(`${w} has no solid shape. Give it at least one part without "flip".`);
  // Both sides count: something very low and wide would grow far beyond the sheet.
  if (wide * k0 > SHEET * 2 || tall * k0 > SHEET * 2) return bad(`${w} would be ${Math.round(Math.min(9999, wide * k0))} cm wide, because it is much wider than it is tall. Make it less wide, or give it a smaller distance between "from" and "to".`);
  const lean = fig.on === "main" ? 0 : fig.on === "side" ? g.wide : g.wide * (0.5 + fig.lean * 0.5), sl = Math.sin(lean), cl = Math.cos(lean), face = fig.facing === "in" ? -1 : 1, half = fig.on !== "between";
  // Points spread over the figure, to see how much of it sticks out of the slice.
  const boxes = turned.map((q) => box([q])), hit = (x, y) => turned.some((q, i) => { const b = boxes[i]; return x >= b[0] && y >= b[1] && x <= b[2] && y <= b[3] && away(q, x, y) < 0; });
  const dots = []; let odd = 0, all = 0; for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) { const x = half ? ((i + 0.5) / 40) * Math.max(r, -l) : l + ((i + 0.5) / 40) * wide, y = low + ((j + 0.5) / 40) * tall, on = hit(x, y); if (on) dots.push([x, y]); if (half) { const other = hit(-x, y); if (on || other) all++; if (on !== other) odd++; } }
  if (half && odd > all * 0.3) return bad(`${w} is not the same on its left and right, but it sits on a fold, where only its right half is used and mirrored. Draw it from the front, or set "on" to "between" to get it in mirrored pairs.`);
  // On the side fold the slice is on the other side of the figure, so the figure is turned over.
  const inset = !half && fig.as === "hole" ? 0.2 : -0.02, flip = fig.on === "side" ? -1 : 1, spot = (k, base) => ([x, y]) => { const u = x * k * flip * face, v = base + (face > 0 ? y - low : high - y) * k; return [u * cl + v * sl, v * cl - u * sl]; }, out = (k, base) => { const put2 = spot(k, base); let n = 0; for (const d of dots) { let [x, y] = put2(face < 0 && half ? [-d[0], d[1]] : d); if (x < inset || y * g.s - x * g.c < inset) n++; } return n / (dots.length || 1); };
  let k = k0, base = fig.from; const slack = fig.as === "paper" ? 0.05 : 0.03;
  while (out(k, base) > slack && k > k0 * 0.55) { k *= 0.96; base = fig.as === "paper" ? fig.from : fig.from + (asked - tall * k) / 2; }
  if (out(k, base) > slack) { const at = (fig.from + fig.to) / 2, room = half ? 2 * at * Math.tan(g.wide) : 2 * at * Math.tan(g.wide / 2) - 0.4; return bad(`${w} is too wide for its slice of the snowflake. It would be ${(wide * k0).toFixed(1)} cm wide, but ${at.toFixed(1)} cm from the middle there is only room for ${Math.max(0, room).toFixed(1)} cm. Make it narrower, move it further out, or bring "from" and "to" closer together.`); }
  const put2 = spot(k, base), mm = (v) => v / k; // the thinnest details grow until scissors can cut them
  const polys = fig.parts.map((p) => { const least = (fig.as === "paper") !== p.flip ? 0.32 : 0.26, small = Math.min(...p.size) * k, grow = p.flip && !["line", "polygon", "blob"].includes(p.shape) && small < 0.36 ? 0.36 / small : 1, q = grow > 1 ? { ...p, size: p.size.map((v) => Math.max(v, mm(0.36))) } : p; return { flip: p.flip, polys: outlines(q, mm(least)).map((o) => o.map((d) => { const e = spin(d); return put2(face < 0 && half ? [-e[0], e[1]] : e); })) }; });
  return { ...fig, polys, scale: k / k0, reach: base + tall * k };
}

const LACE = { // half of each shape sits on a fold; [across, along] from -1 to 1
  diamonds: [[0, 1], [1, 0], [0, -1], [-1, 0]],
  drops: Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return [-Math.sin(t) * Math.sin(t / 2) * 1.299, -Math.cos(t)]; }),
  hearts: Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return [Math.sin(t) ** 3 * 1.25, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 14.5]; }),
  stars: Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.45 : 1, t = (i / 10) * Math.PI * 2; return [r * Math.sin(t) * 1.3, r * Math.cos(t)]; }),
  leaves: Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return [Math.sin(t) * (0.75 + 0.25 * Math.cos(t)) * 0.8, Math.cos(t)]; }),
};
export const LACES = [...Object.keys(LACE), "none"];

// Is the paper in one piece? Only the paper that a small disc can roll through counts as holding on.
function grip(g, f, wall, half = HALF) {
  const d = reach((k) => f[k] >= 0 || wall?.[k], g.nx, g.ny), solid = (k) => g.inside(k) && d[k] * STEP >= half, { mark, sizes } = regions(solid, g.nx, g.ny); let big = 0; sizes.forEach((v, i) => { if (v > (sizes[big] || 0)) big = i; });
  let main = false, side = false; for (let k = 0; k < mark.length; k++) if (mark[k] === big && big) { if (Math.abs(g.fx[k]) < STEP * 0.6) main = true; if (Math.abs(g.side(g.fx[k], g.fy[k])) < STEP * 0.75) side = true; }
  return { d, mark, sizes, big, main, side };
}
const wallOf = (g, slits, w = new Uint8Array(g.nx * g.ny)) => { for (const l of slits) for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / (STEP * 0.4)) + 1; for (let q = 0; q <= n; q++) { const x = ax + ((bx - ax) * q) / n, y = ay + ((by - ay) * q) / n; w[g.cell(x, y)] = 1; w[g.cell(-x, y)] = 1; const e = 2 * (x * g.c - y * g.s); w[g.cell(x - e * g.c, y + e * g.s)] = 1; } } return w; };

// Everything up to the person's own snips is remembered, so that a new snip shows at once.
let last = null;
export function compile(recipe) {
  const { snips, name, line, scene, paper, ...shape } = recipe, key = JSON.stringify(shape); if (last?.key !== key) last = { key, base: mend(shape) };
  const b = last.base, f = b.f.slice(), cut = snip(b.g, f, snips ?? [], b.slits), notes = cut.lost ? [...b.notes, cut.lost] : b.notes;
  return finish(recipe, b.g, f, { ...b, slits: b.slits.concat(cut.slits), notes });
}
const slices = new Map(), sliceOf = (n) => { if (!slices.has(n)) slices.set(n, slice(n)); return slices.get(n); };
function mend(recipe) {
  const g = sliceOf(recipe.folds), { nx, ny } = g, f = new Float64Array(nx * ny), notes = [], problems = [], cm2 = STEP * STEP;
  put(g, f.fill(1), [bodyOutline(recipe.body, g.wide)], false);
  const figures = recipe.figures.map((q) => stand(q, g)); for (const q of figures) if (q.problem) problems.push(q.problem);
  for (const q of figures) if (q.polys) { for (const p of q.polys) put(g, f, p.polys, (q.as === "hole") !== p.flip); if (q.scale < 0.93) notes.push(`"${q.name}" is ${Math.round((1 - q.scale) * 100)}% smaller than asked, so that it fits its slice.`); }
  const rim = () => { for (let k = 0; k < f.length; k++) f[k] = Math.max(f[k], Math.hypot(g.fx[k], g.fy[k]) - SHEET); }; rim(); mirror(g, f);
  const list = (test) => { const l = []; for (let k = 0; k < f.length; k++) if (test(k)) l.push(k); return l; }, blobs = (test, least) => { const { mark, sizes } = regions(test, nx, ny); return list((k) => mark[k] && sizes[mark[k]] * cm2 >= least); };
  // 1. Mend it until everything holds on and nothing is too fine to cut.
  let struts = 0;
  for (let round = 0; round < 4; round++) {
    const toPaper = reach((k) => f[k] < 0, nx, ny), wideGap = reach((k) => toPaper[k] * STEP >= LEAST.gap / 2, nx, ny); patch(g, f, blobs((k) => f[k] >= 0 && wideGap[k] * STEP > LEAST.gap / 2 + STEP, 0.05), -0.05);
    const whole = regions((k) => g.inside(k) && f[k] < 0, nx, ny); let h = grip(g, f); const holds = new Float64Array(whole.sizes.length); h.mark.forEach((m, k) => { if (m) holds[whole.mark[k]] += cm2; }); // crumbs that are too small to hold go away
    const crumbs = list((k) => whole.mark[k] && holds[whole.mark[k]] <= 0.02); patch(g, f, crumbs, 0.05); const before = struts;
    for (let tries = 0; tries < 24; tries++) {
      h = grip(g, f); if (!h.big) break; const loose = h.sizes.map((v, i) => [v, i]).filter(([v, i]) => i && i !== h.big && v * cm2 > 0.015).sort((a, b) => b[0] - a[0])[0]; let link = null;
      if (loose) link = nearest(g, h.mark, (m) => m === loose[1], (m) => m === h.big); else if (!h.main || !h.side) link = toFold(g, h, h.main);
      if (!link) break; put(g, f, [capsule(...link[0], ...link[1], STRUT + 0.04 * Math.sqrt((loose?.[0] ?? 0) * cm2))], false); rim(); mirror(g, f); struts++;
    }
    const strong = reach((k) => h.d[k] * STEP >= 0.12, nx, ny), hairs = blobs((k) => f[k] < 0 && strong[k] * STEP > 0.12 + STEP, 0.05); patch(g, f, hairs, 0.05);
    if (struts === before && !crumbs.length && !hairs.length) break;
  }
  if (struts) notes.push(struts === 1 ? "One little bridge was added, so that nothing falls off." : `${struts} little bridges were added, so that nothing falls off.`);
  // 2. Can you still recognise every figure? Its outline has to be a cut line.
  for (const q of figures) if (q.polys) {
    const own = new Float64Array(nx * ny).fill(1); let seen = 0, all = 0; for (const p of q.polys) if (!p.flip) put(g, own, p.polys, false);
    for (const loop of contours(own, nx, ny, g.place)) for (const [x, y] of loop) if (x > 0.03 && g.side(x, y) > 0.03 && Math.hypot(x, y) < SHEET - 0.05) { all++; if (Math.abs(g.look(f, x, y)) < 0.11) seen++; }
    q.seen = all ? seen / all : 0; if (q.seen < 0.5) problems.push(q.as === "paper" ? `"${q.name}" can't be seen, because it is paper lying on paper. Let it stand on the edge of the body ("from" about ${recipe.body.size}), or make it a hole.` : `"${q.name}" can't be seen, because it is a hole where there is hardly any paper. Move it closer to the middle, or make the body bigger.`);
  }
  // 3. Lace: small cuts along both folds, wherever there is room.
  const lace = LACE[recipe.lace];
  const busy = new Float64Array(nx * ny).fill(1); for (const q of figures) if (q.polys && q.as === "paper") for (const p of q.polys) if (!p.flip) put(g, busy, p.polys, false);
  if (lace && !problems.length) for (let i = 0; i < 26; i++) {
    const d = reach((k) => f[k] >= 0, nx, ny); let best = null;
    for (const side of [false, true]) for (let r = 0.75; r < SHEET - 0.5; r += 0.1) { const lean = side ? g.wide : 0, sl = Math.sin(lean), cl = Math.cos(lean); for (let size = 1.05; size > Math.max(0.3, best?.size ?? 0); size -= 0.07) { const across = size * (recipe.lace === "hearts" || recipe.lace === "stars" ? 0.8 : 0.52), poly = lace.map(([x, y]) => { const u = x * across, v = r + y * size; return [u * cl + v * sl, v * cl - u * sl]; }); if (poly.every(([x, y]) => { const [a, b] = g.tuck(x, y), here = side ? g.main(a) : g.side(a, b); return Math.hypot(a, b) > 0.45 && here > 0.25 && busy[g.cell(a, b)] > 0.15 && d[g.cell(a, b)] * STEP > 0.42; })) { best = { size, poly }; break; } } }
    if (!best) break; put(g, f, [best.poly], true); mirror(g, f);
  }
  const bits = regions((k) => g.inside(k) && f[k] < 0, nx, ny), most = Math.max(...bits.sizes); patch(g, f, list((k) => bits.mark[k] && bits.sizes[bits.mark[k]] < most && bits.sizes[bits.mark[k]] * cm2 < 0.12), 0.05);
  // 4. Holes that scissors can't reach get a slit from a fold, or are left for a craft knife.
  let slits = [], knives = []; const air = (k) => g.inside(k) && f[k] >= 0 && Math.hypot(g.fx[k], g.fy[k]) < SHEET - STEP, open = (k) => Math.abs(g.fx[k]) < STEP * 0.6 || g.side(g.fx[k], g.fy[k]) < STEP * 0.75 || Math.hypot(g.fx[k], g.fy[k]) > SHEET - STEP * 3;
  const holes = regions(air, nx, ny), free = new Set(); holes.mark.forEach((m, k) => { if (m && open(k)) free.add(m); });
  const shut = holes.sizes.map((v, i) => [i, v * cm2]).filter(([i]) => i && !free.has(i)).sort((a, b) => b[1] - a[1]); patch(g, f, list((k) => holes.mark[k] && holes.sizes[holes.mark[k]] * cm2 < (free.has(holes.mark[k]) ? 0.03 : 0.07)), -0.05); // specks nobody could cut
  for (const [id, size] of shut) if (size >= 0.07) {
    const ways = []; if (size > 0.5) { const cells = list((k) => holes.mark[k] === id); for (const goal of ["main", "side"]) { let at = cells[0], d = Infinity; for (const k of cells) { const v = goal === "main" ? g.fx[k] : g.side(g.fx[k], g.fy[k]); if (v < d) { d = v; at = k; } } const x = g.fx[at], y = g.fy[at]; ways.push({ d, line: goal === "main" ? [[0, y], [x, y]] : [[x + d * g.c, y - d * g.s], [x, y]] }); } const l = nearest(g, holes.mark, (m) => m === id, (m) => free.has(m)); if (l) ways.push({ d: Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) + 0.2, line: [l[1], l[0]] }); }
    const way = ways.sort((a, b) => a.d - b.d).find((w) => { if (w.d > 2.6) return false; const h = grip(g, f, wallOf(g, [...slits, w.line])); return h.main && h.side && h.sizes.every((v, i) => !i || i === h.big || v * cm2 < 0.03); });
    if (way) { slits.push(way.line); free.add(id); } else knives.push(id);
  }
  return { g, f, slits, notes, problems, figures, struts };
}

function nearest(g, mark, from, to) { // the shortest way between two regions
  const d = reach((k) => mark[k] && to(mark[k]), g.nx, g.ny); let a = -1, best = Infinity; for (let k = 0; k < mark.length; k++) if (mark[k] && from(mark[k]) && d[k] < best) { best = d[k]; a = k; } if (a < 0 || best > 1e5) return null;
  const ax = a % g.nx, ay = (a - ax) / g.nx, R = Math.ceil(best) + 1; let b = -1, near = Infinity; for (let j = Math.max(0, ay - R); j <= Math.min(g.ny - 1, ay + R); j++) for (let i = Math.max(0, ax - R); i <= Math.min(g.nx - 1, ax + R); i++) { const k = j * g.nx + i; if (mark[k] && to(mark[k])) { const q = Math.hypot(i - ax, j - ay); if (q < near) { near = q; b = k; } } }
  return b < 0 ? null : [[g.fx[a], g.fy[a]], [g.fx[b], g.fy[b]]];
}
function toFold(g, h, side) { let at = -1, best = Infinity; for (let k = 0; k < h.mark.length; k++) if (h.mark[k] === h.big) { const d = side ? g.side(g.fx[k], g.fy[k]) : g.fx[k]; if (d < best) { best = d; at = k; } } if (at < 0) return null; const x = g.fx[at], y = g.fy[at]; return [[x, y], side ? [x + best * g.c, y - best * g.s] : [0, y]]; }

// The person's own snips. Real scissors don't mend anything: what comes off, falls off.
function snip(g, f, snips, slits) {
  const cm2 = STEP * STEP;
  const added = [], wall = wallOf(g, slits); let lost = "";
  for (const line of snips) {
    if (line.length < 2) continue; const a = line[0], b = line.at(-1), chord = Math.hypot(a[0] - b[0], a[1] - b[1]); let long = 0; for (let i = 1; i < line.length; i++) long += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    const out = ([x, y]) => x <= 0.02 || g.side(x, y) <= 0.02 || g.look(f, x, y) >= 0, steps = Math.max(2, Math.ceil(chord / 0.1)); let paper = 0; for (let i = 1; i < steps; i++) { const p = [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]; if (!out(p)) paper++; }
    if (line.length > 3 && (paper / steps < 0.2 || (chord < long * 0.3 && !(out(a) && out(b))))) put(g, f, [line], true, true); added.push(line); wallOf(g, [line], wall);
    mirror(g, f); const { mark, sizes } = regions((k) => g.inside(k) && f[k] < 0 && !wall[k], g.nx, g.ny); let big = 0; sizes.forEach((v, i) => { if (v > (sizes[big] || 0)) big = i; });
    const gone = []; for (let k = 0; k < mark.length; k++) if (mark[k] && mark[k] !== big && sizes[mark[k]] * cm2 > 0.02) gone.push(k); if (gone.length) { const all = new Set(gone); for (const k of gone) for (const o of [1, -1, g.nx, -g.nx]) if (wall[k + o] && g.inside(k + o)) all.add(k + o); patch(g, f, [...all], 0.05); if (gone.length * cm2 > 0.1) lost = "A piece came off. That is what real scissors do."; }
  }
  return { slits: added, lost };
}

// Reads the outlines off the finished slice.
function finish(recipe, g, f, more) {
  const { nx, ny } = g, T = new Float64Array(nx * ny), closed = (l) => { const q = thin([...l, l[0]]); q.pop(); return q; };
  for (let k = 0; k < T.length; k++) T[k] = Math.max(f[k], g.edge[k] - 0.06); const tile = contours(T, nx, ny, g.place).map(closed); // a hair wider than the slice, so that no seams show
  const within = ([x, y]) => x > -1e-6 && g.side(x, y) > -1e-6 && Math.hypot(x, y) < SHEET - 0.03, cross = (p, q) => { let a = 0, b = 1; const ok = within(p); for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (within([p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]) === ok) a = m; else b = m; } return [p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a]; };
  // The pieces that fall out, and the cuts around each of them.
  const airy = (k) => g.inside(k) && f[k] >= 0 && Math.hypot(g.fx[k], g.fy[k]) < SHEET + STEP, fall = regions(airy, nx, ny), bits = fall.sizes.map((v, i) => ({ id: i, area: v * STEP * STEP, cuts: [], loops: [], far: 0, near: 99, open: false }));
  for (let k = 0; k < T.length; k++) { const m = fall.mark[k]; if (m) { const r = Math.hypot(g.fx[k], g.fy[k]); bits[m].far = Math.max(bits[m].far, r); bits[m].near = Math.min(bits[m].near, r); if (Math.abs(g.fx[k]) < STEP * 0.6 || g.side(g.fx[k], g.fy[k]) < STEP * 0.75 || r > SHEET - STEP * 2) bits[m].open = true; } }
  const whose = (x, y) => { let best = 0, d = 99; const c = g.cell(x, y); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const m = fall.mark[c + b * nx + a], q = a * a + b * b; if (m && q < d) { d = q; best = m; } } return best; };
  for (const loop of contours(f, nx, ny, g.place)) { const n = loop.length, first = loop.findIndex((p) => !within(p)), runs = []; if (first < 0) runs.push([...loop, loop[0]]); else { let run = null; for (let i = 0; i < n; i++) { const p = loop[(first + i) % n], q = loop[(first + i + 1) % n], a = within(p), b = within(q); if (!a && b) run = [cross(p, q), q]; else if (a && b) run.push(q); else if (a && !b) { run.push(cross(p, q)); runs.push(run); run = null; } } }
    for (const run of runs) { const line = thin(run), m = run[run.length >> 1], o = run[(run.length >> 1) - 1] ?? run[0], l = Math.hypot(m[0] - o[0], m[1] - o[1]) || 1, id = whose(m[0] + ((m[1] - o[1]) / l) * 0.06, m[1] - ((m[0] - o[0]) / l) * 0.06); if (id && run.length > 2) bits[id].cuts.push(line); } }
  for (let k = 0; k < T.length; k++) T[k] = Math.max(-f[k], g.edge[k], Math.hypot(g.fx[k], g.fy[k]) - SHEET); for (const loop of contours(T, nx, ny, g.place)) { const [x, y] = loop[0], id = whose(x, y); if (id) bits[id].loops.push(closed(loop)); }
  const slits = more.slits.flatMap((l) => { const runs = []; let run = []; for (let i = 1; i < l.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 0.05)); for (let q = 0; q < n; q++) { const p = [l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * q) / n, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * q) / n]; if (within(p) && g.look(f, ...p) < 0.03) run.push(p); else { if (run.length > 2) runs.push(run); run = []; } } } if (run.length > 1) runs.push([...run, l.at(-1)]); return runs.map((r) => thin(r)); });
  const inSlit = (b) => slits.some((l) => l.some(([x, y]) => whose(x, y) === b.id)), pieces = bits.filter((b) => b.id && b.cuts.length && b.loops.length).map((b) => ({ ...b, knife: !b.open && !inSlit(b) })).sort((a, b) => (a.far > SHEET - 0.2) - (b.far > SHEET - 0.2) || a.near - b.near);
  const contact = [0, 0]; for (let r = 0.1; r < SHEET; r += STEP) { if (g.look(f, 0, r) < 0) contact[0] += STEP; if (g.look(f, r * g.s, r * g.c) < 0) contact[1] += STEP; }
  const h = grip(g, f, wallOf(g, more.slits), HALF - STEP), long = pieces.reduce((a, b) => a + b.cuts.reduce((c, l) => c + l.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0), 0), 0);
  return { n: recipe.folds, wide: g.wide, g, f, tile, pieces, slits, notes: more.notes, problems: more.problems, figures: more.figures, struts: more.struts, contact, whole: h.main && h.side && h.sizes.every((v, i) => !i || i === h.big || v * STEP * STEP < 0.05), long };
}
// Where the slice goes in the open snowflake: turned, and every second one mirrored. Each is [a, b, c, d]: x' = a x + b y, y' = c x + d y.
export function copies(n) { const out = []; for (let i = 0; i < n; i++) { const t = (i * 2 * Math.PI) / n, c = Math.cos(t), s = Math.sin(t); out.push({ slice: i * 2, m: [c, s, -s, c] }, { slice: (i * 2 + 2 * n - 1) % (2 * n), m: [-c, s, s, c] }); } return out; }
