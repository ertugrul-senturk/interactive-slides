(function(){
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs = {}, text){ const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
function svgOf(w, h, label){ return el('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label }); }
// text with optional line breaks ("\n"), centered on x
function tx(svg, x, y, s, st = '', anchor = 'middle', lh = 19){ const t = el('text', { x, y, 'text-anchor': anchor, style: st }); String(s).split('\n').forEach((line, i) => { const sp = el('tspan', { x, dy: i ? lh : 0 }, line); t.append(sp); }); svg.append(t); return t; }

/* ---------------- mask switch: a small button in a picture's bottom right corner hides its masks ----------------
maskImg(img, plainSrc)          an <img> with the masks baked in: its plain twin is stacked under it and the button
                                added; call it again after changing img.src on a step (it updates the twin)
maskSvg(svg, box, layers, key)  a picture inside an SVG: `layers` (elements, or one) draw the masks (a <g> of
                                outlines, or an <image> whose plain twin is drawn under it); box { x, y, w, h } is the
                                picture in the SVG's units; the button goes in its bottom right corner. picture(...,
                                { plain }) in draw.js and drawFinger(..., { masks: true }) in scene.js call it.
maskLayer(els, key)             more elements that belong to the masks of picture `key` (no second button)
The key `m` toggles every picture on the slide; a click toggles one. The choice of a slide holds while it steps
(a picture drawn later follows it) and resets to "shown" when the slide is left. A layer is hidden with
visibility, so nothing moves. `html.deck-static` (the PDF/PowerPoint export) hides the buttons. */
const MASK_GLYPH = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="mb-blob" d="M8.3 2.6c3 .1 5.2 2 5.1 4.7-.1 3.1-2.8 6.2-5.8 6.1C4.8 13.3 2.6 11 2.7 8 2.8 4.8 5.2 2.5 8.3 2.6z"/><path class="mb-x" d="M2.5 13.5 13.5 2.5"/></svg>';
const maskTouched = new Set();                         // slides whose choice differs from "all shown"
function maskHidden(slide, key){
  if (!slide) return false;
  const o = slide._maskOver || {};
  return key in o ? o[key] : slide.classList.contains('masks-off');
}
function maskButton(key){
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'maskbtn'; b.dataset.mk = key; b.innerHTML = MASK_GLYPH;
  maskLabel(b, false);
  return b;
}
function maskLabel(b, hidden){
  const s = hidden ? 'Show masks' : 'Hide masks';
  b.title = s; b.setAttribute('aria-label', s); b.setAttribute('aria-pressed', String(hidden));
}
// bring every layer and button of a slide in line with its choice
function maskSync(slide){
  if (!slide) return;
  const o = slide._maskOver || {};
  $$('.mlayer', slide).forEach(e => { const k = e.dataset.mk; e.classList.toggle('moff', o[k] === true); e.classList.toggle('mon', o[k] === false); });
  $$('.maskbtn', slide).forEach(b => maskLabel(b, maskHidden(slide, b.dataset.mk)));
}
function maskSet(slide, hidden){                          // every picture of the slide
  slide._maskOver = {}; slide.classList.toggle('masks-off', hidden);
  hidden ? maskTouched.add(slide) : maskTouched.delete(slide);
  maskSync(slide);
}
function maskReset(){ [...maskTouched].forEach(s => maskSet(s, false)); }
const maskShown = slide => $$('.maskbtn', slide).filter(b => b.getClientRects().length);   // on screen in this step
function maskToggle(btn){
  const slide = btn.closest('.slide'); if (!slide) return;
  const key = btn.dataset.mk, hidden = !maskHidden(slide, key);
  (slide._maskOver = slide._maskOver || {})[key] = hidden; maskTouched.add(slide);
  // when every picture on screen now agrees, that is the slide's choice (pictures of later steps follow it)
  const st = maskShown(slide).map(b => maskHidden(slide, b.dataset.mk));
  if (st.every(v => v === hidden)) return maskSet(slide, hidden);
  maskSync(slide);
}
function maskKey(slide){                                  // `m`: hide all if any is shown, else show all
  const bs = maskShown(slide); if (!bs.length) return;
  maskSet(slide, bs.some(b => !maskHidden(slide, b.dataset.mk)));
}
function maskLayer(els, key){
  (Array.isArray(els) ? els : [els]).forEach(e => { if (!e) return; e.classList.add('mlayer'); e.dataset.mk = key; });
  const s = [].concat(els)[0]; s && s.closest && maskSync(s.closest('.slide'));
}
function maskSvg(svg, box, layers, key){
  maskLayer(layers, key);
  const fo = el('foreignObject', { x: box.x + box.w - 34, y: box.y + box.h - 34, width: 26, height: 26, class: 'maskfo' });
  const b = maskButton(key); fo.append(b); svg.append(fo);
  const s = svg.closest && svg.closest('.slide'); if (s) maskLabel(b, maskHidden(s, key));
  return b;
}
const maskCache = new Map();                             // preloaded pictures, so a swap never waits on the network
function maskPreload(...srcs){ srcs.forEach(s => { if (s && !maskCache.has(s)){ const i = new Image(); i.src = s; maskCache.set(s, i); } }); }
function maskImg(img, plainSrc){
  maskPreload(img.getAttribute('src'), plainSrc);
  let wrap = img.parentElement;
  if (!wrap.classList.contains('mframe')){
    wrap = document.createElement('span'); wrap.className = 'mframe';
    img.before(wrap);
    const plain = img.cloneNode(false);
    plain.removeAttribute('id'); plain.alt = ''; plain.setAttribute('aria-hidden', 'true'); plain.classList.add('mplain');
    plain.style.objectFit = getComputedStyle(img).objectFit;
    const key = img.id || img.getAttribute('src');
    wrap.append(plain, img, maskButton(key));
    maskLayer(img, key);
  }
  const plain = wrap.querySelector('.mplain');
  if (plain.getAttribute('src') !== plainSrc) plain.src = plainSrc;
  return wrap;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.maskbtn'); if (!b) return;
  e.preventDefault(); e.stopPropagation(); maskToggle(b);
  if (e.detail) b.blur();                                // a mouse click leaves no focus, so Space still steps the deck
});

/* ---------------- navigation ---------------- */
const stage = $('#stage'), slides = $$('.slide');
let cur = 0, step = 0;
slides.forEach((s, k) => {
  $$(':scope > .pgnum', s).forEach(e => e.remove());
  if (k === 0 || s.hasAttribute('data-nonum')) return;
  const n = document.createElement('div'); n.className = 'pgnum'; n.textContent = k + 1; s.append(n);
});
function fit(){ const s = Math.min(innerWidth / 1280, innerHeight / 720); stage.style.transform = `translate(${(innerWidth - 1280 * s) / 2}px,${(innerHeight - 720 * s) / 2}px) scale(${s})`; }
addEventListener('resize', fit); fit();
const hooks = {};
function steps(s){ return +(s.dataset.steps || 0) || Math.max(0, ...$$('[data-step]', s).map(e => +e.dataset.step)); }
function applyStep(){
  const s = slides[cur]; $$('[data-step]', s).forEach(e => e.classList.toggle('pre', +e.dataset.step > step)); hooks[s.id] && hooks[s.id](step);
  maskSync(s);                                           // pictures a step drew follow the slide's mask choice
  const n = steps(s); if (!n || $('.seg', s)) return;
  let ind = $('.stepi', s);
  if (!ind){
    ind = document.createElement('div'); ind.className = 'stepi';
    const host = $('[id$="-text"]', s);
    if (!host) $('h2', s).after(ind); else host.before(ind);
  }
  stepIndicator(ind, step, n + 1);
}
function show(i, fromEnd){
  cur = Math.max(0, Math.min(slides.length - 1, i));
  slides.forEach((s, k) => s.classList.toggle('active', k === cur));
  maskReset();                                           // a slide is entered with its masks shown
  step = fromEnd ? steps(slides[cur]) : 0; applyStep();
  history.replaceState(null, '', '#' + (cur + 1));
  slides[cur].dispatchEvent(new Event('enter'));
  syncNotes();
}
function next(){ if (step < steps(slides[cur])){ step++; applyStep(); syncNotes(); return; } if (cur < slides.length - 1) show(cur + 1); }
function prev(){ if (step > 0){ step--; applyStep(); syncNotes(); return; } if (cur > 0) show(cur - 1, true); }
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input:not([type=range]):not([type=checkbox]),textarea')) return;
  if (e.target.type === 'range' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
  const k = e.key;
  if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' ){ e.preventDefault(); next(); }
  else if (k === 'ArrowLeft' || k === 'PageUp'){ e.preventDefault(); prev(); }
  else if (k === 'Home') show(0);
  else if (k === 'End') show(slides.length - 1);
  else if (k === 'f' || k === 'F'){ document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
  else if (k === 'n' || k === 'N') openNotes();
  else if ((k === 'm' || k === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) maskKey(slides[cur]);
});
// Phones and tablets: a horizontal swipe steps like the arrow keys; taps stay with the interactive elements.
let touch = null;
addEventListener('touchstart', e => { touch = e.touches.length === 1 && !(e.target.closest && e.target.closest('input[type=range]')) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
addEventListener('touchcancel', () => { touch = null; });
addEventListener('touchend', e => {
  if (!touch || e.touches.length) return;
  const c = e.changedTouches[0], dx = c.clientX - touch.x, dy = c.clientY - touch.y; touch = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) < 1.5 * Math.abs(dy) || (window.visualViewport && visualViewport.scale > 1.05)) return;
  dx < 0 ? next() : prev();
}, { passive: true });
function stepTabs(sel){ const host = $(sel); if (!host) return; host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; step = +b.dataset.v; applyStep(); syncNotes(); }); }
function stepIndicator(host, st, n){ if (!host) return; host.innerHTML = `<span>${Array.from({ length: n }, (_, i) => `<i class="${i <= st ? 'on' : ''}"></i>`).join('')}</span>Step ${st + 1} of ${n}`; }
function pressTab(sel, v){ $$(sel + ' button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === v))); }

/* presenter window: N opens notes, timer and the next slide's title */
let notesWin = null, t0 = null;
function openNotes(){
  notesWin = window.open('', 'tendon-notes', 'width=760,height=520');
  if (!notesWin) return;
  t0 = t0 || Date.now();
  notesWin.document.title = 'Notes · Tendon report';
  notesWin.document.body.style.cssText = 'margin:0;padding:28px 34px;font:20px/1.5 "Source Sans 3",Segoe UI,sans-serif;background:#1C1F23;color:#EDEBE6';
  notesWin.document.body.innerHTML = '<div id="h" style="display:flex;justify-content:space-between;font-size:15px;color:#9AA0A6;margin-bottom:16px"><span id="pos"></span><span id="clock"></span></div><div id="title" style="font:600 26px Georgia,serif;margin-bottom:12px"></div><div id="body"></div><div id="next" style="margin-top:26px;font-size:15px;color:#9AA0A6"></div>';
  notesWin.addEventListener('keydown', e => { if (['ArrowRight','ArrowLeft','PageDown','PageUp',' '].includes(e.key)){ e.preventDefault(); (e.key === 'ArrowLeft' || e.key === 'PageUp') ? prev() : next(); } else if (e.key === 'm' || e.key === 'M') maskKey(slides[cur]); });
  syncNotes();
}
function syncNotes(){
  if (!notesWin || notesWin.closed) return;
  const d = notesWin.document, s = slides[cur], n = slides[cur + 1];
  d.getElementById('pos').textContent = `${cur + 1} / ${slides.length}` + (steps(s) ? ` · step ${step} of ${steps(s)}` : '');
  d.getElementById('title').textContent = s.dataset.title || '';
  d.getElementById('body').textContent = ($('aside.notes', s) || {}).textContent || '';
  d.getElementById('next').textContent = n ? 'Next: ' + n.dataset.title : 'Last slide';
}
setInterval(() => { if (notesWin && !notesWin.closed && t0){ const s = Math.floor((Date.now() - t0) / 1000); notesWin.document.getElementById('clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; } }, 1000);
