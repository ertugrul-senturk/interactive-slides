// Walks the whole deck with the right arrow key and saves every state: NN-<id>-<step>.png. Then walks back and
// checks that arriving from the right lands on each slide's last step. Run from the slides-site root.
import { createRequire } from "module";
import { pathToFileURL } from "url";
import fs from "fs";
import path from "path";
const ROOT = process.cwd();
const require = createRequire(path.join(ROOT, "package.json"));
const puppeteer = require("puppeteer-core");
const [deck, out] = process.argv.slice(2);
const url = pathToFileURL(path.join(ROOT, "public", "decks", deck)).href;
fs.mkdirSync(out, { recursive: true });
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(p => fs.existsSync(p));
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", e => errors.push(String(e)));
page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(url + "#1", { waitUntil: "networkidle0" });
await page.evaluate(() => document.fonts.ready);
const state = () => page.evaluate(() => { const s = document.querySelector(".slide.active"), all = [...document.querySelectorAll(".slide")];
  const ind = s.querySelector(".stepi"); const leak = [...document.querySelectorAll(".slide:not(.active) *")].filter(e => getComputedStyle(e).visibility === "visible").length;
  // text that is cut off or runs out of the slide
  const over = [...s.querySelectorAll("*")].filter(e => { const r = e.getBoundingClientRect(), st = document.getElementById("stage").getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility === "visible" && (r.right > st.right + 1 || r.bottom > st.bottom + 1 || r.left < st.left - 1 || r.top < st.top - 1); }).length;
  return { id: s.id, n: all.indexOf(s) + 1, steps: +(s.dataset.steps || 0), ind: ind ? ind.textContent : "", leak, over, total: all.length }; });
const press = k => page.evaluate(k => dispatchEvent(new KeyboardEvent("keydown", { key: k })), k);
const seen = []; let last = "";
for (let guard = 0; guard < 200; guard++) {
  await new Promise(r => setTimeout(r, 450));
  const s = await state();
  const step = seen.filter(x => x.id === s.id).length;
  const f = `${String(s.n).padStart(2, "0")}-${s.id}-${step}.png`;
  await page.screenshot({ path: path.join(out, f) });
  seen.push({ ...s, step, f });
  const key = s.id + ":" + step + ":" + s.ind;
  if (s.n === s.total && step >= s.steps) break;
  await press("ArrowRight");
}
const report = [];
const byId = {}; for (const s of seen) (byId[s.id] ||= []).push(s);
for (const [id, list] of Object.entries(byId)) {
  const s = list[0]; const flags = [];
  if (list.length !== s.steps + 1) flags.push(`states seen ${list.length}, data-steps says ${s.steps + 1}`);
  if (list.some(x => x.leak)) flags.push("something of a hidden slide is visible");
  if (list.some(x => x.over)) flags.push(`${Math.max(...list.map(x => x.over))} element(s) reach outside the slide`);
  report.push(`${String(s.n).padStart(2)} ${id.padEnd(14)} ${list.length} state(s) ${flags.join("; ")}`);
}
// backwards: from the last slide, each ArrowLeft into a slide must land on its last step
let back = [];
for (let guard = 0; guard < 200; guard++) {
  const before = await state(); await press("ArrowLeft"); await new Promise(r => setTimeout(r, 120)); const after = await state();
  if (after.id !== before.id) { const want = after.steps ? `Step ${after.steps + 1} of ${after.steps + 1}` : ""; if (after.steps && !after.ind.includes(want)) back.push(`${after.id}: arrived on "${after.ind}", expected "${want}"`); }
  if (after.n === 1 && after.id === before.id) break;
}
console.log(report.join("\n"));
console.log("states in all:", seen.length);
console.log(back.length ? "BACKWARD PROBLEMS:\n" + back.join("\n") : "backward: every stepped slide is entered on its last step (where it shows a step indicator)");
const real = errors.filter(e => !/CORS|ERR_FAILED|Failed to fetch/.test(e));
console.log(real.length ? "PAGE ERRORS:\n" + [...new Set(real)].join("\n") : "no page errors");
await browser.close();
