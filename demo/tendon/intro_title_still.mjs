// A still of the ring finger's 3D model for the title slide (element #title-3d), drawn by group D's
// public/decks/2026-12-tendon/app/model3d.js from the app's reconstruction (finger3d.js), at 2x.
//   node demo/tendon/intro_title_still.mjs      (from the slides-site root; needs puppeteer-core and Chrome/Edge)
import { createRequire } from "module";
import { pathToFileURL } from "url";
import fs from "fs";
import path from "path";
import os from "os";

const ROOT = process.cwd();
const require = createRequire(path.join(ROOT, "package.json"));
const puppeteer = require("puppeteer-core");
const APP = path.join(ROOT, "public", "decks", "2026-12-tendon", "app");
const OUT = path.join(ROOT, "public", "decks", "2026-12-tendon", "intro", "title-3d.png");
const W = 520, H = 300;
const html = `<!doctype html><html><head><style>
:root{--paper:#FBFAF7;--ink:#1B1E22;--ink-2:#474D54;--ink-3:#777E86;--rule:#DAD6CD;
--s-prox:#4d95dd;--s-prox-line:#2f6fb0;--s-mid:#32a12b;--s-mid-line:#23771f;--s-dist:#ffaab9;--s-dist-line:#d9788c;
--s-fdp:#399e92;--s-fdp-line:#26756b;--s-fds:#ffe42d;--s-fds-line:#b89f00}
html,body{margin:0;background:#FBFAF7;font-family:"Source Sans 3","Segoe UI",sans-serif}</style>
<script src="${pathToFileURL(path.join(APP, "finger3d.js")).href}"></script>
<script src="${pathToFileURL(path.join(APP, "model3d.js")).href}"></script></head>
<body><canvas id="c" width="${W}" height="${H}"></canvas>
<script>window.M = tendonModel(document.getElementById('c'), { width: ${W}, height: ${H}, spin: false, drag: false, scale: true, fill: 0.98, yaw: -0.8, pitch: 0.55 }); M.draw();</script>
</body></html>`;
const tmp = path.join(os.tmpdir(), "tendon-title-still.html");
fs.writeFileSync(tmp, html);
const chrome = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(p => p && fs.existsSync(p));
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--allow-file-access-from-files"] });
const page = await browser.newPage();
page.on("pageerror", e => console.log("page error:", String(e)));
await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(tmp).href, { waitUntil: "networkidle0" });
await new Promise(r => setTimeout(r, 400));
await (await page.$("#c")).screenshot({ path: OUT });
console.log(OUT);
await browser.close();
