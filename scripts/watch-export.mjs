// Keeps the PDF and PowerPoint of every deck up to date while you work.
//
//   npm run watch              (PDF and PowerPoint)
//   npm run watch -- --no-pdf  (PowerPoint only)
//   npm run watch -- --now     (also export every deck once at start)
//
// What it watches:
//   public/decks/<deck>.html          saved            -> export that deck
//   scripts/pptx-prep/<deck>.js|.mjs  saved            -> export that deck
//   demo/<name>/build/...             any piece saved  -> run its assemble.py, which rewrites the deck HTML,
//                                                         which then triggers the export above
// Saves are gathered for a moment before anything runs, and only one export runs at a time. A deck changed
// during its own export is exported again right after.

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = process.cwd();
const DECKS = path.join(ROOT, "public", "decks");
const PREP = path.join(ROOT, "scripts", "pptx-prep");
const DEMO = path.join(ROOT, "demo");
const WAIT_MS = 1500;

const args = process.argv.slice(2);
const exportFlags = args.filter((a) => a === "--no-pdf");

const stamp = () => new Date().toLocaleTimeString();
const log = (msg) => console.log(`[${stamp()}] ${msg}`);

function run(cmd, cmdArgs, cwd = ROOT) {
  return new Promise((resolve) => {
    const child = spawn(cmd, cmdArgs, { cwd, stdio: "inherit" });
    child.on("close", (code) => resolve(code === 0));
    child.on("error", (e) => { log(`could not start ${cmd}: ${e.message}`); resolve(false); });
  });
}

// ---- exports: one at a time, a waiting set of decks behind it
const waiting = new Set();
let busy = false;

async function drain() {
  if (busy) return;
  busy = true;
  while (waiting.size) {
    const deck = waiting.values().next().value;
    waiting.delete(deck);
    log(`exporting ${deck} ...`);
    const t0 = Date.now();
    const ok = await run(process.execPath, [path.join("scripts", "build-pptx.mjs"), deck, ...exportFlags]);
    log(ok ? `${deck} done in ${((Date.now() - t0) / 1000).toFixed(0)} s` : `${deck} export FAILED (see above)`);
  }
  busy = false;
}

// ---- gather saves for a moment: editors often write a file several times
const timers = new Map();
function later(key, fn) {
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => { timers.delete(key); fn(); }, WAIT_MS));
}

const wantExport = (deck) => later(`export:${deck}`, () => { waiting.add(deck); drain(); });

// ---- public/decks/*.html
fs.watch(DECKS, (_event, name) => {
  if (!name || !/\.html$/i.test(name) || /\.tmp/i.test(name)) return;
  if (!fs.existsSync(path.join(DECKS, name))) return;
  wantExport(name);
});

// ---- scripts/pptx-prep/<deck>.js
if (fs.existsSync(PREP)) fs.watch(PREP, (_event, name) => {
  if (!name) return;
  const deck = name.replace(/\.m?js$/i, ".html");
  if (deck !== name && fs.existsSync(path.join(DECKS, deck))) wantExport(deck);
});

// ---- demo/<name>/build: decks built from pieces
const SKIP = /(^|[\\/])(parts\.bak[^\\/]*|__pycache__)([\\/]|$)|\.(md|txt\.bak|tmp|pyc)$|~$/i;
const builds = fs.existsSync(DEMO)
  ? fs.readdirSync(DEMO).map((d) => path.join(DEMO, d, "build")).filter((b) => fs.existsSync(path.join(b, "assemble.py")))
  : [];
for (const build of builds) {
  fs.watch(build, { recursive: true }, (_event, name) => {
    if (!name || SKIP.test(name)) return;
    later(`assemble:${build}`, async () => {
      log(`${path.relative(ROOT, build)} changed (${name}), assembling ...`);
      if (!(await run("python", [path.join(build, "assemble.py")]))) log("assemble FAILED (see above)");
      // the new HTML lands in public/decks and starts the export from there
    });
  });
}

log(`watching public/decks, scripts/pptx-prep${builds.map((b) => ", " + path.relative(ROOT, b)).join("")}`);
log(`PDF ${exportFlags.includes("--no-pdf") ? "off" : "on"}. Ctrl+C to stop.`);

if (args.includes("--now")) {
  fs.readdirSync(DECKS).filter((f) => /\.html$/i.test(f)).forEach((f) => waiting.add(f));
  drain();
}
