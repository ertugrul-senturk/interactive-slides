"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Slide } from "@/lib/decks";

const OPEN_KEY = "viewer.slides";

// The small pictures in the slide list are photographs of the deck's own slides, taken in the
// browser when the deck opens: each slide as it looks when you arrive on it, at the first of its
// steps. A picture is a page without scripts that holds the deck's styles and the copy of one
// slide at 1280×720, shrunk to fit. Nothing is built beforehand, and a picture once taken stays
// as it is: stepping through a slide, playing with it or coming back to it does not change it.
const THUMB_CSS =
  "html,body{overflow:hidden!important}#stage{transform:none!important}" +
  "*,*::before,*::after{animation:none!important;transition:none!important}" +
  ".slide{visibility:visible!important;opacity:1!important}";

// How long the deck gets to finish drawing after it opens (a figure that waits for its data, a 3D
// model, a video's first frame). After that every picture is final.
const SETTLE_MS = 8000;

const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// The page of one small picture, still without its slide. It lives at this page's address, not
// next to the deck, so the addresses in the styles are made absolute. (A <base> would do that too,
// but it breaks the url(#…) references inside the drawings.)
function shellOf(doc: Document): string {
  const abs = (u: string) => { try { return new URL(u, doc.baseURI).href; } catch { return u; } };
  const styles = [...doc.querySelectorAll('link[rel~="stylesheet"], style')].map((e) => {
    if (e.tagName === "LINK") return `<link rel="stylesheet" href="${attr(abs(e.getAttribute("href") ?? ""))}">`;
    const media = e.getAttribute("media");
    const css = (e.textContent ?? "").replace(/url\(\s*(["']?)(?!data:|#)([^)"']+)\1\s*\)/gi, (_, _q, u) => `url("${abs(u)}")`);
    return `<style${media ? ` media="${attr(media)}"` : ""}>${css}</style>`;
  }).join("");
  const root = doc.documentElement;
  return `<!doctype html><html lang="${attr(root.lang)}" class="${attr(root.className)}"><head><meta charset="utf-8">${styles}` +
    `<style>${THUMB_CSS}</style></head><body class="${attr(doc.body.className)}"><div id="stage"></div></body></html>`;
}

// A photograph of one slide: an inert copy of its markup, and what each of its canvases showed,
// as an image address (a canvas has no markup to copy; null while nothing has been drawn on it).
type Shot = { page: HTMLTemplateElement; inks: (string | null)[] };

// Whether anything has been drawn on a canvas yet, judged from a 32×32 copy of it.
let probe: CanvasRenderingContext2D | null = null;
function drawn(c: HTMLCanvasElement): boolean {
  try {
    if (!probe) {
      const p = document.createElement("canvas");
      p.width = p.height = 32;
      probe = p.getContext("2d", { willReadFrequently: true });
    }
    if (!probe) return true;
    probe.clearRect(0, 0, 32, 32);
    probe.drawImage(c, 0, 0, 32, 32);
    const d = probe.getImageData(0, 0, 32, 32).data;
    for (let i = 3; i < d.length; i += 4) if (d[i]) return true;
    return false;
  } catch { return true; }
}

// What a canvas shows now, as an image at most 640 px wide; null while it is empty (unless `even` then).
function inkOf(c: HTMLCanvasElement, even = false): string | null {
  try {
    if (!c.width || !c.height || (!even && !drawn(c))) return null;
    const k = Math.min(1, 640 / c.width), ink = document.createElement("canvas");
    ink.width = Math.max(1, Math.round(c.width * k)); ink.height = Math.max(1, Math.round(c.height * k));
    ink.getContext("2d")!.drawImage(c, 0, 0, ink.width, ink.height);
    return ink.toDataURL("image/webp", 0.85);              // a browser that cannot write WebP gives PNG instead
  } catch { return null; }
}

// Photograph one slide of the deck. `before` is its earlier photograph: a canvas is pictured only
// once, as soon as something is drawn on it, so those pictures are kept.
function shoot(src: HTMLElement, before?: Shot): Shot {
  const base = src.ownerDocument.baseURI;
  const inks = [...src.querySelectorAll("canvas")].map((c, i) => before?.inks[i] ?? inkOf(c));
  // a template is inert: nothing in it loads or runs, so no picture is fetched from a wrong address
  const page = document.createElement("template");
  page.innerHTML = src.outerHTML;
  const copy = page.content.firstElementChild;
  if (!copy) return { page, inks };
  const pairs = <T extends Element>(sel: string) => {
    const mine = copy.querySelectorAll<T>(sel);
    return [...src.querySelectorAll<T>(sel)].flatMap((e, i) => (mine[i] ? [[e, mine[i]] as const] : []));
  };

  // a video shows the frame it is on, and does not load or play a second time
  for (const [v, m] of pairs<HTMLVideoElement>("video")) {
    m.removeAttribute("autoplay");
    m.setAttribute("preload", "metadata");
    try {
      if (v.readyState < 2 || !v.videoWidth) continue;
      const c = document.createElement("canvas"), k = Math.min(1, 640 / v.videoWidth);
      c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
      c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
      m.setAttribute("poster", c.toDataURL("image/jpeg", 0.7));
      m.setAttribute("preload", "none");
    } catch {}
  }
  // sliders, checkboxes and menus keep the value the deck gave them
  for (const [e, m] of pairs<HTMLInputElement>("input, select, textarea")) {
    try {
      if (e.type === "checkbox" || e.type === "radio") m.checked = e.checked;
      else if (e.type !== "file") m.value = e.value;
    } catch {}
  }
  // the small page lives at this page's address, not next to the deck
  const abs = (e: Element, a: string) => {
    const v = e.getAttribute(a);
    if (!v || /^(data:|blob:|#)/i.test(v)) return;
    try { e.setAttribute(a, new URL(v, base).href); } catch {}
  };
  copy.querySelectorAll("[src]").forEach((e) => abs(e, "src"));
  copy.querySelectorAll("[poster]").forEach((e) => abs(e, "poster"));
  copy.querySelectorAll("image, use").forEach((e) => { abs(e, "href"); abs(e, "xlink:href"); });

  copy.classList.add("active");
  // the first of the slide's steps, as the deck shows it on arrival: what a later step adds is hidden
  copy.querySelectorAll("[data-step]").forEach((e) => e.classList.toggle("pre", Number(e.getAttribute("data-step")) > 0));
  copy.querySelectorAll("script, aside.notes").forEach((e) => e.remove());
  return { page, inks };
}

// Put a photograph into its small page.
function paintThumb(shot: Shot, frame: HTMLIFrameElement) {
  const doc = frame.contentDocument, stage = doc?.getElementById("stage");
  if (!doc || !stage) return;                               // the small page has not loaded yet; it paints on load
  stage.replaceChildren(doc.importNode(shot.page.content, true));
  // a page without scripts shows nothing of what is on a canvas, so its picture goes behind it
  stage.querySelectorAll("canvas").forEach((m, i) => {
    const ink = shot.inks[i];
    if (!ink) return;
    m.style.backgroundImage = `url("${ink}")`;
    m.style.backgroundSize = "100% 100%";
    m.style.backgroundRepeat = "no-repeat";
    m.style.backgroundOrigin = "content-box";
  });
  frame.dataset.ready = "1";
}

// The page around the deck: the bar (links passed in as children), a PowerPoint-style slide list
// on the left that can be shown or hidden, and the deck itself. Fullscreen shows only the deck.
export default function Viewer({ href, title, slides, children }: { href: string; title: string; slides: Slide[]; children: ReactNode }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState(true);
  const [cur, setCur] = useState(0);
  // the key handlers are attached once, so they read the latest values through refs
  const curRef = useRef(0), openRef = useRef(true);
  curRef.current = cur; openRef.current = open;
  // for the small pictures: the photograph of every slide, the page each picture starts from (new
  // on every load of the deck), the pictures' frames, and which pictures have come near the
  // visible part of the list
  const shots = useRef<Shot[]>([]);
  const thumbs = useRef<(HTMLIFrameElement | null)[]>([]);
  const [shell, setShell] = useState<{ html: string; ver: number } | null>(null);
  const [seen, setSeen] = useState<boolean[]>([]);
  // called just before this page moves the deck to another slide
  const touch = useRef(() => {});

  function paint(k: number) {
    const s = shots.current[k], f = thumbs.current[k];
    if (s && f) paintThumb(s, f);
  }

  // remember whether the list was open; on a narrow screen it starts hidden
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(OPEN_KEY); } catch {}
    setOpen(saved ? saved === "1" : innerWidth > 900);
  }, []);

  // Give the deck keyboard focus right away, so the arrow keys work without a first click,
  // follow the deck's current slide by watching which slide has the class "active",
  // and photograph every slide for the list.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let stop = () => {};                                    // ends what the last load of the deck started
    const attach = () => {
      el.contentWindow?.focus();
      stop();
      const doc = el.contentDocument, win = el.contentWindow;
      if (!doc?.body || !win) return;
      const all = [...doc.querySelectorAll<HTMLElement>(".slide")];
      const at = new Map(all.map((s, k) => [s as Element, k] as const));
      shots.current = all.map((s) => shoot(s));
      setShell((old) => ({ html: shellOf(doc), ver: (old?.ver ?? 0) + 1 }));

      // A deck may still be drawing when it opens. So while a slide is untouched (the user has not
      // arrived on it, nor pressed a key or the mouse while it was shown), a change in it is the
      // deck finishing it, and it is photographed again. Once touched, and for every slide
      // SETTLE_MS after the deck opened, its picture is final.
      const fresh = new Set(all.keys());
      const stale = new Set<number>();
      let timer = 0, since = 0, was = -1;
      const flush = () => {
        clearTimeout(timer); timer = 0;
        stale.forEach((k) => { if (fresh.has(k)) { shots.current[k] = shoot(all[k], shots.current[k]); paint(k); } });
        stale.clear();
      };
      // photographed again once the slide has been quiet for a moment, at the latest after 1.5 s
      const later = () => {
        const now = performance.now();
        if (!timer) since = now;
        clearTimeout(timer);
        timer = window.setTimeout(flush, Math.max(0, Math.min(300, since + 1500 - now)));
      };
      const fix = (k: number) => { fresh.delete(k); stale.delete(k); };
      // runs before the deck acts on the key or click, so what the deck drew by itself is still taken
      const touched = () => { if (fresh.size) { flush(); fix(was); } };
      const sync = () => {
        const k = all.findIndex((s) => s.classList.contains("active"));
        if (k < 0) return;
        if (was >= 0 && k !== was) { fix(was); fix(k); }    // arriving changes a slide: its picture is from before
        was = k;
        setCur(k);
      };
      const watch = new MutationObserver((records) => {
        let moved = false;
        for (const r of records) {
          const t = r.target;
          if (r.attributeName === "class" && at.has(t as Element)) { moved = true; continue; }
          if (!fresh.size) continue;
          const e = (t.nodeType === 1 ? t : t.parentNode) as Element | null;
          const s = e?.closest?.(".slide");
          const k = s ? at.get(s) : undefined;
          if (k !== undefined && fresh.has(k)) stale.add(k);
        }
        if (moved) sync();
        if (stale.size) later();
      });
      all.forEach((s) => watch.observe(s, { attributes: true, childList: true, characterData: true, subtree: true }));
      sync();
      // a video's first frame arrives without any change to the markup
      all.forEach((s, k) => s.querySelectorAll("video").forEach((v) =>
        v.addEventListener("loadeddata", () => { if (fresh.has(k)) { stale.add(k); later(); } }, { once: true })));
      // so does drawing on a canvas: an empty one is looked at again until it has its picture
      let empty = all.flatMap((s, k) => [...s.querySelectorAll("canvas")].flatMap((c, i) => (shots.current[k].inks[i] ? [] : [[k, i, c] as const])));
      const look = (even: boolean) => {
        empty = empty.filter(([k, i, c]) => {
          const shot = shots.current[k], ink = shot.inks[i] ?? inkOf(c, even);
          if (!ink) return true;
          if (!shot.inks[i]) { shot.inks[i] = ink; paint(k); }
          return false;
        });
      };
      const looking = window.setInterval(() => look(false), 500);
      const INPUT = ["keydown", "pointerdown", "wheel", "touchstart"];
      INPUT.forEach((n) => win.addEventListener(n, touched, { capture: true, passive: true }));
      touch.current = touched;
      // from here on the pictures are final, and only the current slide is followed
      const settle = window.setTimeout(() => {
        flush(); look(true); fresh.clear(); clearInterval(looking);
        watch.disconnect();
        all.forEach((s) => watch.observe(s, { attributes: true, attributeFilter: ["class"] }));
      }, SETTLE_MS);
      // with the slide list open, up and down move a whole slide, as in PowerPoint's slide pane
      win.addEventListener("keydown", upDown, true);
      stop = () => {
        watch.disconnect(); clearTimeout(timer); clearTimeout(settle); clearInterval(looking);
        touch.current = () => {};
        INPUT.forEach((n) => win.removeEventListener(n, touched, true));
        win.removeEventListener("keydown", upDown, true);
      };
    };
    if (el.contentDocument?.readyState === "complete") attach();
    el.addEventListener("load", attach);
    addEventListener("keydown", upDown, true);
    return () => {
      el.removeEventListener("load", attach); stop();
      removeEventListener("keydown", upDown, true);
    };
  }, []);

  // A small picture is only made once it comes near the visible part of the list (never while
  // the list is hidden), and the list's width sets how far the 1280 px wide pages are shrunk.
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).map((e) => { io.unobserve(e.target); return Number((e.target as HTMLElement).dataset.k); });
      if (hit.length) setSeen((old) => { const next = old.slice(); hit.forEach((k) => { next[k] = true; }); return next; });
    }, { root: box, rootMargin: "300px 0px" });
    [...box.children].forEach((li) => io.observe(li));
    const fit = () => {
      const w = box.querySelector<HTMLElement>(".thumbpic")?.clientWidth;
      if (w) box.style.setProperty("--thumb-scale", String(w / 1280));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    fit();
    return () => { io.disconnect(); ro.disconnect(); };
  }, [slides.length]);

  function upDown(e: KeyboardEvent) {
    if (!openRef.current || (e.key !== "ArrowUp" && e.key !== "ArrowDown") || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement | null;
    if (t?.closest?.("input, textarea, select, [contenteditable]")) return;
    e.preventDefault(); e.stopPropagation();
    const k = curRef.current + (e.key === "ArrowDown" ? 1 : -1);
    if (k >= 0 && k < slides.length) go(k);
  }

  // keep the current slide in view in the list, without moving the page
  useEffect(() => {
    const box = list.current;
    const item = box?.children[cur] as HTMLElement | undefined;
    if (!open || !box || !item) return;
    const top = item.offsetTop - box.offsetTop, bottom = top + item.offsetHeight;
    if (top < box.scrollTop + 8) box.scrollTop = top - 8;
    else if (bottom > box.scrollTop + box.clientHeight - 8) box.scrollTop = bottom - box.clientHeight + 8;
  }, [cur, open]);

  function toggle() {
    const next = !open;
    setOpen(next);
    try { localStorage.setItem(OPEN_KEY, next ? "1" : "0"); } catch {}
    frame.current?.contentWindow?.focus();
  }

  // the decks read the slide number from the address (#3) and follow it when it changes
  function go(k: number) {
    const win = frame.current?.contentWindow;
    if (!win) return;
    touch.current();
    setCur(k);
    // an absolute address: a relative one would resolve against this page, not the deck
    const url = new URL(win.location.href);
    url.hash = String(k + 1);
    win.location.replace(url.href);
    win.focus();
  }

  function fullscreen() {
    const el = frame.current;
    if (!el) return;
    el.requestFullscreen?.();
    el.contentWindow?.focus();
  }

  return (
    <div className="viewer">
      <header className="bar">
        {children}
        <span className="barbtns">
          <button type="button" className="fs" aria-pressed={open} aria-controls="slidelist" onClick={toggle}
            title={open ? "Hide the slide list" : "Show the slide list"}>Slides</button>
          <button type="button" className="fs" onClick={fullscreen}>Fullscreen</button>
        </span>
      </header>
      <div className="viewbody">
        <ol id="slidelist" ref={list} className="slidelist" hidden={!open} aria-label="Slides">
          {slides.map((s, k) => (
            <li key={k} data-k={k}>
              <button type="button" className="thumb" aria-current={k === cur ? "true" : undefined} onClick={() => go(k)} title={s.title}>
                <span className="thumbnum">{k + 1}</span>
                <span className="thumbpic">
                  {/* the title shows until the picture is painted over it */}
                  <span className="thumbtext">{s.title}</span>
                  {shell && seen[k] && (
                    <iframe key={shell.ver} ref={(f) => { thumbs.current[k] = f; }} srcDoc={shell.html} sandbox="allow-same-origin"
                      tabIndex={-1} aria-hidden="true" inert onLoad={() => paint(k)} />
                  )}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <iframe id="deck" ref={frame} className="frame" src={href} title={title} allowFullScreen />
      </div>
    </div>
  );
}
