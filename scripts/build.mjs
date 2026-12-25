// Joins the source modules into one HTML file that works offline, and refreshes the agent skill.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE, EXAMPLE } from "../src/core/prompt.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ORDER = ["dogs", "cats", "spooky", "cake", "goal", "gran", "blank"];
const virtual = { "src/web/examples.js": `export const EXAMPLES = {${ORDER.filter((k) => fs.existsSync(path.join(root, `examples/${k}.json`))).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(JSON.parse(read(`examples/${k}.json`)))}`).join(",\n")}};` };

// Every module becomes a function that returns its exports, so names never clash.
function bundle(entry) {
  const ids = new Map(), out = [];
  const visit = (file) => {
    if (ids.has(file)) return ids.get(file);
    const id = `m${ids.size}`; ids.set(file, id);
    const names = [];
    let code = (virtual[file] ?? read(file)).replace(/^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?[ \t]*$/gm, (_, list, from) =>
      `const {${list.replace(/\s+as\s+/g, ": ")}} = ${visit(path.posix.join(path.posix.dirname(file), from))};`);
    if (/^import /m.test(code)) throw new Error(`unsupported import in ${file}`);
    code = code.replace(/^export\s+(const|let|class|async function|function\*?)\s+([\w$]+)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s+let /m.test(virtual[file] ?? read(file))) throw new Error(`"export let" would be frozen at its first value in ${file}`);
    if (/^export /m.test(code) || /^(const|let) [\w$]+ = [^;{(\n]*, [\w$]+ = /m.test(code.split("\n").filter((l) => names.some((n) => l.startsWith(`const ${n} =`))).join("\n"))) throw new Error(`unsupported export in ${file}`);
    out.push(`// ${file}\nconst ${id} = await (async () => {\n${code}\nreturn { ${names.join(", ")} };\n})();`);
    return id;
  };
  visit(entry);
  return out.join("\n");
}

// The name, cut out of paper by hand: corners only, like real scissors make. Holes are wound the same way and filled even-odd.
const LETTERS = { s: [46, "38,38 8,34 4,58 26,66 24,76 4,72 2,90 36,92 42,66 20,58 22,50 37,53"], n: [49, "0,36 14,34 17,42 28,33 42,37 44,91 29,90 28,54 17,56 15,90 1,91"], i: [23, "2,36 17,35 16,91 1,90", "9,8 19,18 10,28 1,19"], p: [48, "0,36 14,34 16,41 30,33 44,44 43,78 29,92 16,87 17,117 1,115", "17,52 28,49 30,74 17,76"], f: [39, "10,91 11,50 2,49 4,37 11,36 13,14 26,3 38,8 35,20 27,18 26,36 36,37 34,50 26,50 25,90"], l: [22, "2,5 17,3 16,91 1,90"], a: [49, "4,40 28,33 42,42 44,91 30,90 29,84 14,93 1,80 5,63 28,58 27,49 6,53", "28,68 17,71 16,79 28,76"], k: [48, "1,5 16,3 16,54 29,35 45,37 29,60 46,90 29,91 16,68 15,91 1,90"], e: [44, "22,33 40,41 43,68 17,69 20,79 41,74 40,88 18,93 3,80 2,47", "16,57 29,56 27,46 18,47"] };
let across = 0; const logo = `<svg viewBox="0 0 370 118" fill="#16241f" fill-rule="evenodd" aria-hidden="true">${[..."snipflake"].map((c) => { const [w, ...l] = LETTERS[c], s = `<path transform="translate(${across})" d="${l.map((p) => `M${p.replace(/ /g, "L")}Z`).join("")}"/>`; across += w; return s; }).join("")}</svg>`;
const script = bundle("src/web/app.js").replace(/<\/script/gi, "<\\/script");
const html = read("src/web/index.html").replace("<!--LOGO-->", () => logo).replace("/*STYLE*/", () => read("src/web/style.css")).replace("/*SCRIPT*/", () => script);
const skill = `---
name: snipflake
description: Design a paper snowflake with pictures hidden in it (pets, dragons, footballers, a birthday cake), checked so that it stays in one piece, ready to print, fold and cut. Use when someone asks for a paper snowflake, a kirigami or cut-paper decoration, or a window decoration for winter, Christmas, Halloween, a birthday or a team.
license: MIT
---

# snipflake

You draw a few silhouettes and say where they go, in a JSON recipe. The snipflake program folds, mirrors, keeps everything in one piece, and makes a page to watch and print. Don't try to work out the whole snowflake yourself.

## Steps

1. Write the recipe to a file such as \`flake.json\`, following the guide below.
2. Run \`node <snipflake folder>/bin/snipflake.mjs make flake.json --picture\`. The snipflake folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With \`--picture\` it also saves a PNG of the open snowflake. Look at it if you can. Would a stranger recognise every figure? If not, make the outline clearer.
5. Give the user the HTML page. Tell them to print it at 100% on ordinary thin paper, and that scissors are sharp.

## Recipe guide

${GUIDE}

## Example

\`\`\`json
${EXAMPLE}
\`\`\`
`;
const front = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>snipflake: hide any picture in a paper snowflake</title>
<meta property="og:title" content="There are eight sausage dogs in this snowflake">
<meta property="og:description" content="Snip it, unfold it, then print your own. Free, works with any chatbot.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://ravistakumar.github.io/snipflake/docs/page.png">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace("snipflake.html" + location.hash)</script>
<a href="snipflake.html">Open snipflake</a>
</html>
`;
const files = { "snipflake.html": html, "index.html": front, "skills/snipflake/SKILL.md": skill };
let stale = 0;
for (const [f, body] of Object.entries(files)) {
  const old = fs.existsSync(path.join(root, f)) ? read(f) : null;
  if (process.argv.includes("--check")) { if (old !== body) { console.error(`${f} is out of date. Run: npm run build`); stale = 1; } }
  else { fs.writeFileSync(path.join(root, f), body); console.log(`${f}  ${(body.length / 1024).toFixed(0)} KB`); }
}
process.exitCode = stale;
