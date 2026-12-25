// Shared by the command line and the MCP server: check a snowflake and save it as a page and a preview picture.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { parseRecipe } from "./core/recipe.js";
import { compile } from "./core/flake.js";
import { SCENES, mix } from "./core/scenes.js";
import { judge } from "./core/report.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
export const fileName = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "snowflake";

export function flakePage(recipe) {
  const page = fs.readFileSync(path.join(root, "snipflake.html"), "utf8");
  const data = `<script type="application/json" id="flake-recipe">${JSON.stringify(recipe).replace(/</g, "\\u003c")}</script>\n`;
  const at = page.lastIndexOf('<script type="module">');
  return page.slice(0, at) + data + page.slice(at);
}

// The open snowflake, with the folded slice in the corner, as a PNG file. This is how an AI can look at its own design.
export function snapshot(recipe, size = 760) {
  const made = compile(recipe), { g, f } = made, hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), sky = hex(SCENES[recipe.scene].sky), white = hex(recipe.paper), shade = hex(mix(recipe.paper, SCENES[recipe.scene].sky, 0.1)), gray = hex(mix(recipe.paper, SCENES[recipe.scene].sky, 0.72)), cm = 19.6 / size, soft = cm * 0.7, rows = Buffer.alloc((size * 3 + 1) * size), small = 0.36;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let x = (i + 0.5 - size / 2) * cm, y = (size / 2 - j - 0.5) * cm, k = soft, back = sky; const u = (x + 9.5) / small, v = (y + 9.6) / small, corner = u >= 0 && g.side(u, v) >= 0 && u * u + v * v < 9.4 * 9.4; if (corner) { x = u; y = v; k = soft / small; back = gray; }
    const [a, b] = g.tuck(x, y), t = Math.hypot(x, y) > 9.5 ? 0 : Math.max(0, Math.min(1, 0.5 - g.look(f, a, b) / (2 * k))), odd = !corner && Math.floor((((Math.atan2(x, y) / g.wide) % 2) + 2) % 2) === 1, front = odd ? shade : white;
    for (let c = 0; c < 3; c++) rows[j * (size * 3 + 1) + 1 + i * 3 + c] = Math.round(back[c] * (1 - t) + front[c] * t);
  }
  const chunk = (type, body) => { const b = Buffer.concat([Buffer.from(type), body]), out = Buffer.alloc(b.length + 8); out.writeUInt32BE(body.length); b.copy(out, 4); let crc = 0xffffffff; for (const v of b) { crc ^= v; for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1; } out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, b.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

// Writes <name>.html, and <name>.png if a picture is wanted, once it can be cut. Existing files are
// never replaced: the next snowflake with the same name gets a number.
export function saveFlake(input, folder, { withPicture = false } = {}) {
  const recipe = parseRecipe(input), report = judge(recipe);
  if (!report.works) return report;
  fs.mkdirSync(folder, { recursive: true });
  let base = path.join(folder, fileName(recipe.name));
  for (let i = 2, first = base; fs.existsSync(`${base}.html`) || fs.existsSync(`${base}.png`); i++) base = `${first}-${i}`;
  fs.writeFileSync(`${base}.html`, flakePage(recipe), { flag: "wx" });
  if (withPicture) fs.writeFileSync(`${base}.png`, snapshot(recipe), { flag: "wx" });
  return { ...report, html: `${base}.html`, ...(withPicture && { picture: `${base}.png` }) };
}
