# Design pass 2: how to build a slide (read DESIGN.md first; this is the toolkit)

Shared pieces: `shared.css` (classes below, each documented in one comment line), `draw.js` (drawing helpers,
bar chart, key), `scene.js` (`drawFinger`), `public/decks/2026-12-tendon/app/model3d.js` (the 3D model).
Do not redefine these classes in a slide's CSS; put only slide-specific sizes there (`#<id> ...`).

## Page grid

Content box x 80–1200, y 112–596. The layout classes are absolutely placed there, so the h2's margin does not
matter. Text column always x 800–1200 (L-split, L-chart) or x 80–680 (L-wide), so the step marker is in one of
two places on every slide. Gaps 40 between columns, 24 between a plate and the row under it, 16 between
pictures. Source line: one line, plain facts, no file or function names.

## The four layouts (copy the example slide)

**L-split** (plate left 680, text right 400). No example built yet; follow VPT `08-s-method`.
```html
<div class="l-split">
  <div class="plate" id="xx-fig"></div>                     <!-- height: up to 484 -->
  <div class="col">
    <p id="xx-text"></p>                                     <!-- step marker lands above it -->
    <div class="foot"> a .key, a .facts table or one number </div>   <!-- pinned to the bottom, rule above -->
  </div>
</div>
```

**L-wide** (full-width plate, then a row: text 680 left, companion 400 right). Examples: `s-scan`
(pictures in the left part, text and key right), `s-model` (no steps: text left, `.facts` right), `s-3d`
(text left, `.key one` right).
```html
<div class="l-wide">
  <div class="plate" id="xx-fig"></div>            <!-- give it a height in px so the row ends at 596 -->
  <div class="row">
    <div class="col"><p id="xx-text"></p></div>    <!-- paragraphs held to 600 px -->
    <div class="key one" id="xx-key"></div>        <!-- or .facts -->
  </div>
</div>
```
Inner width of a `.plate` (24 px padding) is 1070; of a `.plate.tight` (20 px) 1078.

**L-chart** (bars left 680 on the paper, text right 400 starting at the first bar row, `.band` at the
bottom). Example: `s-acc` (three states, the band changes with the state; give the band a fixed height so its
rule never moves).
```html
<div class="l-chart">
  <div class="chart" id="xx-chart"></div>
  <div class="col"><div id="xx-text"></div></div>
  <div class="band" id="xx-band"><p>…</p><p>…</p><p>…</p></div>   <!-- .band.two for two columns -->
</div>
```

**L-rows**: `.rows4` as before.

## Components

- `.plate` / `.plate.tight`: white, 1 px rule, radius 3, padding 24 / 20. Every code-drawn diagram sits on one.
- `.pic` + `p.cap`: a picture with a one-line caption 8 px under it. Ultrasound and screenshots: `img.us`.
- `.key`: `el.innerHTML = keyHTML([{ k: 'fdp', name: 'FDP', note: 'tendon that bends the fingertip' },
  { ks: ['proximal','middle','distal'], name: 'Bones', note: '…' }])`; `.key.one` for names only.
- `.facts`: `<span class="fl">label</span><span class="fv">value</span>` pairs.
- `.runs`: `<div class="runs"><div class="on"><b>R1</b>+ sees far along the finger</div><div><b>R2</b>…</div></div>`;
  the current run gets `.on` (ink, red name), the others stay gray.
- `.band`: the ruled row of 2–3 short definitions (17 px).

## Bar chart (`draw.js barChart`)

```js
barChart($('#xx-chart'), {
  cols: { name: 220, tag: 0, bar: 340, val: 100, extra: [88] },    // px; tag = short column before the bar
  head: ['Mean Dice, 8 held-out fingers', 'change'],                // over the bars, over each extra column
  max: 1, fmt: v => f2(v),                                          // axis from 0, never zoomed
  rows: [
    { grp: 'Slice by slice' },                                      // group heading
    { n: swatch('fdp') + 'FDP', sub: 'second line', tag: 'R0', v: 0.798, c: 'k', x: [''] },
    { n: '', tag: 'R3', v: 0.800, c: 't', pr: true, x: ['+0.001'] },// pr: tight row of a pair
    { sp: true },                                                   // 16 px space between pairs
    { n: 'Mean of the five', v: 0.62, c: 't', sum: true },          // sum: rule above
    { n: 'Day 7', v: 0.96, c: 'f', err: [0.80, 1.12] },             // err: whisker
  ],
  ref: { v: 0.62, label: 'mean 0.62', top: true },                  // dashed line; label under (or over) it
  noise: { from: 0.621, to: 0.639, label: 'two trainings differ by up to 0.018' },
});
```
Colors `c`: `t` red (mine), `k` ink (the reference recipe), `g` gray (outside baselines), `f` blue (given, the
2019 paper). `nc: true` colors the name too. Rows 48 px, bars 24 px; pair rows 32 / 20.

## Drawing style (`draw.js`)

`DS` = { stroke 1.5, head [8, 6], radius 3, label 16, small 15.5, title 21 }.
- `arrow(svg, [[x1,y],[x2,y]])`: straight or right-angled, gray, solid head. Leave 8 px to the box it points at.
- `box(svg, x, y, w, h, { color: 'frozen'|'tuned'|'ink', title, sub: 'line\nline', wash })`: boxes of one row
  share one size; `wash` only for the one box the slide is about.
- `picture(svg, href, x, y, w, h, { us: true })`: pictures of one row share one height.
- `label(svg, x, y, text, { size, color: 'ink2'|'gray'|'ink'|'tuned', anchor })`: ≥ 15.5 px, never on a picture.
- Everything in a row on one axis, equal gaps: compute the gap as (width − items) / (n − 1); see `s-model.js`.

## Finger chart (`scene.js drawFinger`, full API in its header comment)

```js
const svg = svgOf(1078, 10, '…'); $('#xx-fig').append(svg);
const P = drawFinger(svg, { x: 0, y: 0, w: 1078, ends: true, masks: true, depth: [1.1, 9.0],
                            marks: 28, tracks: true, ruler: true });
svg.setAttribute('height', P.bottom); svg.setAttribute('viewBox', `0 0 1078 ${P.bottom}`);
sliceMark(svg, P, 33.4, { probe: true, tracks: true, label: '33.4 mm', color: 'tuned' });
```
Always the default gutter (136), so pictures line up across slides. Your marks: `P.x(mm)`, the picture box
`P.yTop`/`P.yBottom`, track centers `P.stripY.bones|fdp|fds`, the marks row `P.marks.y`, ruler axis `P.ruler`.
A finger of `RESULTS.fingers` works as `scene` with `image: false` (tracks only); for many fingers in rows
(`s-data`) set `gutter: 0` or `labels: { bones: '', fdp: '', fds: '' }` after the first row, and `names` on the
first row only. `s-scan` leaves the ruler out for room (the caption gives the mm); other slides keep it.

## 3D model

```js
const m = window.tendonModel(canvas, { width, height, yaw: -0.42, pitch: 0.42, fill: 0.9, cy: 0.52,
                                       mode: 'surface' | 'outlines', active: () => step === 2 });
m.setMode('outlines'); m.start(); m.stop(); m.setView(yaw, pitch);
```
Load `2026-12-tendon/app/finger3d.js` and `model3d.js` with `<script>` tags (as `s-3d.html` does). Put the
canvas on a `.plate`; it is transparent. A frame takes 30–55 ms, so only one model should turn at a time.

## Do not

- Do not set `style.visibility = 'visible'`; use `''`.
- Do not let text that changes per step change height: give its holder a `min-height` (or a fixed `height`
  for a `.band`).
- Do not hang labels off line ends or put labels on pictures; use a key, a caption or the marks row.
- Do not pass `\` sequences through a Bash heredoc on this machine (they are eaten); write files with an editor.
- Do not use `waitUntil: 'networkidle0'` with a deck that animates heavily on the first slide; the model is
  throttled to 25 frames a second so it is fine today.
- Do not draw a second key for the same structures on one slide; one key, in the companion column.
- Do not size text under 15.5 px anywhere, or under 19.5 px in a text column.
