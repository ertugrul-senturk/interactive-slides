"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Slide } from "@/lib/decks";

const OPEN_KEY = "viewer.slides";

// The small pictures in the slide list are made from the deck itself, in the browser: each one is
// a page without scripts that holds the deck's styles and a copy of one slide at 1280×720, shrunk
// to fit. So they always match the deck, and follow a slide when it changes; nothing is built
// beforehand.
const THUMB_CSS =
  "html,body{overflow:hidden!important}#stage{transform:none!important}" +
  "*,*::before,*::after{animation:none!important;transition:none!important}" +
  ".slide{visibility:visible!important;opacity:1!important}";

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

type Canvases = (readonly [HTMLCanvasElement, HTMLCanvasElement])[];   // the deck's canvas, its copy

// A canvas has no markup to copy, so its pixels are drawn across.
function ink(canvases: Canvases) {
  for (const [c, m] of canvases) {
    try {
      if (m.width !== c.width || m.height !== c.height) { m.width = c.width; m.height = c.height; }
      const g = m.getContext("2d")!;
      g.clearRect(0, 0, m.width, m.height);
      g.drawImage(c, 0, 0);
    } catch {}
  }
}

// Copy one slide of the deck into its small page, as the slide looks right now.
// Gives back the slide's canvases with their copies, so the pixels can be drawn across again later.
function paintThumb(src: HTMLElement, frame: HTMLIFrameElement): Canvases {
  const doc = frame.contentDocument, stage = doc?.getElementById("stage");
  if (!doc || !stage) return [];                            // the small page has not loaded yet; it paints on load
  const base = src.ownerDocument.baseURI;
  // parsed inside a template, where no picture starts loading before its address is right
  const t = doc.createElement("template");
  t.innerHTML = src.outerHTML;
  const copy = t.content.firstElementChild;
  if (!copy) return [];
  const pairs = <T extends Element>(sel: string) => {
    const mine = copy.querySelectorAll<T>(sel);
    return [...src.querySelectorAll<T>(sel)].flatMap((e, i) => (mine[i] ? [[e, mine[i]] as const] : []));
  };
  const canvases = pairs<HTMLCanvasElement>("canvas");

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
  // sliders, checkboxes and menus keep what was chosen
  for (const [e, m] of pairs<HTMLInputElement>("input, select, textarea")) {
    try {
      if (e.type === "checkbox" || e.type === "radio") m.checked = e.checked;
      else if (e.type !== "file") m.value = e.value;
    } catch {}
  }
  const abs = (e: Element, a: string) => {
    const v = e.getAttribute(a);
    if (!v || /^(data:|blob:|#)/i.test(v)) return;
    try { e.setAttribute(a, new URL(v, base).href); } catch {}
  };
  copy.querySelectorAll("[src]").forEach((e) => abs(e, "src"));
  copy.querySelectorAll("[poster]").forEach((e) => abs(e, "poster"));
  copy.querySelectorAll("image, use").forEach((e) => { abs(e, "href"); abs(e, "xlink:href"); });

  copy.classList.add("active");
  // the picture shows the whole slide, also the parts that only appear step by step
  copy.querySelectorAll("[data-step].pre").forEach((e) => e.classList.remove("pre"));
  copy.querySelectorAll("script, aside.notes").forEach((e) => e.remove());
  stage.replaceChildren(copy);
  ink(canvases);
  frame.dataset.ready = "1";
  return canvases;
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
  // for the small pictures: the deck's slides, the page each picture starts from (new on every
  // load of the deck), the pictures' frames with their canvases, and which pictures have come
  // near the visible part of the list
  const deck = useRef<HTMLElement[]>([]);
  const thumbs = useRef<(HTMLIFrameElement | null)[]>([]);
  const inks = useRef<Canvases[]>([]);
  const [shell, setShell] = useState<{ html: string; ver: number } | null>(null);
  const [seen, setSeen] = useState<boolean[]>([]);

  function paint(k: number) {
    const s = deck.current[k], f = thumbs.current[k];
    if (s && f) inks.current[k] = paintThumb(s, f);
  }

  // remember whether the list was open; on a narrow screen it starts hidden
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(OPEN_KEY); } catch {}
    setOpen(saved ? saved === "1" : innerWidth > 900);
  }, []);

  // Give the deck keyboard focus right away, so the arrow keys work without a first click,
  // follow the deck's current slide by watching which slide has the class "active",
  // and repaint a slide's small picture when the slide itself changes.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let watch: MutationObserver | null = null;
    let timer = 0;
    const attach = () => {
      el.contentWindow?.focus();
      watch?.disconnect(); clearTimeout(timer); timer = 0;
      const doc = el.contentDocument;
      if (!doc?.body) return;
      const all = [...doc.querySelectorAll<HTMLElement>(".slide")];
      const at = new Map(all.map((s, k) => [s as Element, k] as const));
      deck.current = all; inks.current = [];
      setShell((old) => ({ html: shellOf(doc), ver: (old?.ver ?? 0) + 1 }));

      // changed slides wait here: repainted once they have been quiet for a moment, or every
      // 1.5 s while one keeps moving (a running animation)
      const stale = new Set<number>();
      let since = 0, was = -1;
      const flush = () => { clearTimeout(timer); timer = 0; stale.forEach(paint); stale.clear(); };
      const later = () => {
        const now = performance.now();
        if (!timer) since = now;
        clearTimeout(timer);
        timer = window.setTimeout(flush, Math.max(0, Math.min(300, since + 1500 - now)));
      };
      const sync = () => {
        const k = all.findIndex((s) => s.classList.contains("active"));
        if (k < 0) return;
        if (was >= 0 && was !== k) { stale.add(was); later(); }   // the slide just left keeps its last look
        was = k;
        setCur(k);
      };
      watch = new MutationObserver((records) => {
        let moved = false;
        for (const r of records) {
          const t = r.target, e = (t.nodeType === 1 ? t : t.parentNode) as Element | null;
          const s = e?.closest?.(".slide");
          if (!s) continue;
          if (s === t && r.attributeName === "class") { moved = true; continue; }
          const k = at.get(s);
          if (k !== undefined) stale.add(k);
        }
        if (moved) sync();
        if (stale.size) later();
      });
      all.forEach((s) => watch!.observe(s, { attributes: true, childList: true, characterData: true, subtree: true }));
      sync();
      // a video's first frame arrives without any change to the markup
      all.forEach((s, k) => s.querySelectorAll("video").forEach((v) =>
        v.addEventListener("loadeddata", () => { stale.add(k); later(); }, { once: true })));
      // with the slide list open, up and down move a whole slide, as in PowerPoint's slide pane
      el.contentWindow?.addEventListener("keydown", upDown, true);
    };
    if (el.contentDocument?.readyState === "complete") attach();
    el.addEventListener("load", attach);
    addEventListener("keydown", upDown, true);
    return () => {
      el.removeEventListener("load", attach); watch?.disconnect();
      clearTimeout(timer);
      removeEventListener("keydown", upDown, true);
      el.contentWindow?.removeEventListener("keydown", upDown, true);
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

  // Drawing on a canvas changes no markup either, so while the list is open the canvases of the
  // pictures made so far are drawn across again once a second.
  useEffect(() => {
    if (!open) return;
    const id = setInterval(() => { if (document.visibilityState === "visible") inks.current.forEach(ink); }, 1000);
    return () => clearInterval(id);
  }, [open]);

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
