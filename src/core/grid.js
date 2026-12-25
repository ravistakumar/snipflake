// Small tools for a picture made of cells: distances, regions and outlines.
// The distance from every cell to the nearest marked one, measured in cells.
export function reach(marked, nx, ny) {
  const BIG = 1e12, f = new Float64Array(nx * ny), n = Math.max(nx, ny), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
  for (let k = 0; k < f.length; k++) f[k] = marked(k) ? 0 : BIG;
  const line = (start, step, len) => {
    for (let i = 0; i < len; i++) g[i] = f[start + i * step]; let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < len; q++) { let s; while ((s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])) <= z[k]) k--; k++; v[k] = q; z[k] = s; z[k + 1] = Infinity; }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; f[start + q * step] = (q - v[k]) ** 2 + g[v[k]]; }
  };
  for (let i = 0; i < nx; i++) line(i, nx, ny); for (let j = 0; j < ny; j++) line(j * nx, 1, nx);
  for (let k = 0; k < f.length; k++) f[k] = Math.sqrt(f[k]); return f;
}
// Gives every connected region of cells a number, starting at 1. sizes[n] is how many cells region n has.
export function regions(inside, nx, ny) {
  const mark = new Int32Array(nx * ny), sizes = [0], stack = [];
  for (let k = 0; k < mark.length; k++) if (!mark[k] && inside(k)) {
    const id = sizes.length; let size = 0; mark[k] = id; stack.push(k);
    while (stack.length) { const c = stack.pop(), x = c % nx; size++; for (const o of [x > 0 ? c - 1 : -1, x < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (o >= 0 && o < mark.length && !mark[o] && inside(o)) { mark[o] = id; stack.push(o); } }
    sizes.push(size);
  }
  return { mark, sizes };
}
// The outlines of everything below zero, as closed loops with the inside on the left.
const TABLE = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]], 10: [[0, 1], [2, 3]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]] };
export function contours(f, nx, ny, place) {
  const at = (k) => { const x = k % nx, y = (k - x) / nx; if (x === 0 || y === 0 || x === nx - 1 || y === ny - 1) return 1; return Math.abs(f[k]) < 1e-9 ? 1e-9 : f[k]; }, next = new Map(), pts = new Map(), all = nx * ny;
  const pt = (a, b) => { const k = a < b ? a * all + b : b * all + a; if (!pts.has(k)) { const fa = at(a), t = fa / (fa - at(b)), ax = a % nx, ay = (a - ax) / nx, bx = b % nx, by = (b - bx) / nx; pts.set(k, place(ax + (bx - ax) * t, ay + (by - ay) * t)); } return k; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, c = [a, a + 1, a + 1 + nx, a + nx]; let m = 0; for (let q = 0; q < 4; q++) if (at(c[q]) < 0) m |= 1 << q; for (const [p, q] of TABLE[m] ?? []) next.set(pt(c[q], c[(q + 1) % 4]), pt(c[p], c[(p + 1) % 4])); }
  const loops = []; while (next.size) { const loop = []; let k = next.keys().next().value; while (next.has(k)) { loop.push(pts.get(k)); const n = next.get(k); next.delete(k); k = n; } if (loop.length > 5) loops.push(loop); }
  return loops;
}
// Leaves out points that a straight line would pass anyway.
export function thin(l, slack = 0.006) {
  if (l.length < 3) return l; const keep = new Uint8Array(l.length), stack = [[0, l.length - 1]]; keep[0] = keep[l.length - 1] = 1;
  while (stack.length) { const [a, b] = stack.pop(), [ax, ay] = l[a], dx = l[b][0] - ax, dy = l[b][1] - ay, q = dx * dx + dy * dy; let far = slack, at = -1; for (let i = a + 1; i < b; i++) { const px = l[i][0] - ax, py = l[i][1] - ay, t = q ? Math.max(0, Math.min(1, (px * dx + py * dy) / q)) : 0, d = Math.hypot(px - t * dx, py - t * dy); if (d > far) { far = d; at = i; } } if (at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); } }
  return l.filter((_, i) => keep[i]);
}
