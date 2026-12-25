// The sheet, how it is folded, and where every layer ends up. Angles are measured from straight up, clockwise, in degrees.
export const SHEET = 9.4; // radius of the paper circle in cm
export const LEAST = { paper: 0.36, gap: 0.2 }; // thinner paper tears, and scissors can't follow narrower gaps through many layers
export const SIDES = [4, 6, 8];
const number = (f, i) => ({ ...f, number: i + 1 });
// After every fold only the slice from keep[0] to keep[1] still faces you. Everything else goes behind it.
export function foldPlan(n) {
  const w = 180 / n, half = { line: 90, keep: [-90, 90], say: "Fold in half" };
  if (n === 4) return [half, { line: 0, keep: [0, 90], say: "In half again" }, { line: w, keep: [0, w], say: "And once more" }].map(number);
  if (n === 8) return [half, { line: 0, keep: [0, 90], say: "In half again" }, { line: 45, keep: [0, 45], say: "Half again" }, { line: w, keep: [0, w], say: "And once more" }].map(number);
  return [half, { line: 30, keep: [-90, 30], say: "Right side back" }, { line: -30, keep: [-30, 30], say: "Left side back" }, { line: 0, keep: [0, w], say: "In half again" }].map(number);
}
const times = ([a, b, c, d], [e, f, g, h]) => [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
// Folds a sheet, slice by slice. Every slice remembers its place on the paper, its depth in the pile and which face looks at you.
export function foldUp(n, steps = Infinity) {
  const w = 180 / n; let pile = Array.from({ length: 2 * n }, (_, i) => ({ slice: i, angle: i * w + w / 2, flipped: false, move: [1, 0, 0, 1], depth: 0 }));
  for (const f of foldPlan(n).slice(0, steps)) {
    const inside = (a) => ((((a - f.keep[0]) % 360) + 360) % 360) < f.keep[1] - f.keep[0], stay = pile.filter((s) => inside(s.angle)), go = pile.filter((s) => !inside(s.angle)), deep = Math.max(...stay.map((s) => s.depth)) + 1, top = Math.max(...go.map((s) => s.depth)), t = (f.line * Math.PI) / 90, c = Math.cos(t), s2 = Math.sin(t);
    // Mirror in the fold line. What was in front of the flap now lies deepest.
    pile = [...stay, ...go.map((s) => ({ ...s, angle: 2 * f.line - s.angle, flipped: !s.flipped, move: times([-c, s2, s2, c], s.move), depth: deep + top - s.depth }))];
  }
  return pile;
}
