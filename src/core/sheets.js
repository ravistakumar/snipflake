// The page to print, in real size. It fits A4 and Letter.
import { copies } from "./flake.js";
import { SHEET, foldPlan, foldUp } from "./folds.js";
const INK = "#16241f", f = (v) => String(Math.round(v * 1000) / 1000), esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const path = (l, shut) => `M${l.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}${shut ? "Z" : ""}`;
export const tilePath = (made) => made.tile.map((l) => path(l, true)).join("");
// Everything here has y going up. A slice of the circle from one angle to another, measured from straight up.
const dir = (a, r) => [r * Math.sin((a * Math.PI) / 180), r * Math.cos((a * Math.PI) / 180)];
const sector = (a, b, r) => { const n = Math.max(2, Math.ceil((b - a) / 6)), l = b - a >= 360 ? [] : [[0, 0]]; for (let i = 0; i <= n; i++) l.push(dir(a + ((b - a) * i) / n, r)); return path(l, true); };
export function flakeSvg(made, fill = "#fff", stroke = "") { const d = tilePath(made); return copies(made.n).map(({ m }) => `<path transform="matrix(${f(m[0])} ${f(m[2])} ${f(m[1])} ${f(m[3])} 0 0)" d="${d}" fill="${fill}" fill-rule="evenodd"${stroke}/>`).join(""); }
const scissors = (x, y, turn, size) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${turn}) scale(${size})" fill="none" stroke="${INK}" stroke-width=".13" stroke-linecap="round"><path d="M0 0L-.9 .32M0 0L-.9 -.32M0 0L1.1 .3M0 0L1.1 -.3"/><circle cx="-1.2" cy=".45" r=".3"/><circle cx="-1.2" cy="-.45" r=".3"/></g>`;
const word = (x, y, s, size, more = "") => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${INK}" ${more}>${esc(s)}</text>`;
const badge = (x, y, s, r = 0.3) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${INK}"/><text x="${f(x)}" y="${f(y + r * 0.42)}" font-size="${f(r * 1.25)}" text-anchor="middle" fill="#fff">${s}</text>`;

// The slice with its cutting lines: gray falls out, white stays.
export function cutSvg(made, line = 0.05) {
  return made.pieces.map((p) => p.loops.map((l) => `<path d="${path(l, true)}" fill="${p.knife ? "url(#dots)" : "#cfd4d1"}" fill-rule="evenodd"/>`).join("") + p.cuts.map((l) => `<path d="${path(l)}" fill="none" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round" stroke-linecap="round"/>`).join("")).join("") + made.slits.map((l) => `<path d="${path(l)}" fill="none" stroke="${INK}" stroke-width="${line}" stroke-linecap="round"/>`).join("");
}
export function sheetSvg(made, recipe) {
  const n = made.n, w = 180 / n, plan = foldPlan(n), cx = 9.5, cy = 11.9, R = SHEET, at = (a, r) => { const [x, y] = dir(a, r); return [cx + x, cy - y]; }, out = [], dash = `stroke="${INK}" stroke-width=".035" stroke-dasharray=".3 .16"`;
  out.push(word(0, 0.75, recipe.name, Math.min(0.85, 21 / Math.max(1, recipe.name.length))), word(0, 1.3, `Print at 100% on ${made.n > 6 ? "very" : "ordinary"} thin paper. Card is too thick to cut when folded.`, 0.36, 'font-weight="500"'));
  out.push(`<path d="M14 .55h5M14 .35v.4M19 .35v.4" stroke="${INK}" stroke-width=".05" fill="none"/>`, word(16.5, 1.1, "This line is 5 cm long", 0.34, 'text-anchor="middle" font-weight="500"'));
  // The circle, the fold lines and the one slice that will face you at the end.
  out.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff" stroke="${INK}" stroke-width=".05"/>`, `<g transform="translate(${cx} ${cy}) scale(1 -1)">${cutSvg(made)}</g>`);
  for (const p of plan) { const [x, y] = at(p.line, R), [u, v] = p.number === 1 ? at(p.line + 180, R) : [cx, cy], [bx, by] = p.number === 1 ? [cx - R + 0.75, cy + 0.42] : at(p.line, R + 0.4); out.push(`<path d="M${f(u)} ${f(v)}L${f(x)} ${f(y)}" ${dash}/>`, badge(bx, by, p.number)); }
  const back = foldUp(n).sort((a, b) => b.depth - a.depth)[0].slice, mid = back * w + w / 2, [tx, ty] = at(mid, R * 0.62), tilt = mid > 180 ? mid + 90 : mid - 90;
  out.push(`<g transform="translate(${f(tx)} ${f(ty)}) rotate(${f(tilt)})" text-anchor="middle">${word(0, -0.05, "Wrong side.", 0.42)}${word(0, 0.5, "Turn me over!", 0.42)}</g>`);
  out.push(word(0, 2.35, "Cut out", 0.42), word(0, 2.85, "the circle", 0.42), word(0, 3.35, "first.", 0.42), word(19, 2.35, "After folding,", 0.42, 'text-anchor="end"'), word(19, 2.85, "cut away", 0.42, 'text-anchor="end"'), word(19, 3.35, "the gray parts.", 0.42, 'text-anchor="end"'));
  // One small drawing for every fold, then cutting and opening.
  const steps = plan.length + 2, each = 19 / steps, r = Math.min(1.35, each / 2 - 0.14), top = 21.75; let before = [0, 360];
  const draw = (i, inside, title, y0) => out.push(`<g transform="translate(${f(each * (i + 0.5))} ${f(y0)}) scale(1 -1)">${inside}</g>`, word(each * (i + 0.5), top + 3.45, title, 0.35, 'text-anchor="middle"'));
  plan.forEach((p, i) => {
    const keep = p.keep, full = before[1] - before[0] >= 360, zoom = r / Math.max(full ? 1 : 0, ...[before[0], before[1], 0].map((a) => Math.abs(Math.sin((Math.max(-90, Math.min(90, a)) * Math.PI) / 180)))), size = Math.min(zoom, full ? r : 2.5), y0 = full ? top + 1.55 : top + 0.35 + size, gone = full ? [90, 270] : keep[0] > before[0] ? [before[0], keep[0]] : [keep[1], before[1]], a = p.line, side = full ? 0 : keep[0] > before[0] ? -1 : 1, line = full ? path([dir(90, size * 1.08), dir(-90, size * 1.08)]) : path([[0, 0], dir(a, size * 1.1)]);
    const shift = full ? 0 : -(Math.sin((Math.max(-90, before[0]) * Math.PI) / 180) + Math.sin((Math.min(90, before[1]) * Math.PI) / 180)) * size / 2, mark = full ? [[-0.25, -size * 0.75], [0.28, -size * 0.1], [-0.25, size * 0.42]] : [dir(a + side * Math.min(26, Math.abs(gone[1] - gone[0]) * 0.7), size * 0.72), dir(a, size * 0.9), dir(a - side * Math.min(20, (keep[1] - keep[0]) * 0.6), size * 0.72)];
    // The arrow is solid in front and dotted where it goes behind the paper.
    const mid2 = [0, 1].map((k) => mark[0][k] * 0.25 + mark[1][k] * 0.5 + mark[2][k] * 0.25), q1 = [0, 1].map((k) => (mark[0][k] + mark[1][k]) / 2), q2 = [0, 1].map((k) => (mark[1][k] + mark[2][k]) / 2), ang = Math.atan2(mark[2][1] - q2[1], mark[2][0] - q2[0]), head = [0.8, -0.8].map((t) => [mark[2][0] - 0.18 * Math.cos(ang + t), mark[2][1] - 0.18 * Math.sin(ang + t)]);
    draw(i, `<g transform="translate(${f(shift)} 0)"><path d="${sector(gone[0], gone[1], size)}" fill="#e6e9e7" stroke="${INK}" stroke-width=".03" stroke-dasharray=".1 .08"/><path d="${sector(full ? -90 : keep[0], full ? 90 : keep[1], size)}" fill="#fff" stroke="${INK}" stroke-width=".05" stroke-linejoin="round"/><path d="${sector(0, w, size)}" fill="#aeb6b2"/><path d="${line}" stroke="${INK}" stroke-width=".05" stroke-dasharray=".16 .1"/><path d="M${mark[0].map(f).join(" ")}Q${q1.map(f).join(" ")} ${mid2.map(f).join(" ")}" fill="none" stroke="${INK}" stroke-width=".08" stroke-linecap="round"/><path d="M${mid2.map(f).join(" ")}Q${q2.map(f).join(" ")} ${mark[2].map(f).join(" ")}" fill="none" stroke="${INK}" stroke-width=".08" stroke-dasharray=".02 .15" stroke-linecap="round"/><path d="${path([head[0], mark[2], head[1]])}" fill="none" stroke="${INK}" stroke-width=".08" stroke-linecap="round" stroke-linejoin="round"/></g>`, `${p.number}. ${p.say}`, y0);
    out.push(badge(each * i + 0.42, top + 0.3, p.number, 0.24)); before = keep;
  });
  const z = 2.7 / R; draw(plan.length, `<g transform="translate(${f(-Math.sin((w * Math.PI) / 180) * R * z / 2)} 0) scale(${f(z)})"><path d="${sector(0, w, R)}" fill="#fff" stroke="${INK}" stroke-width=".12"/>${cutSvg(made, 0.14)}</g>`, "Cut on the lines", top + 3); out.push(scissors(each * (plan.length + 0.5) + 0.75, top + 2.35, 215, 0.42));
  draw(plan.length + 1, `<circle r="${f(r)}" fill="#38433e"/><g transform="scale(${f((r * 0.95) / R)})">${flakeSvg(made)}</g>`, "Open it slowly", top + 1.55);
  const knives = made.pieces.some((p) => p.knife);
  out.push(word(0, 25.85, `Every fold goes away from you, so that the gray slice stays in front.${made.slits.length ? " Single lines let you in: snip along them." : " Then turn the paper, not the scissors."}`, 0.32, 'font-weight="700"'));
  out.push(word(0, 26.3, `Cut the small shapes first and the big outer piece last. Scissors are sharp. ${knives ? "Dotted spots: a craft knife and a grown-up, or skip." : "The clean side is the pretty side."}`, 0.32, 'font-weight="500"'));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 19 26.4" width="19cm" height="26.4cm" font-family="Avenir Next, Segoe UI, system-ui, sans-serif" font-weight="700"><defs><pattern id="dots" width=".2" height=".2" patternUnits="userSpaceOnUse"><circle cx=".1" cy=".1" r=".055" fill="${INK}"/></pattern></defs>${out.join("")}</svg>`;
}
