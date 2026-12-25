import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { compile } from "../src/core/flake.js";
import { foldPlan, foldUp, SHEET } from "../src/core/folds.js";
import { parseRecipe } from "../src/core/recipe.js";
import { judge } from "../src/core/report.js";
import { sheetSvg } from "../src/core/sheets.js";
import { at, foldPoint, near, pieces, shave, unfold, wall } from "./measure.mjs";

const dir = new URL("../examples/", import.meta.url), examples = fs.readdirSync(dir).map((f) => [f, parseRecipe(fs.readFileSync(new URL(f, dir), "utf8"))]);
const oval = (w, h, x, y, more) => ({ shape: "oval", size: [w, h], at: [x, y], ...more }), fig = (o) => ({ name: "thing", as: "hole", on: "between", from: 3, to: 5, parts: [oval(3, 3, 0, 0)], ...o });
// Awkward ones: a ring cut all the way around, a loose moon, an island in a hole, whiskers, and holes that scissors can't reach.
const nasty = {
  ring: { body: { size: 8 }, lace: "none", figures: [fig({ on: "main", from: 4, to: 5, parts: [{ shape: "box", size: [4.2, 1], at: [0, 0] }] }), fig({ name: "b", on: "side", from: 4, to: 5, parts: [{ shape: "box", size: [4.2, 1], at: [0, 0] }] })] },
  loose: { body: { size: 4 }, figures: [fig({ as: "paper", from: 6.5, to: 8.5 })] },
  island: { body: { size: 9 }, figures: [fig({ from: 4, to: 8, parts: [oval(4, 4, 0, 0), oval(2, 2, 0, 0, { flip: true })] })] },
  whiskers: { body: { size: 5 }, figures: [fig({ as: "paper", on: "main", from: 4.8, to: 8, parts: [oval(3, 3, 0, 0), { shape: "line", points: [[-3, 0.4], [3, 0.4]], thick: 0.05 }, { shape: "line", points: [[-3, -0.4], [3, -0.4]], thick: 0.05 }] })] },
  locked: { folds: 4, body: { size: 9 }, lace: "none", figures: [fig({ from: 5, to: 7 })] },
};
const all = [...examples, ...Object.entries(nasty).map(([k, r]) => [k, parseRecipe(r)])];

for (const [name, recipe] of all) test(`${name}: the open flake is one piece, and nothing hangs on a thread`, () => {
  const made = compile(recipe), r = judge(recipe, made); assert.deepEqual(r.problems, []);
  const open = unfold(made), cut = wall(open.paper, open.lines), found = pieces(cut); assert.ok(found[0] > 40, `only ${found[0]} square cm left`); assert.ok(found.slice(1).every((v) => v < 0.01), `pieces: ${found.slice(0, 5)}`);
  // Take 1.3 mm off every edge: necks thinner than 2.6 mm break. What is left must still hang together.
  const lumps = pieces(shave(cut, 0.13)).slice(1); assert.ok(lumps.every((v) => v < 0.12), `hanging on a thread: ${lumps.slice(0, 4)}`);
});
for (const [name, recipe] of all) test(`${name}: folded up again, every layer matches the slice`, () => {
  const made = compile(recipe), open = unfold(made).paper, plan = foldPlan(made.n), layers = new Map(), spots = []; let wrong = 0, all = 0;
  for (let j = 0; j < 160; j++) for (let i = 0; i < 160; i++) { const x = (i / 79.5 - 1) * 9.3 + 0.031, y = (j / 79.5 - 1) * 9.3 - 0.017; /* never right on a fold */ if (Math.hypot(x, y) > 9.3) continue; const p = foldPoint(x, y, plan); all++; if (!near(open, p.x, p.y, at(open, x, y))) wrong++, spots.push([x, y, p.x, p.y].map((v) => v.toFixed(2)).join(" ")); const a = (Math.atan2(p.x, p.y) * 180) / Math.PI; assert.ok(a > -1e-6 && a < 180 / made.n + 1e-6, `${a}`); layers.set(p.depth, true); }
  assert.ok(all > 15000); assert.equal(wrong, 0, `${wrong} of ${all} points differ: ${spots[0]}`); assert.equal(layers.size, 2 * made.n);
});
for (const n of [4, 6, 8]) test(`${n} sides: the printed slice ends up in front, printing outside, the other label at the back`, () => {
  const plan = foldPlan(n), w = 180 / n, points = []; for (let s = 0; s < 2 * n; s++) { const a = ((s + 0.5) * w * Math.PI) / 180; points.push({ s, ...foldPoint(5 * Math.sin(a), 5 * Math.cos(a), plan) }); }
  points.sort((a, b) => a.depth - b.depth); assert.equal(points[0].s, 0); assert.ok(points[0].printed); assert.ok(!points.at(-1).printed); assert.equal(points[0].depth, 0); assert.equal(new Set(points.map((p) => p.depth)).size, 2 * n);
  assert.deepEqual(foldUp(n).sort((a, b) => a.depth - b.depth).map((s) => s.slice), points.map((p) => p.s)); // the program folds the same way
  points.forEach((p, i) => assert.equal(p.printed, i % 2 === 0)); // faces take turns, like in real folded paper
});
for (const [name, recipe] of examples.filter(([, r]) => r.figures.length)) test(`${name}: every printed cutting line lies in the slice that stays in front, on an edge of the paper`, () => {
  const made = compile(recipe), svg = sheetSvg(made, recipe), group = svg.match(/<g transform="translate\(9\.5 11\.9\) scale\(1 -1\)">(.*?)<\/g>/)[1], lines = [...group.matchAll(/<path d="(M[^"Z]*)" fill="none"/g)].map((m) => m[1].slice(1).split("L").map((p) => p.split(" ").map(Number))), open = unfold(made).paper; assert.ok(lines.length > 3);
  const cuts = lines.slice(0, lines.length - made.slits.length); for (const l of lines) for (const [px, py] of l) { // a line may end right on a fold, so look a hair further in
    const d = Math.hypot(px, py), a = Math.atan2(px, py), w = Math.PI / made.n; assert.ok(a > -0.002 && a < w + 0.002 && d < SHEET, `${px} ${py}`); const c = Math.max(0.003, Math.min(w - 0.003, a)), x = d * Math.sin(c), y = d * Math.cos(c), p = foldPoint(x, y, foldPlan(made.n)); assert.ok(p.depth === 0 && p.printed && Math.hypot(p.x - x, p.y - y) < 1e-9); }
  let off = 0, all = 0; for (const l of cuts) for (let i = 1; i < l.length; i++) { const [x, y] = [(l[i][0] + l[i - 1][0]) / 2, (l[i][1] + l[i - 1][1]) / 2]; all++; let a = 0, b = 0; for (let t = 0; t < 12; t++) (at(open, x + 0.09 * Math.cos(t / 1.91), y + 0.09 * Math.sin(t / 1.91)) ? a++ : b++); if (!a || !b) off++; } assert.ok(off / all < 0.02, `${off} of ${all}`);
});
test("the page fits A4 and Letter, and the check line is 5 cm", () => { const svg = sheetSvg(compile(examples[0][1]), examples[0][1]); assert.match(svg, /width="19cm" height="26\.4cm"/); assert.match(svg, /viewBox="0 0 19 26\.4"/); assert.match(svg, /M14 \.55h5/); });
test("the open flake is symmetric", () => { for (const [name, r] of examples) { const open = unfold(compile(r)).paper; let wrong = 0, all = 0; for (let a = 0.01; a < 6.28; a += 0.02) for (let d = 0.5; d < 9.3; d += 0.2) { all++; const w = (2 * Math.PI) / r.folds, v = at(open, d * Math.sin(a), d * Math.cos(a)); if (!near(open, -d * Math.sin(a), d * Math.cos(a), v) || !near(open, d * Math.sin(a + w), d * Math.cos(a + w), v)) wrong++; } assert.ok(all > 10000); assert.equal(wrong, 0, name); } });
test("the program says what it can't do", () => {
  const why = (r) => judge(parseRecipe(r)).problems.join(" ");
  assert.match(why({ body: { size: 9 }, figures: [fig({ as: "paper" })] }), /paper lying on paper/); assert.match(why({ body: { size: 3 }, figures: [fig({ from: 6, to: 8 })] }), /hardly any paper/);
  assert.match(why({ figures: [fig({ on: "main", parts: [oval(3, 3, 0, 0), oval(3, 3, 4, 2)] })] }), /not the same on its left and right/); assert.match(why({ figures: [fig({ from: 2, to: 4, parts: [oval(9, 3, 0, 0)] })] }), /too wide for its slice/); assert.match(why({ paper: "#442200", figures: [fig()] }), /too dark/);
});
test("holes in the middle of the paper get a slit from a fold, tiny ones are left for a knife", () => { const made = compile(parseRecipe(nasty.locked)); assert.equal(made.slits.length, 1); assert.ok(made.pieces.every((p) => !p.knife)); const tiny = compile(parseRecipe({ ...nasty.locked, figures: [fig({ from: 6, to: 6.7 })] })); assert.equal(tiny.slits.length, 0); assert.ok(tiny.pieces.some((p) => p.knife)); });
test("your own snips: a bite at the fold makes a hole, and a cut right across drops the outside", () => {
  const blank = parseRecipe({ body: { size: 9 }, lace: "none", figures: [] }), area = (snips) => pieces(unfold(compile({ ...blank, snips })).paper)[0], full = area([]);
  const bite = area([[[-0.3, 4], [1, 4.5], [-0.3, 5]]]); assert.ok(full - bite > 4 && full - bite < 5.5, `${full - bite}`);
  const across = area([[[-0.5, 6], [1, 6.2], [2, 6], [4.5, 5]]]); assert.ok(across > 90 && across < 135, `${across}`);
});
