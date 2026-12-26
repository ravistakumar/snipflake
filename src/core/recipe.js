// Reads what a chatbot wrote and turns it into a clean snowflake recipe, or a list of things to fix.
import { SHAPES } from "./shapes.js";
import { EDGES, LACES } from "./flake.js";
import { SHEET, SIDES } from "./folds.js";
import { SCENES } from "./scenes.js";
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? "");
  if (text.length > 200000) throw new RecipeError(["That is far too long to be a snowflake."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  for (const t of tries) for (const fix of [(x) => x, (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([text.includes("{") ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no snowflake in this text. Copy your AI's whole answer, with the part between { and }."]);
}
const text = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, max) : "");
const say = (l) => `"${l.slice(0, -1).join('", "')}" or "${l.at(-1)}"`;

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
  const num = (v, what, min, max, usual) => { if (v === undefined || v === null) return usual; const n = Number(v); if (!Number.isFinite(n) || typeof v === "object") { problems.push(`${what} should be a number.`); return usual; } return Math.round(Math.min(max, Math.max(min, n)) * 1000) / 1000; };
  const pair = (v, what, min, max, usual) => { if (v === undefined || v === null) return [...usual]; if (!Array.isArray(v) || v.length !== 2) { problems.push(`${what} should be a list of 2 numbers.`); return [...usual]; } return v.map((x, i) => num(x, what, min, max, usual[i])); };
  const one = (v, what, from, usual) => { if (v === undefined || v === null) return usual; const t = text(v, 20).toLowerCase(); if (from.includes(t)) return t; problems.push(`${what} should be ${say(from)}.`); return usual; };
  const color = (v, what, usual) => { if (v === undefined || v === null) return usual; if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase(); if (typeof v === "string" && /^#[0-9a-f]{3}$/i.test(v)) return v.toLowerCase().replace(/[0-9a-f]/g, "$&$&"); problems.push(`${what} should look like "#fff4dc".`); return usual; };
  const body = obj(raw.body) ?? {}, recipe = { name: text(raw.name, 40) || "A snowflake", line: text(raw.line, 120), folds: num(raw.folds, '"folds"', 4, 8, 6), scene: one(raw.scene, '"scene"', Object.keys(SCENES), "village"), paper: color(raw.paper, '"paper"', "#fff8ea"), body: { size: num(body.size, 'The body\'s "size"', 2.5, SHEET, 6.5), edge: one(body.edge, 'The body\'s "edge"', Object.keys(EDGES), "round") }, lace: one(raw.lace, '"lace"', LACES, "diamonds"), figures: [] };
  if (!SIDES.includes(recipe.folds)) { problems.push('"folds" should be 4, 6 or 8.'); recipe.folds = 6; }
  const list = Array.isArray(raw.figures) ? raw.figures : []; if (raw.figures === undefined ? !raw.snips : !Array.isArray(raw.figures)) problems.push('The recipe needs "figures", for example "figures": [{ "name": "moon", "as": "hole", "on": "between", "from": 3, "to": 6, "parts": [{ "shape": "moon", "size": [6, 8], "at": [0, 0] }] }].'); if (list.length > 8) problems.push("There can be at most 8 different figures.");
  let dots = 0;
  list.slice(0, 8).forEach((l, i) => {
    const o = obj(l); if (!o) { problems.push(`Figure ${i + 1} should look like { "name": "moon", "as": "hole", "on": "between", "from": 3, "to": 6, "parts": [...] }.`); return; }
    const name = text(o.name, 24) || `figure ${i + 1}`, w = `"${name}"`, parts = Array.isArray(o.parts) ? o.parts : []; if (!parts.length) problems.push(`${w} needs "parts".`); if (parts.length > 30) problems.push(`${w} can have at most 30 parts.`);
    const from = num(o.from, `${w}: "from"`, 0, SHEET - 0.6, 3), to = num(o.to, `${w}: "to"`, 0, SHEET, Math.min(SHEET, from + 3)); if (to - from < 0.6) problems.push(`${w}: "to" should be at least 0.6 more than "from". They are distances from the middle in cm, up to ${SHEET}.`);
    recipe.figures.push({ name, as: one(o.as, `${w}: "as"`, ["paper", "hole"], "hole"), on: one(o.on, `${w}: "on"`, ["main", "side", "between"], "main"), from, to, facing: one(o.facing, `${w}: "facing"`, ["out", "in"], "out"), lean: num(o.lean, `${w}: "lean"`, -1, 1, 0), turn: num(o.turn, `${w}: "turn"`, -360, 360, 0), parts: parts.slice(0, 30).map((q, j) => {
      const p = obj(q) ?? {}, at = `${w}, part ${j + 1}`, shape = text(p.shape, 20).toLowerCase(); if (!SHAPES.includes(shape)) problems.push(`${at}: "shape" should be ${say(SHAPES)}.`);
      const part = { shape, size: pair(p.size, `${at}: "size"`, 0.05, 100, [2, 2]), at: pair(p.at, `${at}: "at"`, -100, 100, [0, 0]), turn: num(p.turn, `${at}: "turn"`, -360, 360, 0), flip: p.flip === true || p.flip === "true" };
      if (["polygon", "blob", "line"].includes(shape)) { const least = shape === "line" ? 2 : 3; if (!Array.isArray(p.points) || p.points.length < least || p.points.length > 40) { problems.push(`${at}: "points" should be a list of ${least} to 40 points, like [[0, 0], [2, 3], [4, 0]].`); part.points = [[0, 0], [1, 1], [2, 0]]; } else part.points = p.points.map((v) => pair(v, `${at}: every point`, -100, 100, [0, 0])); dots += part.points.length; }
      if (shape === "line") part.thick = num(p.thick, `${at}: "thick"`, 0.05, 20, 0.4);
      return part;
    }) });
  });
  if (dots > 600) problems.push('All "points" together can be at most 600. Scissors like simple shapes.');
  if (raw.snips !== undefined && raw.snips !== null) { // cuts that the person made by hand
    if (!Array.isArray(raw.snips) || raw.snips.length > 40 || raw.snips.some((s) => !Array.isArray(s) || s.length < 2 || s.length > 160)) problems.push('"snips" should be a list of at most 40 cuts. Leave it out if you didn\'t get any.');
    else if (raw.snips.length) recipe.snips = raw.snips.map((s) => s.map((p) => pair(p, "Every point of a snip", -12, 12, [0, 0])));
  }
  if (problems.length) throw new RecipeError([...new Set(problems)].slice(0, 12));
  return recipe;
}
// The recipe without everything that is as usual, which is shorter to read and to share.
export function plain(r) { return { ...r, figures: r.figures.map((f) => { const o = { name: f.name, as: f.as, on: f.on, from: f.from, to: f.to }; if (f.facing !== "out") o.facing = f.facing; if (f.lean) o.lean = f.lean; if (f.turn) o.turn = f.turn; o.parts = f.parts.map((p) => { const q = { shape: p.shape }; if (p.points) q.points = p.points; else q.size = p.size; if (p.thick !== undefined) q.thick = p.thick; if (p.at[0] || p.at[1]) q.at = p.at; if (p.turn) q.turn = p.turn; if (p.flip) q.flip = true; return q; }); return o; }) }; }
