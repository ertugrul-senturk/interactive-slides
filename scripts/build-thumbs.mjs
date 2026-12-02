// Takes a picture of each deck's title slide for the index page: public/decks/<deck>.jpg.
// (The small pictures in the viewer's slide list need no build step: the viewer makes them
// from the open deck, see app/view/[file]/viewer.tsx.)
//
// Usage: npm run thumbs               (all decks)
//        npm run thumbs -- some-deck.html
// Set CHROME_PATH if Chrome/Edge is not in a standard location.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const DECKS_DIR = path.join(process.cwd(), "public", "decks");

function browserPath() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  const found = candidates.find((p) => p && fs.existsSync(p));
  if (!found) throw new Error("No Chrome or Edge found. Set CHROME_PATH.");
  return found;
}

const only = process.argv.slice(2).filter((a) => a.endsWith(".html"));
const files = fs.readdirSync(DECKS_DIR).filter((f) => f.toLowerCase().endsWith(".html") && (!only.length || only.includes(f)));

const browser = await puppeteer.launch({ executablePath: browserPath(), headless: true });
for (const file of files) {
  const src = path.join(DECKS_DIR, file);
  const page = await browser.newPage();
  // a 1280×720 picture, shown at about 300 px wide, so it stays sharp on high-density screens
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.goto(pathToFileURL(src).href + "#1", { waitUntil: "load" });
  await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 500));
  const dest = src.replace(/\.html$/i, ".jpg");
  await page.screenshot({ path: dest, type: "jpeg", quality: 86 });

  await page.close();
  console.log(`${file} → ${path.basename(dest)}`);
}
await browser.close();
