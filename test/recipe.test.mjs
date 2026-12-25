import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseRecipe, plain, RecipeError } from "../src/core/recipe.js";
import { SHAPES } from "../src/core/shapes.js";
import { compile } from "../src/core/flake.js";
import { judge } from "../src/core/report.js";
import { sheetSvg } from "../src/core/sheets.js";
import { chatPrompt, changePrompt, fixPrompt, EXAMPLE } from "../src/core/prompt.js";

const part = { shape: "oval", size: [5, 5], at: [0, 0] }, one = (p, more) => ({ body: { size: 8.5 }, lace: "none", figures: [{ name: "thing", as: "hole", on: "main", from: 3, to: 6, parts: [].concat(p), ...more }] });
const whole = (r) => { const recipe = parseRecipe(r), made = compile(recipe), verdict = judge(recipe, made); return { recipe, made, verdict }; };
test("finds the recipe inside a chatty answer", () => { assert.equal(parseRecipe(`Sure! Here it is:\n\`\`\`json\n${EXAMPLE}\n\`\`\`\nEnjoy!`).name, "Pigs might fly"); });
test("curly quotes, spare commas and short colors are fine", () => { assert.equal(parseRecipe("{“name”: “Moon”, “paper”: “#fff”, “figures”: [],}").paper, "#ffffff"); });
test("reading a recipe twice changes nothing", () => { const files = fs.readdirSync(new URL("../examples/", import.meta.url)).map((f) => fs.readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8")); for (const t of [EXAMPLE, ...files]) { const r = parseRecipe(t); assert.deepEqual(parseRecipe(JSON.parse(JSON.stringify(plain(r)))), r); } });
test("the example in the guide can be cut, in one piece, without help", () => { const { verdict } = whole(EXAMPLE); assert.ok(verdict.works && verdict.onePiece); assert.equal(verdict.knives, 0); });
test("every shape in the guide can be cut", () => { for (const shape of SHAPES) { const { made, verdict } = whole(one({ ...part, shape, points: [[0, 0], [4, 0], [2, 4], [0, 4]], thick: 1.5 }, { on: "between", from: 4.5, to: 6.5 })); assert.deepEqual(verdict.problems, [], shape); assert.ok(made.pieces.length > 0, shape); } });
test("mistakes are explained, never crash", () => {
  const good = one(part);
  for (const bad of ["", "hello", "{", '{"figures":', null, undefined, 7, [], {}, { ...good, figures: "a" }, { ...good, figures: [null] }, { ...good, folds: 5 }, { ...good, folds: "many" }, { ...good, scene: "mars" }, { ...good, lace: "doilies" }, { ...good, paper: "white-ish" }, { ...good, body: { size: "big" } }, one({ ...part, shape: "dog" }), one({ ...part, size: 5 }), one({ shape: "polygon", points: [[0, 0]] }), one({ shape: "line", points: "x" }), one([]), one(part, { on: "top" }), one(part, { from: 6, to: 6 }), one(Array(31).fill(part)), { ...good, figures: Array(9).fill(good.figures[0]) }, { ...good, snips: "all" }, { ...good, snips: [[[0, 0]]] }, "x".repeat(300000)]) {
    assert.throws(() => parseRecipe(bad), (e) => e instanceof RecipeError && e.problems.length > 0 && e.problems.every((p) => typeof p === "string" && p), JSON.stringify(bad)?.slice(0, 80));
  }
});
test("wild numbers either get an explanation or a finite snowflake", () => {
  for (const v of [1e9, -1e9, 0, "7", NaN, null, {}]) for (const change of [{ size: [v, v] }, { at: [v, v] }, { turn: v }, { shape: "polygon", points: [[v, 0], [1, v], [2, 2]] }]) {
    try { const { made } = whole(one({ ...part, ...change })); assert.ok(made.tile.flat(2).every(Number.isFinite), JSON.stringify(change)); } catch (e) { assert.ok(e instanceof RecipeError, `${JSON.stringify(change)} ${e.stack}`); }
  }
});
// A figure is scaled by its height, so a very flat one would become gigantic. The page must neither freeze nor run out of memory.
test("extreme but allowed sizes finish quickly, with a problem in plain words", () => {
  const far = Array.from({ length: 40 }, (_, i) => [i % 2 ? 100 : -100, (i - 20) * 5]), flat = { shape: "box", size: [100, 0.05], at: [0, 0] };
  const cases = {
    flat: one(flat), "flat and far apart": one([{ ...flat, at: [-100, 0] }, { ...flat, at: [100, 0] }]), "flat between the folds": one(flat, { on: "between" }), "flat, turned": one({ ...flat, turn: 0.01 }, { on: "between", turn: 45 }), "tall and thin": one({ shape: "box", size: [0.05, 100], at: [0, 0] }),
    "flat line": one({ shape: "line", points: [[-100, 0], [100, 0]], thick: 0.05 }), "fat line": one({ shape: "line", points: far, thick: 20 }), "wild polygon": one({ shape: "polygon", points: far }), "wild blob": one({ shape: "blob", points: far }),
  };
  for (const [name, recipe] of Object.entries(cases)) { const t = performance.now(), { made, verdict } = whole(recipe), ms = performance.now() - t; assert.ok(ms < 5000, `${name} took ${ms} ms`); assert.ok(made.g.nx * made.g.ny < 60000, "the grid grew"); assert.ok(made.tile.flat(2).every((v) => Number.isFinite(v) && Math.abs(v) < 12), name); if (/^flat/.test(name)) { assert.equal(verdict.works, false, name); assert.match(verdict.problems.join(" "), /thing/, name); } }
});
test("the biggest recipe that is allowed still finishes", () => {
  const points = Array.from({ length: 5 }, (_, i) => [Math.sin(i * 2.5) * 100, Math.cos(i * 2.5) * 100]), figures = Array.from({ length: 8 }, (_, i) => ({ name: `f${i}`, as: i % 2 ? "paper" : "hole", on: ["main", "side", "between"][i % 3], from: 0.5 + i, to: 9.4, parts: Array.from({ length: 30 }, (_, j) => (j % 3 ? { ...part, size: [100, 100], at: [j - 15, j] } : { shape: "line", points, thick: 20 })) }));
  const snips = Array.from({ length: 40 }, (_, i) => Array.from({ length: 160 }, (_, j) => [Math.sin(j * 0.7 + i) * 12, Math.cos(j * 1.1 + i) * 12])), t = performance.now(), { recipe, made } = whole({ body: { size: 9.4 }, figures, snips }), svg = sheetSvg(made, recipe), ms = performance.now() - t;
  assert.ok(ms < 15000, `${ms} ms`); assert.ok(svg.length < 3e6, `${svg.length} characters to print`);
  assert.throws(() => parseRecipe({ figures, snips: [...snips, snips[0]] }), RecipeError); assert.throws(() => parseRecipe({ figures: figures.map((f) => ({ ...f, parts: f.parts.map(() => ({ shape: "polygon", points: Array(40).fill([1, 2]) })) })) }), RecipeError);
});
test("text from a recipe can't break out of the printed page", () => { const { recipe, made } = whole({ ...one(part), name: '<img src=x onerror="1">', line: "</svg><script>1</script>" }); assert.doesNotMatch(sheetSvg(made, recipe), /<img|<script/); });
test("the prompts carry the wish, the guide and the snowflake", () => {
  assert.match(chatPrompt("a llama"), /a llama[^]*THE RECIPE[^]*Pigs might fly/);
  assert.match(changePrompt("add a hat", { ...plain(parseRecipe(EXAMPLE)), snips: [[[0, 0], [1, 1]]] }), /add a hat[^]*Pigs might fly[^]*copy them unchanged/);
  assert.match(fixPrompt(["the hat is loose"], "{ broken"), /the hat is loose[^]*\{ broken/);
});
