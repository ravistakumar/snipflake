// A second pair of eyes. Nothing here uses the program's own grid, folding or repairs: it only reads the
// finished outlines, paints the open snowflake into its own picture, and measures that.
const CELL = 0.04, SIZE = 480; // 19.2 cm across
const mid = (i) => (i + 0.5 - SIZE / 2) * CELL;
export function paint(loops, into = new Uint8Array(SIZE * SIZE)) { // even-odd, one row at a time
  for (let j = 0; j < SIZE; j++) { const y = mid(j), hits = []; for (const l of loops) for (let i = 0, k = l.length - 1; i < l.length; k = i++) { const [ax, ay] = l[k], [bx, by] = l[i]; if (ay > y !== by > y) hits.push(ax + ((y - ay) / (by - ay)) * (bx - ax)); } hits.sort((a, b) => a - b); for (let q = 0; q + 1 < hits.length; q += 2) for (let i = Math.max(0, Math.ceil(hits[q] / CELL + SIZE / 2 - 0.5)); i < SIZE && mid(i) < hits[q + 1]; i++) into[j * SIZE + i] = 1; }
  return into;
}
// Opens the slice by hand: mirror it at both folds again and again until the circle is full.
export function unfold(made) {
  const all = new Uint8Array(SIZE * SIZE), lines = [], w = Math.PI / made.n; let shapes = made.tile, slits = made.slits, now = w;
  const flip = (a) => ([x, y]) => { const s = Math.sin(a), c = Math.cos(a), d = 2 * (x * c - y * s); return [x - d * c, y + d * s]; }; // over the line that points at angle a
  const copy = (list, a) => list.map((l) => l.map(flip(a)));
  paint(shapes, all); lines.push(...slits); let last = { shapes, slits };
  for (let i = 1; i < 2 * made.n; i++) { last = { shapes: copy(last.shapes, now), slits: copy(last.slits, now) }; paint(last.shapes, all); lines.push(...last.slits); now += w; }
  return { paper: all, lines };
}
export function wall(paper, lines) { const out = paper.slice(); for (const l of lines) for (let i = 1; i < l.length; i++) { const n = Math.ceil(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 0.01) + 1; for (let q = 0; q <= n; q++) { const x = l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * q) / n, y = l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * q) / n, a = Math.floor(x / CELL + SIZE / 2), b = Math.floor(y / CELL + SIZE / 2); out[b * SIZE + a] = 0; if (a + 1 < SIZE) out[b * SIZE + a + 1] = 0; } } return out; }
export function pieces(paper) { // flood fill, sizes in square cm, biggest first
  const seen = new Uint8Array(paper.length), out = []; for (let s = 0; s < paper.length; s++) if (paper[s] && !seen[s]) { let n = 0; const todo = [s]; seen[s] = 1; while (todo.length) { const c = todo.pop(); n++; for (const o of [c % SIZE ? c - 1 : -1, (c + 1) % SIZE ? c + 1 : -1, c - SIZE, c + SIZE]) if (o >= 0 && o < paper.length && paper[o] && !seen[o]) { seen[o] = 1; todo.push(o); } } out.push(n * CELL * CELL); } return out.sort((a, b) => b - a);
}
export function shave(paper, cm) { // takes a strip off every edge
  const r = cm / CELL, R = Math.ceil(r), disc = []; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (a * a + b * b <= r * r) disc.push(b * SIZE + a);
  const out = paper.slice(); for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) { const k = j * SIZE + i; if (paper[k]) continue; if (!(paper[k - 1] || paper[k + 1] || paper[k - SIZE] || paper[k + SIZE])) continue; for (const d of disc) if (k + d >= 0 && k + d < out.length) out[k + d] = 0; } return out;
}
export const at = (paper, x, y) => paper[Math.floor(y / CELL + SIZE / 2) * SIZE + Math.floor(x / CELL + SIZE / 2)] ?? 0;
// The same, but forgiving by one cell (0.4 mm), because both pictures are made of squares.
export const near = (paper, x, y, v) => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => at(paper, x + a * CELL, y + b * CELL) === v));
// Folds one point of the sheet behind the rest, along printed lines that are given in order as { line, keep }.
export function foldPoint(x, y, plan) { let count = 1;
  let depth = 0, printed = true; // depth 0 is in front
  for (const { line, keep } of plan) { const a = ((Math.atan2(x, y) * 180) / Math.PI + 720) % 360, k0 = (keep[0] + 720) % 360, span = keep[1] - keep[0]; const inside = (a - k0 + 360) % 360 <= span; if (!inside) { const t = (line * Math.PI) / 180, d = 2 * (x * Math.cos(t) - y * Math.sin(t)); x -= d * Math.cos(t); y += d * Math.sin(t); depth = 2 * count - 1 - depth; printed = !printed; } count *= 2; }
  return { x, y, depth, printed };
}
