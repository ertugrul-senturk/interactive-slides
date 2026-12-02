/* ---------------- the drawing style of every diagram, and the shared chart and key helpers (STYLE.md) ----------------
DS                       the constants: one stroke (1.5), one arrow head (8 x 6), type sizes
dcol(c)                  'tuned' | 'frozen' | 'ink' | 'gray' | '--token' | '#hex' -> a color
arrow(svg, pts, c)       a 1.5 px line through [[x, y], ...] (right angles only) with a solid head at the end
box(svg, x, y, w, h, o)  white box, 1.5 px stroke in o.color (default 'ink'), radius 3; o.title (serif 600, 21 px, in
                         the stroke color), o.sub (sans 15.5 px, '\n' for more lines), o.wash: the tinted fill of the
                         one box a slide is about. Returns { x, y, w, h, cx, cy, l, r, t, b }
picture(svg, href, x, y, w, h, o)  an image with a 1 px frame (o.us: black ground, as ultrasound); o.plain: the same
                         picture without its masks, drawn under it, with the mask switch (o.mk: its key)
label(svg, x, y, s, o)   a label: 16 px --ink-2 (o.size, o.color, o.anchor, o.weight)
sliceMark(svg, P, mm, o) the slice marker on a finger chart P: a line through the picture (and the tracks with
                         o.tracks), the probe in the ends row with o.probe, o.label in the marks row; o.color
swatch(k) / swatches(ks) the HTML color square(s) of a structure, for a key or a chart name
keyHTML(rows)            the rows of a .key: [{ k | ks: [...], name, note }]
barChart(host, spec)     the one bar chart of the deck (see its comment)
*/
const DS = {
  stroke: 1.5, head: [8, 6], radius: 3,
  label: 16, small: 15.5, title: 21,
  pad: 24, gap: 16,
};
const DCOLOR = { tuned: '--tuned', frozen: '--frozen', ink: '--ink', gray: '--ink-3', ink2: '--ink-2', rule: '--rule' };
function dcol(c){ if (!c) return css('--ink'); if (c[0] === '#' || c.startsWith('rgb')) return c; return css(DCOLOR[c] || c); }

function arrow(svg, pts, c = 'gray'){
  const col = dcol(c), [hl, hw] = DS.head, n = pts.length;
  const [x2, y2] = pts[n - 1], [x1, y1] = pts[n - 2];
  const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
  const end = [x2 - dx * hl, y2 - dy * hl];                 // the line stops where the head starts
  const d = 'M' + pts.slice(0, -1).map(p => p.join(' ')).join('L') + 'L' + end.join(' ');
  svg.append(el('path', { d, fill: 'none', stroke: col, 'stroke-width': DS.stroke, 'stroke-linejoin': 'miter' }));
  const px = -dy * hw / 2, py = dx * hw / 2;
  svg.append(el('path', { d: `M${x2} ${y2}L${end[0] + px} ${end[1] + py}L${end[0] - px} ${end[1] - py}Z`, fill: col }));
}

function box(svg, x, y, w, h, o = {}){
  const col = dcol(o.color || 'ink');
  const wash = o.wash ? css(o.color === 'frozen' ? '--frozen-wash' : o.color === 'tuned' ? '--tuned-wash' : '--wash') : css('--white');
  svg.append(el('rect', { x: x + .75, y: y + .75, width: w - 1.5, height: h - 1.5, rx: DS.radius, fill: wash, stroke: col, 'stroke-width': DS.stroke }));
  const lines = o.sub ? String(o.sub).split('\n').length : 0, lh = 20;
  const block = (o.title ? 26 : 0) + (o.title && lines ? 6 : 0) + lines * lh;
  let ty = y + (h - block) / 2;
  if (o.title){ tx(svg, x + w / 2, ty + 21, o.title, `font-family:var(--serif);font-weight:600;font-size:${DS.title}px;fill:${col}`); ty += 32; }
  if (lines) tx(svg, x + w / 2, ty + 15, o.sub, `font-size:${DS.small}px;fill:${css('--ink-2')}`, 'middle', lh);
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, l: x, r: x + w, t: y, b: y + h };
}

function picture(svg, href, x, y, w, h, o = {}){
  if (o.us) svg.append(el('rect', { x, y, width: w, height: h, fill: '#000' }));
  const at = { x, y, width: w, height: h, preserveAspectRatio: o.fit || 'xMidYMid slice' };
  if (o.plain){ svg.append(el('image', Object.assign({ href: o.plain }, at))); maskPreload(href, o.plain); }
  const img = el('image', Object.assign({ href }, at)); svg.append(img);
  svg.append(el('rect', { x: x + .5, y: y + .5, width: w - 1, height: h - 1, fill: 'none', stroke: css('--rule') }));
  const r = { x, y, w, h, cx: x + w / 2, cy: y + h / 2, l: x, r: x + w, t: y, b: y + h };
  if (o.plain) r.maskBtn = maskSvg(svg, r, img, o.mk || href);
  return r;
}

function label(svg, x, y, s, o = {}){
  return tx(svg, x, y, s, `font-size:${o.size || DS.label}px;fill:${dcol(o.color || 'ink2')}` + (o.weight ? `;font-weight:${o.weight}` : ''), o.anchor || 'middle', o.lh || 20);
}

function sliceMark(svg, P, mm, o = {}){
  const g = el('g'); svg.append(g);
  const col = dcol(o.color || 'ink'), x = P.x(mm);
  const yb = o.tracks && P.stripY && P.stripY.fds != null ? Math.max(...Object.values(P.stripY)) + 10 : P.yBottom;
  // the line pauses where it would cross a bone name
  const hit = (P.nameEls || []).some(t => { const b = t.getBBox(); return x > b.x - 4 && x < b.x + b.width + 4; });
  const gaps = hit ? [[P.names - 16, P.names + 5]] : [];
  let y0 = P.yTop;
  for (const [a, b] of gaps.concat([[yb, yb]])){ g.append(el('line', { x1: x, x2: x, y1: y0, y2: a, stroke: col, 'stroke-width': DS.stroke })); y0 = b; }
  if (o.probe && P.ends != null){
    const t = P.ends - 15;
    g.append(el('rect', { x: x - 5, y: t, width: 10, height: P.yTop - t, rx: 2, fill: col }));
    tx(g, x - 14, P.ends, 'probe', `font-size:${DS.small}px;fill:${css('--ink-3')}`, 'end');
    arrow(g, [[x + 14, P.ends - 5], [x + 50, P.ends - 5]], 'gray');
  }
  if (o.label != null && P.marks && P.marks.h) tx(g, x, P.marks.y + 5, o.label, `font-size:${DS.small}px;fill:${col}`);
  return g;
}

function swatch(k){ const s = structOf(k); return `<i class="sw" style="background:${s.fill};border-color:${s.line}"></i>`; }
function swatches(ks){ return `<span class="sws">${ks.map(swatch).join('')}</span>`; }
function keyHTML(rows){
  return rows.map(r => `<span class="k">${r.ks ? swatches(r.ks) : r.k ? swatch(r.k) : ''}${r.name}</span>` + (r.note != null ? `<span class="n">${r.note}</span>` : '')).join('');
}

/* barChart(host, spec) fills host (a div) with the deck's one bar chart and returns { x(v) -> px in host }.
   spec.cols   { name: 220, tag: 0, bar: 340, val: 88, extra: [] } column widths in px (tag: a short column
               between name and bar, e.g. "R0" / "R3"; extra: right-aligned columns after the value)
   spec.head   [text over the bars, ...texts over the extra columns]
   spec.max    the value a full bar stands for (axis from 0); spec.fmt(v, row) the printed value
   spec.rows   { n: name html, sub: second line, tag, v, c: 't' red mine | 'k' ink reference | 'g' gray | 'f' blue,
                 nc: color the name too, txt: printed value, x: [extra cells], err: [lo, hi], pr: tight row of a pair,
                 sum: a rule above (a mean row) }  |  { grp: 'group heading' }  |  { sp: true } (16 px space)
   spec.ref    { v, label, top }  a dashed reference line over all bars, its label under the last row (top: over
               the first row, in the space of a group heading)
   spec.noise  { from, to, label }  a gray band over all bars (two trainings of one recipe), label under it
*/
function barChart(host, spec){
  const C = Object.assign({ name: 220, tag: 0, bar: 340, val: 88, extra: [] }, spec.cols || {});
  const max = spec.max || 1, fmt = spec.fmt || (v => (+v).toFixed(2));
  const cols = [C.name].concat(C.tag ? [C.tag] : [], [C.bar + C.val], C.extra);
  host.classList.add('bars', 'num');
  host.style.gridTemplateColumns = cols.map(w => w + 'px').join(' ');
  host.style.width = cols.reduce((a, b) => a + b, 0) + 'px';
  const head = spec.head || [''];
  let h = `<div class="hd"></div>` + (C.tag ? '<div class="hd"></div>' : '') + `<div class="hd">${head[0]}</div>` +
    C.extra.map((_, i) => `<div class="hd r">${head[i + 1] || ''}</div>`).join('');
  let firstGrp = true;
  for (const r of spec.rows){
    if (r.grp){ h += `<div class="grp${firstGrp ? ' first' : ''}">${r.grp}</div>`; firstGrp = false; continue; }
    firstGrp = false;
    if (r.sp){ h += '<div class="sp"></div>'; continue; }
    const c = r.c || 'g', cl = [c, r.pr ? 'pr' : '', r.sum ? 'sum' : ''].join(' ');
    const w = Math.max(0, C.bar * r.v / max), txt = r.txt != null ? r.txt : fmt(r.v, r);
    let err = '', shift = 0;
    if (r.err){ const a = C.bar * r.err[0] / max, b = C.bar * r.err[1] / max; err = `<i class="err" style="left:${a.toFixed(1)}px;width:${(b - a).toFixed(1)}px"></i>`; shift = Math.max(0, b - w); }
    h += `<div class="nm ${r.nc ? c : ''} ${r.pr ? 'pr' : ''} ${r.sum ? 'sum' : ''}"><span>${r.n || ''}</span>${r.sub ? `<small>${r.sub}</small>` : ''}</div>` +
      (C.tag ? `<div class="tg ${c} ${r.pr ? 'pr' : ''} ${r.sum ? 'sum' : ''}">${r.tag || ''}</div>` : '') +
      `<div class="tr ${cl}"><i class="bar" style="width:${w.toFixed(1)}px"></i>${err}<span class="val" style="margin-left:${(4 + shift).toFixed(1)}px">${txt}</span></div>` +
      C.extra.map((_, i) => `<div class="x ${c} ${r.pr ? 'pr' : ''} ${r.sum ? 'sum' : ''}">${(r.x || [])[i] != null ? r.x[i] : ''}</div>`).join('');
  }
  host.innerHTML = h;
  const trs = $$(':scope > .tr', host), x0 = trs.length ? trs[0].offsetLeft : 0;
  const px = v => x0 + C.bar * v / max;
  const span = () => { const a = trs[0], b = trs[trs.length - 1]; return [a.offsetTop + 4, b.offsetTop + b.offsetHeight - 4]; };
  const add = (cls, style, text) => { const e = document.createElement(cls === 'reflab' || cls === 'ax' ? 'span' : 'i'); e.className = cls; Object.assign(e.style, style); if (text) e.innerHTML = text; host.append(e); return e; };
  if (spec.noise && trs.length){
    const [y0, y1] = span();
    add('noise', { left: px(spec.noise.from).toFixed(1) + 'px', width: (px(spec.noise.to) - px(spec.noise.from)).toFixed(1) + 'px', top: y0 + 'px', height: (y1 - y0) + 'px' });
    if (spec.noise.label) add('reflab', { left: px((spec.noise.from + spec.noise.to) / 2).toFixed(1) + 'px', top: (y1 + 12) + 'px' }, spec.noise.label);
  }
  if (spec.ref && trs.length){
    const [y0, y1] = span();
    add('ref', { left: px(spec.ref.v).toFixed(1) + 'px', top: y0 + 'px', height: (y1 - y0) + 'px' });
    if (spec.ref.label) add('reflab', { left: px(spec.ref.v).toFixed(1) + 'px', top: (spec.ref.top ? y0 - 30 : y1 + 12) + 'px' }, spec.ref.label);
  }
  return { x: px };
}
