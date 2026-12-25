// Every figure is made of simple shapes. Here each one becomes a list of points, with y going up.
export const SHAPES = ["oval", "box", "triangle", "star", "heart", "drop", "moon", "half", "polygon", "blob", "line"];
const TAU = Math.PI * 2, around = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
export function capsule(x0, y0, x1, y1, thick) { const a = Math.atan2(y1 - y0, x1 - x0), r = thick / 2, out = []; for (let i = 0; i <= 8; i++) { const t = a - Math.PI / 2 + (i / 8) * Math.PI; out.push([x1 + r * Math.cos(t), y1 + r * Math.sin(t)]); } for (let i = 0; i <= 8; i++) { const t = a + Math.PI / 2 + (i / 8) * Math.PI; out.push([x0 + r * Math.cos(t), y0 + r * Math.sin(t)]); } return out; }
// Shapes that fit in a box from -1 to 1. They are stretched to the size of the part.
const UNIT = {
  oval: () => around(48, (t) => [Math.cos(t), Math.sin(t)]),
  box: () => { const r = 0.12; return [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({ length: 4 }, (_, i) => { const t = (q + i / 3) * (Math.PI / 2); return [sx * (1 - r) + r * Math.cos(t), sy * (1 - r) + r * Math.sin(t)]; })); },
  triangle: () => [[0, 1], [-1, -1], [1, -1]],
  star: () => around(10, (t, i) => { const r = i % 2 ? 0.45 : 1; return [(r * Math.sin(t)) / 0.951, (r * Math.cos(t) - 0.0955) / 0.9045]; }),
  heart: () => around(40, (t) => [(16 * Math.sin(t) ** 3) / 16, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 14.5]),
  drop: () => around(32, (t) => [Math.sin(t) * Math.sin(t / 2) * 1.299, Math.cos(t)]),
  moon: () => [...Array.from({ length: 21 }, (_, i) => { const t = Math.PI / 2 + (i / 20) * Math.PI; return [Math.cos(t) * 2 + 1, Math.sin(t)]; }), ...Array.from({ length: 19 }, (_, i) => { const t = -Math.PI / 2 - ((i + 1) / 20) * Math.PI; return [Math.cos(t) * 1.1 + 1, Math.sin(t)]; })],
  half: () => Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * Math.PI; return [Math.cos(t), Math.sin(t) * 2 - 1]; }),
};
// Corners become a flowing curve through the same points. A closed one goes all the way around.
function soft(l, closed) {
  if (l.length < 3) return l; const n = l.length, at = (i) => (closed ? l[(i + n) % n] : l[Math.max(0, Math.min(n - 1, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const o = at(i - 1), p = at(i), q = at(i + 1), r = at(i + 2); for (const t of [0, 0.2, 0.4, 0.6, 0.8]) out.push([0, 1].map((k) => 0.5 * (2 * p[k] + (q[k] - o[k]) * t + (2 * o[k] - 5 * p[k] + 4 * q[k] - r[k]) * t * t + (3 * p[k] - o[k] - 3 * q[k] + r[k]) * t ** 3))); }
  if (!closed) out.push(l.at(-1)); return out;
}
// One part can give several outlines: a line is a row of short sausages. `least` is the thinnest a line may be.
export function outlines(p, least = 0) {
  const [w, h] = p.size, a = (-p.turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), place = (l) => l.map(([x, y]) => [p.at[0] + x * c - y * s, p.at[1] + x * s + y * c]);
  if (p.shape === "polygon") return [place(p.points)];
  if (p.shape === "blob") return [place(soft(p.points, true))];
  if (p.shape === "line") { const l = soft(p.points, false); return l.slice(1).map((q, i) => place(capsule(...l[i], ...q, Math.max(p.thick, least)))); }
  return [place(UNIT[p.shape]().map(([x, y]) => [(x * w) / 2, (y * h) / 2]))];
}
export const box = (polys) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const l of polys) for (const [x, y] of l) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; };
// How far a point is from an outline: negative inside.
export function away(poly, x, y) {
  let d = Infinity, inside = false; const n = poly.length; let a = poly[n - 1], ax = a[0], ay = a[1];
  for (let i = 0; i < n; i++) {
    const b = poly[i], bx = b[0], by = b[1], ex = bx - ax, ey = by - ay, px = x - ax, py = y - ay; let t = (px * ex + py * ey) / (ex * ex + ey * ey || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const u = px - t * ex, v = py - t * ey, q = u * u + v * v;
    if (q < d) d = q; if (ay > y !== by > y && x < (ex * (y - ay)) / ey + ax) inside = !inside; ax = bx; ay = by;
  }
  d = Math.sqrt(d); return inside ? -d : d;
}
