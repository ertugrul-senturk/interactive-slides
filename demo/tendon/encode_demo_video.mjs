// H.264 MP4 from the frames `make_demo_video.py cut` writes, with Chrome's own encoder (WebCodecs), so nothing has
// to be installed. Every chapter starts on a key frame, so the slide can jump to it exactly.
//   node demo/tendon/encode_demo_video.mjs WORK [OUT.mp4] [quantizer]
// WORK/demo_frames/list.json: {fps, width, height, frames: [file per video frame], chapters: [first frame of each]}
import { createRequire } from "module";
import { pathToFileURL } from "url";
import fs from "fs";
import path from "path";

const require = createRequire(path.join(process.cwd(), "package.json"));
const puppeteer = require("puppeteer-core");
const [work, outArg, qArg] = process.argv.slice(2);
const dir = path.join(work, "demo_frames");
const list = JSON.parse(fs.readFileSync(path.join(dir, "list.json"), "utf8"));
const out = outArg || path.join(work, "demo.mp4");
const quantizer = Number(qArg || 30);
const keys = new Set(list.chapters);
for (let i = 0; i < list.frames.length; i += list.fps * 4) keys.add(i);    // and one every 4 s

const blank = path.join(work, "blank.html");
fs.writeFileSync(blank, "<!doctype html><title>encode</title>");
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage();
page.on("console", m => console.log("page:", m.text()));
await page.goto(pathToFileURL(blank).href);

const chunks = [];
let description = null;
await page.exposeFunction("frameBytes", i => fs.readFileSync(path.join(dir, list.frames[i])).toString("base64"));
await page.exposeFunction("putChunk", (b64, key, desc) => {
  chunks.push({ data: Buffer.from(b64, "base64"), key });
  if (desc && !description) description = Buffer.from(desc, "base64");
});

await page.evaluate(async (n, w, h, fps, keyList, q) => {
  const keys = new Set(keyList);
  const b64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
  const pending = [];
  const enc = new VideoEncoder({
    output: (chunk, meta) => {
      const u8 = new Uint8Array(chunk.byteLength); chunk.copyTo(u8);
      const d = meta && meta.decoderConfig && meta.decoderConfig.description;
      pending.push(window.putChunk(b64(u8), chunk.type === "key", d ? b64(new Uint8Array(d)) : null));
    },
    error: e => console.log("encoder error " + e),
  });
  enc.configure({ codec: "avc1.640028", width: w, height: h, framerate: fps, bitrateMode: "quantizer",
                  avc: { format: "avc" }, latencyMode: "quality" });
  let lastName = null, bitmap = null;
  for (let i = 0; i < n; i++) {
    const data = await window.frameBytes(i);
    const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    if (bitmap) bitmap.close();
    bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const frame = new VideoFrame(bitmap, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
    enc.encode(frame, { keyFrame: keys.has(i), avc: { quantizer: q } });
    frame.close();
    while (enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 5));
    if (i % 150 === 0) console.log("frame " + i + " of " + n);
  }
  await enc.flush();
  await Promise.all(pending);
}, list.frames.length, list.width, list.height, list.fps, [...keys], quantizer);
await browser.close();

// ---- a plain MP4 (moov before mdat), one track, constant frame rate
const u32 = v => { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0); return b; };
const u16 = v => { const b = Buffer.alloc(2); b.writeUInt16BE(v); return b; };
const box = (type, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(8 + body.length), Buffer.from(type, "latin1"), body]); };
const full = (type, version, flags, ...parts) => box(type, Buffer.from([version, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255]), ...parts);
const matrix = Buffer.concat([0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].map(u32));
const n = chunks.length, ts = list.fps * 1000, dur = n * 1000, ms = Math.round(n * 1000 / list.fps);
const W = list.width, H = list.height;
const sizes = chunks.map(c => c.data.length);
const syncs = chunks.map((c, i) => c.key ? i + 1 : 0).filter(Boolean);
const moovWith = offset => box("moov",
  full("mvhd", 0, 0, u32(0), u32(0), u32(1000), u32(ms), u32(0x00010000), u16(0x0100), Buffer.alloc(10), matrix, Buffer.alloc(24), u32(2)),
  box("trak",
    full("tkhd", 0, 3, u32(0), u32(0), u32(1), u32(0), u32(ms), Buffer.alloc(8), u16(0), u16(0), u16(0), u16(0), matrix, u32(W << 16), u32(H << 16)),
    box("mdia",
      full("mdhd", 0, 0, u32(0), u32(0), u32(ts), u32(dur), u16(0x55c4), u16(0)),
      full("hdlr", 0, 0, u32(0), Buffer.from("vide"), Buffer.alloc(12), Buffer.from("VideoHandler\0")),
      box("minf",
        full("vmhd", 0, 1, Buffer.alloc(8)),
        box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))),
        box("stbl",
          full("stsd", 0, 0, u32(1), box("avc1", Buffer.alloc(6), u16(1), Buffer.alloc(16), u16(W), u16(H),
            u32(0x00480000), u32(0x00480000), u32(0), u16(1), Buffer.alloc(32), u16(0x18), u16(0xffff), box("avcC", description))),
          full("stts", 0, 0, u32(1), u32(n), u32(1000)),
          full("stss", 0, 0, u32(syncs.length), ...syncs.map(u32)),
          full("stsc", 0, 0, u32(1), u32(1), u32(n), u32(1)),
          full("stsz", 0, 0, u32(0), u32(n), ...sizes.map(u32)),
          full("stco", 0, 0, u32(1), u32(offset)))))));
const ftyp = box("ftyp", Buffer.from("isom"), u32(512), Buffer.from("isomiso2avc1mp41"));
const mdatSize = 8 + sizes.reduce((a, b) => a + b, 0);
const moov = moovWith(ftyp.length + moovWith(0).length + 8);
fs.writeFileSync(out, Buffer.concat([ftyp, moov, u32(mdatSize), Buffer.from("mdat"), ...chunks.map(c => c.data)]));
console.log(`${out}: ${n} frames, ${(fs.statSync(out).size / 1e6).toFixed(2)} MB, ${syncs.length} key frames`);
