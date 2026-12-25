// A small MCP server over standard input and output: one JSON message per line.
// It speaks the stateless 2026-07-28 revision and the older ones that start with "initialize".
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { parseRecipe, RecipeError } from "./core/recipe.js";
import { GUIDE, EXAMPLE } from "./core/prompt.js";
import { saveFlake, snapshot, version } from "./node.js";

const MODERN = ["2026-07-28"], LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const KEY = "io.modelcontextprotocol/";
const serverInfo = { name: "snipflake", version };
const instructions = "Hides pictures in paper snowflakes that people print, fold and cut, and makes sure that they stay in one piece. Call flake_guide once to learn the recipe format, write a recipe, then call make_flake. It returns a picture of the open snowflake: look at it, and improve the recipe if a figure is hard to recognise.";
const DAY = 86400000;

export const TOOLS = [
  {
    name: "flake_guide", title: "How to design a snowflake",
    description: "Returns the recipe format for make_flake, with an example. Read it before writing the first recipe.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "make_flake", title: "Make a paper snowflake",
    description: "Folds and mirrors the design, connects loose bits, checks that the paper stays in one piece and can be cut with scissors, and saves an HTML page to watch and print. Returns the file path and a picture of the open snowflake, or what has to change. Never replaces an existing file.",
    inputSchema: {
      type: "object",
      properties: {
        recipe: { type: "object", description: "The recipe: { name, line, folds, scene, paper, body, lace, figures: [...] }. See flake_guide.", properties: { name: { type: "string" }, line: { type: "string" }, folds: { type: "number" }, scene: { type: "string" }, paper: { type: "string" }, body: { type: "object" }, lace: { type: "string" }, figures: { type: "array", items: { type: "object" } } } },
        folder: { type: "string", description: "Absolute path of the folder to save in. Default: a folder called snipflake in the user's home folder." },
      },
      required: ["recipe"], additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
];

const say = (text, isError = false) => ({ content: [{ type: "text", text }], isError });
const withPicture = (answer, recipe) => { answer.content.push({ type: "image", data: snapshot(parseRecipe(recipe)).toString("base64"), mimeType: "image/png" }); return answer; };
const list = (l) => l.map((x) => `- ${x}`).join("\n");
function call(name, args) {
  if (name === "flake_guide") return say(`${GUIDE}\n\nEXAMPLE\n${EXAMPLE}`);
  const folder = args?.folder ?? path.join(os.homedir(), "snipflake");
  if (/^[\\/]{2}/.test(folder)) return say('"folder" should be on this computer, not a network address.', true); // on Windows, opening one signs in to that server
  if (typeof folder !== "string" || !path.isAbsolute(folder)) return say('"folder" should be an absolute path.', true);
  try {
    const r = saveFlake(args?.recipe, folder);
    if (!r.works) return withPicture(say(`It can't be cut yet. Change the recipe and call make_flake again:\n${list(r.problems)}\nThis is how it looks now:`, true), args.recipe);
    return withPicture(say(`${r.name} is ready. It stays in one piece: ${r.layers} layers, ${r.cutting} cm of cutting, about ${r.minutes} minutes (${r.level}).${r.notes.length ? `\n${list(r.notes)}` : ""}\nPage to open and print: ${r.html}\nThis is how it opens, with the folded slice in the corner:`), args.recipe);
  } catch (e) {
    if (e instanceof RecipeError) return say(`The recipe has mistakes. Fix them and call make_flake again:\n${list(e.problems)}`, true);
    if (e.code) return say(`The page couldn't be saved in ${folder}: ${e.message}`, true);
    throw e;
  }
}

// Returns the reply to one message, or null when none is due.
export function handle(m) {
  const id = m?.id, fail = (code, message, data) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message, ...(data && { data }) } });
  if (!m || typeof m !== "object" || Array.isArray(m) || m.jsonrpc !== "2.0") return fail(-32600, "Invalid request");
  if (typeof m.method !== "string" || id === undefined) return null; // a notification, or a reply we never asked for
  const asked = m.params?._meta?.[`${KEY}protocolVersion`], modern = asked !== undefined || m.method === "server/discover";
  if (modern && !MODERN.includes(asked)) {
    return asked === undefined ? fail(-32602, `Missing _meta["${KEY}protocolVersion"]`) : fail(-32022, "Unsupported protocol version", { supported: [...MODERN, ...LEGACY], requested: asked });
  }
  if (modern && typeof m.params._meta[`${KEY}clientCapabilities`] !== "object") return fail(-32602, `Missing _meta["${KEY}clientCapabilities"]`);
  const reply = (result, cache) => ({ jsonrpc: "2.0", id, result: modern ? { resultType: "complete", ...result, ...(cache && { ttlMs: DAY, cacheScope: "public" }), _meta: { [`${KEY}serverInfo`]: serverInfo } } : result });
  switch (m.method) {
    case "server/discover": return reply({ supportedVersions: [...MODERN, ...LEGACY], capabilities: { tools: {} }, instructions }, true);
    case "initialize": return reply({ protocolVersion: LEGACY.includes(m.params?.protocolVersion) ? m.params.protocolVersion : LEGACY[0], capabilities: { tools: {} }, serverInfo, instructions });
    case "ping": return reply({});
    case "tools/list": return reply({ tools: TOOLS }, true);
    case "tools/call":
      if (!TOOLS.some((t) => t.name === m.params?.name)) return fail(-32602, `Unknown tool: ${m.params?.name}`);
      try { return reply(call(m.params.name, m.params.arguments)); } catch (e) { console.error(e); return fail(-32603, "snipflake failed on this recipe. Try a simpler one."); }
    default: return fail(-32601, `Unknown method: ${m.method}`);
  }
}

export function serve() {
  readline.createInterface({ input: process.stdin }).on("line", (line) => {
    if (!line.trim()) return;
    let message;
    try { message = JSON.parse(line); } catch { process.stdout.write('{"jsonrpc":"2.0","id":null,"error":{"code":-32700,"message":"Parse error"}}\n'); return; }
    const reply = handle(message);
    if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
  });
}
