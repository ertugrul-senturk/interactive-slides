(function(){
  const host = $('#tr-fig'); if (!host) return;
  // written by demo/tendon/method_assets.py (do not edit by hand)
  const TR_DATA = {"train":{"slice":52,"imageSize":[1100,816],"scale":0.924,"mirrored":true,"contrast":0.802,"gain":1.033,"gamma":1.337,"blur_sigma_px":0.65,"noise_sd":0.08,"box":[200,0,798,638]},"dice":{"slice":52,"structure":"fdp","box":[553,158,402,322],"hand":23742,"model":27883,"overlap":22891,"union":28734,"dice":0.887,"iou":0.797,"check":0.887,"handOutline":[[0.8184,0.4503],[0.8109,0.4379],[0.7687,0.4161],[0.7463,0.3944],[0.7289,0.3851],[0.7164,0.3665],[0.709,0.3634],[0.6841,0.3634],[0.6169,0.3478],[0.5174,0.3447],[0.4975,0.3354],[0.4826,0.3416],[0.4403,0.3416],[0.4129,0.3634],[0.408,0.3727],[0.393,0.3789],[0.3806,0.3944],[0.3657,0.4006],[0.3483,0.4224],[0.3159,0.4348],[0.3134,0.4317],[0.2886,0.4472],[0.2413,0.4565],[0.2214,0.472],[0.2065,0.4752],[0.1791,0.5217],[0.1741,0.6149],[0.1891,0.6584],[0.2164,0.6988],[0.2413,0.7019],[0.2662,0.7236],[0.3557,0.7205],[0.3731,0.7019],[0.4005,0.6894],[0.4179,0.6925],[0.4403,0.6832],[0.4751,0.6832],[0.4851,0.677],[0.5498,0.6801],[0.5746,0.677],[0.5796,0.6708],[0.602,0.6708],[0.6119,0.6615],[0.6368,0.6646],[0.6493,0.6522],[0.6667,0.6522],[0.6965,0.6335],[0.7662,0.6242],[0.7761,0.6149],[0.7836,0.6149],[0.7861,0.6087],[0.796,0.6056],[0.8159,0.587],[0.8259,0.5621],[0.8259,0.5155]],"modelOutline":[[0.1841,0.5466],[0.1866,0.6273],[0.2065,0.6894],[0.2363,0.7329],[0.2761,0.7453],[0.3607,0.7329],[0.3706,0.7236],[0.4179,0.7081],[0.4204,0.7019],[0.49,0.6832],[0.4925,0.677],[0.6095,0.6615],[0.6119,0.6553],[0.7164,0.6366],[0.7189,0.6304],[0.7761,0.618],[0.7836,0.6087],[0.796,0.6056],[0.8134,0.5901],[0.8234,0.5621],[0.8234,0.5342],[0.8159,0.5062],[0.8085,0.5],[0.796,0.4689],[0.7587,0.4224],[0.7363,0.4099],[0.7313,0.4006],[0.7189,0.3944],[0.7015,0.3758],[0.6741,0.3602],[0.6692,0.3509],[0.6393,0.3354],[0.6368,0.3292],[0.6119,0.3168],[0.5846,0.3106],[0.5821,0.3043],[0.5597,0.295],[0.5597,0.2826],[0.4925,0.2671],[0.4826,0.2578],[0.4726,0.2578],[0.4701,0.264],[0.4627,0.264],[0.4602,0.2578],[0.4104,0.2578],[0.408,0.264],[0.398,0.264],[0.3731,0.2764],[0.3607,0.2919],[0.3408,0.3012],[0.3358,0.3106],[0.3184,0.3199],[0.306,0.3354],[0.2836,0.3509],[0.2463,0.3944],[0.2313,0.4255],[0.209,0.4565],[0.194,0.5],[0.1891,0.5031]]}};
  const A = '2026-12-tendon/method/';
  const W = 1070, H = 251;                     // the plate's inner box, the same in every state
  const ink = css('--ink'), ink3 = css('--ink-3'), rule = css('--rule'), red = css('--tuned'), white = css('--white'), wash = css('--tuned-wash');
  const fmt = v => Math.round(v).toLocaleString('en-US');

  /* ---- state 1: what a window is: cut from the slice, then changed (real draws, demo/tendon/r2_train_more.py) ---- */
  function windowPicture(){
    const root = svgOf(W, H, 'A window cut from a random place of a labeled slice, then resized, mirrored, given a new brightness, blur and noise'); host.append(root);
    const svg = el('g'); root.append(svg);
    const t = TR_DATA.train, PH = 172;
    const sw = Math.round(PH * t.imageSize[0] / t.imageSize[1]), cw = Math.round(PH * 1.25);
    const gap = (W - sw - 3 * cw) / 3, axis = PH / 2;
    const xs = [0, sw + gap, sw + gap + cw + gap, sw + 3 * gap + 2 * cw];
    picture(svg, A + 'train-slice.jpg', 0, 0, sw, PH, { us: true });
    const k = sw / t.imageSize[0], [bx, by, bw, bh] = t.box;
    svg.append(el('rect', { x: bx * k, y: by * k + 1, width: bw * k, height: bh * k - 2, fill: 'none', stroke: '#fff', 'stroke-width': DS.stroke, 'stroke-dasharray': '5 4' }));
    ['window-cut.jpg', 'window-light.jpg', 'window-noise.jpg'].forEach((f, i) => picture(svg, A + f, xs[i + 1], 0, cw, PH, { us: true }));
    [[sw, xs[1]], [xs[1] + cw, xs[2]], [xs[2] + cw, xs[3]]].forEach(([a, b]) => arrow(svg, [[a + 8, axis], [b - 8, axis]]));
    const cy = PH + 8 + 15;
    [['a slice; dashed: the window'], ['cut out, resized, mirrored'], ['new brightness and contrast'], ['sometimes blur and noise']]
      .forEach(([s], i) => label(svg, xs[i], cy, s, { size: DS.small, color: 'gray', anchor: 'start' }));
    svg.setAttribute('transform', `translate(0 ${Math.round((H - cy - 5) / 2)})`);
    return root;
  }

  /* ---- state 2: one training step, in pictures of one height on one axis ---- */
  function stepPicture(){
    const root = svgOf(W, H, 'One training step: the window, the model, its mask against the hand-made mask, the loss'); host.append(root);
    const svg = el('g'); root.append(svg);
    const PH = 166, axis = PH / 2;
    const cw = Math.round(PH * 1.25), MW = 104, MH = 96, PAIR = 32;
    const gap = (W - 3 * cw - MW - PAIR) / 2;                 // the two arrows are equal
    const xm = cw + gap, xp = xm + MW + gap, xh = xp + cw + PAIR;
    picture(svg, A + 'train-crop.jpg', 0, 0, cw, PH, { us: true });
    const m = box(svg, xm, axis - MH / 2, MW, MH, { color: 'tuned', title: 'Model' });
    picture(svg, A + 'train-model.jpg', xp, 0, cw, PH, { us: true, plain: A + 'train-crop.jpg' });   // the window is their plain twin
    picture(svg, A + 'train-hand.jpg', xh, 0, cw, PH, { us: true, plain: A + 'train-crop.jpg' });
    [[cw, xm], [xm + MW, xp]].forEach(([a, b]) => arrow(svg, [[a + 8, axis], [b - 8, axis]]));
    const cy = PH + 8 + 15;
    [[0, 'the window'], [xp, "the model's mask"], [xh, 'the hand-made mask']]
      .forEach(([x, s]) => label(svg, x, cy, s, { size: DS.small, color: 'gray', anchor: 'start' }));
    // the loss compares the two masks; the feedback goes back to the model, under the captions, at right angles
    const b0 = xp + cw / 2, b1 = xh + cw / 2, ly = cy + 20;
    svg.append(el('path', { d: `M${b0} ${ly - 6}V${ly}H${b1}V${ly - 6}`, fill: 'none', stroke: ink3, 'stroke-width': DS.stroke }));
    svg.append(el('line', { x1: (b0 + b1) / 2, x2: (b0 + b1) / 2, y1: ly, y2: ly + 8, stroke: ink3, 'stroke-width': DS.stroke }));
    const lt = label(svg, (b0 + b1) / 2, ly + 30, 'the loss: how far apart the two masks are', { color: 'ink' });
    const lx = lt.getBBox().x - 12, fy = ly + 25;
    arrow(svg, [[lx, fy], [m.cx, fy], [m.cx, m.b + 8]], 'tuned');
    label(svg, m.cx - 12, fy - 4, 'the weights move a little to lower it', { size: DS.small, color: 'tuned', anchor: 'end' });
    svg.setAttribute('transform', `translate(0 ${Math.round((H - (ly + 35)) / 2)})`);
    return root;
  }

  /* ---- one cell of a test table: "test" in red on the wash, "train" in gray on white ---- */
  function cell(svg, x, y, w, h, test){
    svg.append(el('rect', { x: x + .75, y: y + .75, width: w - 1.5, height: h - 1.5, rx: 3, fill: test ? wash : white, stroke: test ? red : rule, 'stroke-width': test ? DS.stroke : 1 }));
    label(svg, x + w / 2, y + h / 2 + 5.5, test ? 'test' : 'train', { size: DS.small, color: test ? 'tuned' : 'gray', weight: test ? 600 : 400 });
  }

  /* ---- state 3: leave one person out; a row per model, a column per person ---- */
  function personGrid(){
    const svg = svgOf(W, H, 'Leave one person out: six models, each trained on five people and tested on the sixth'); host.append(svg);
    const P = R2.folds.person, n = P.length, LW = 112, G = 12;
    const cw = (W - LW - (n - 1) * G) / n, top = 52, pitch = 33, ch = 28;
    const scansOf = name => R2.scans.filter(s => s.person === name).length;
    P.forEach((p, j) => {
      const x = LW + j * (cw + G) + cw / 2;
      label(svg, x, 18, 'person ' + p.name, { color: 'ink' });
      label(svg, x, 39, scansOf(p.name) + ' scans', { size: DS.small, color: 'gray' });
    });
    P.forEach((f, i) => {
      const y = top + i * pitch;
      label(svg, 0, y + ch / 2 + 5.5, 'model ' + (i + 1), { color: 'ink', anchor: 'start' });
      P.forEach((p, j) => cell(svg, LW + j * (cw + G), y, cw, ch, p.name === f.name));
    });
    return svg;
  }

  /* ---- state 4: the balanced folds; a row per model, a column per scan, grouped by person ---- */
  function scanGrid(){
    const svg = svgOf(W, H, 'Balanced folds: four models, each tested on four scans mixed across people and fingers'); host.append(svg);
    const S = R2.scans, F = R2.folds.balanced, LW = 100, GG = 14, g = 4;
    const groups = S.filter((s, j) => j && s.person !== S[j - 1].person).length;
    const cw = (W - LW - groups * GG - (S.length - 1 - groups) * g) / S.length;
    const xs = []; let x = LW;
    S.forEach((s, j) => { if (j && s.person !== S[j - 1].person) x += GG - g; xs.push(x); x += cw + g; });
    R2.folds.person.forEach(p => {
      const js = S.map((s, j) => s.person === p.name ? j : -1).filter(j => j >= 0);
      const a = xs[js[0]], b = xs[js[js.length - 1]] + cw;
      label(svg, (a + b) / 2, 16, 'person ' + p.name, { color: 'ink' });
    });
    S.forEach((s, j) => {
      label(svg, xs[j] + cw / 2, 40, s.hand, { size: DS.small, color: 'gray' });
      label(svg, xs[j] + cw / 2, 60, s.finger, { size: DS.small, color: 'gray' });
    });
    const top = 74, pitch = 44, ch = 36;
    F.forEach((f, i) => {
      const y = top + i * pitch;
      label(svg, 0, y + ch / 2 + 5.5, 'model ' + f.name, { color: 'ink', anchor: 'start' });
      S.forEach((s, j) => cell(svg, xs[j], y, cw, ch, f.test.includes(s.id)));
    });
    return svg;
  }

  /* ---- state 5: what Dice and IoU are, on a real slice ---- */
  function dicePicture(){
    const svg = svgOf(W, H, "Dice and IoU on one slice: the hand-made FDP outline and the model's FDP outline, the overlap shaded"); host.append(svg);
    const d = TR_DATA.dice, ph = H, pw = Math.round(ph * d.box[2] / d.box[3]);
    picture(svg, A + 'dice-slice.jpg', 0, 0, pw, ph, { us: true });
    const pts = o => o.map(([u, v]) => `${(u * pw).toFixed(1)},${(v * ph).toFixed(1)}`).join(' ');
    const defs = el('defs'), cp = el('clipPath', { id: 'tr-clip' });
    cp.append(el('polygon', { points: pts(d.handOutline) })); defs.append(cp); svg.append(defs);
    const fdp = structOf('fdp'), masks = el('g'); svg.append(masks);
    masks.append(el('polygon', { points: pts(d.modelOutline), fill: fdp.fill, 'fill-opacity': .75, 'clip-path': 'url(#tr-clip)' }));
    masks.append(el('polygon', { points: pts(d.handOutline), fill: 'none', stroke: '#fff', 'stroke-width': 2 }));
    masks.append(el('polygon', { points: pts(d.modelOutline), fill: 'none', stroke: red, 'stroke-width': 2 }));
    maskSvg(svg, { x: 0, y: 0, w: pw, h: ph }, masks, 'dice');
    // the key with the real pixel counts; its swatches look like the picture (a line on the dark ultrasound)
    const kx = pw + 56;
    const sw = (y, stroke, fill) => {
      svg.append(el('rect', { x: kx, y: y - 14, width: 32, height: 20, rx: 2, fill: '#111' }));
      svg.append(el('rect', { x: kx + 5, y: y - 9, width: 22, height: 10, fill, stroke, 'stroke-width': 2 }));
    };
    [[16, '#fff', 'none', 'the hand-made FDP, white line', d.hand], [46, red, 'none', "the model's FDP, red line", d.model],
     [76, 'none', fdp.fill, 'the overlap of the two', d.overlap]].forEach(([y, s, f, name, v]) => {
      sw(y, s, f);
      label(svg, kx + 48, y, name, { size: 17, color: 'ink', anchor: 'start' });
      label(svg, W, y, fmt(v) + ' pixels', { size: 17, color: 'ink2', anchor: 'end' }).classList.add('num');
    });
    svg.append(el('line', { x1: kx, x2: W, y1: 96.5, y2: 96.5, stroke: rule }));
    const SERIF = `font-family:var(--serif);font-size:21px;fill:${ink}`, RED = `font-family:var(--serif);font-size:21px;fill:${red};font-weight:600`;
    const row = (y, a, b, v) => { tx(svg, kx, y, a, SERIF, 'start'); const t = tx(svg, kx, y + 30, b, SERIF, 'start');
      tx(svg, kx + t.getComputedTextLength() + 6, y + 30, f2(v), RED, 'start'); };
    row(130, 'Dice = 2 × overlap / (hand-made + model)', `= 2 × ${fmt(d.overlap)} / (${fmt(d.hand)} + ${fmt(d.model)}) =`, d.dice);
    row(200, 'IoU = overlap / everything either one marks', `= ${fmt(d.overlap)} / ${fmt(d.union)} =`, d.iou);
    return svg;
  }

  /* ---- state 6: lower-confidence marks, on a real slice, and what training and scoring do with them ---- */
  function unsurePicture(){
    const svg = svgOf(W, H, 'A slice with sure masks and dashed lower-confidence tendon marks, and how training and scoring treat them'); host.append(svg);
    const ph = H, pw = Math.round(ph * 1.25);
    picture(svg, A + 'unsure-084.jpg', 0, 0, pw, ph, { us: true, plain: A + 'unsure-084-plain.jpg' });
    const kx = pw + 56, fds = structOf('fds'), lc = lighten(fds.fill, 0.55);
    // the two kinds of outline, as they look on the picture
    const sw = (y, dash) => {
      svg.append(el('rect', { x: kx, y: y - 14, width: 32, height: 20, rx: 2, fill: '#111' }));
      svg.append(el('rect', { x: kx + 5, y: y - 9, width: 22, height: 10, fill: dash ? 'none' : fds.fill, 'fill-opacity': .5,
        stroke: dash ? lc : fds.fill, 'stroke-width': dash ? 1.5 : 2, 'stroke-dasharray': dash ? '3 2' : null }));
    };
    sw(16, false); label(svg, kx + 48, 16, 'solid: the lab is sure (here the FDS)', { size: 17, color: 'ink', anchor: 'start' });
    sw(46, true); label(svg, kx + 48, 46, 'dashed: lower confidence, the tendon may not be there', { size: 17, color: 'ink', anchor: 'start' });
    // what the model is told inside a dashed area
    const c0 = kx, c1 = kx + 300, c2 = kx + 470, top = 96;
    svg.append(el('line', { x1: kx, x2: W, y1: top - .5, y2: top - .5, stroke: rule }));
    label(svg, c0, top + 26, 'The model says, inside a dashed area', { size: DS.small, color: 'gray', anchor: 'start' });
    label(svg, c1, top + 26, 'In training', { size: DS.small, color: 'gray', anchor: 'start' });
    label(svg, c2, top + 26, 'In Dice and IoU', { size: DS.small, color: 'gray', anchor: 'start' });
    [['that tendon', 'right, no cost', false], ['background', 'right, no cost', false], ['any other structure', 'wrong, it costs', true]]
      .forEach(([a, b, bad], i) => {
        const y = top + 40 + i * 38;
        svg.append(el('line', { x1: kx, x2: W, y1: y - .5, y2: y - .5, stroke: rule }));
        label(svg, c0, y + 25, a, { size: 17, color: 'ink', anchor: 'start' });
        label(svg, c1, y + 25, b, { size: 17, color: bad ? 'tuned' : 'ink', anchor: 'start' });
        label(svg, c2, y + 25, 'not counted', { size: 17, color: 'ink2', anchor: 'start' });
      });
    return svg;
  }

  const figs = [windowPicture(), stepPicture(), personGrid(), scanGrid(), dicePicture(), unsurePicture()];
  const per = R2.folds.person.map(f => f.test.length), nS = R2.totals.scans;
  $('#tr-t1').textContent = `${R2.folds.person.length}, one per person`;
  $('#tr-t1b').textContent = `${nS - Math.max(...per)} to ${nS - Math.min(...per)} scans of five people`;
  $('#tr-t2').textContent = `${R2.folds.balanced.length}`;
  $('#tr-t2b').textContent = `${nS - R2.folds.balanced[0].test.length} scans`;
  $('#tr-t2c').textContent = `${R2.folds.balanced[0].test.length} scans, mixed people and fingers`;
  const WS = R2.totals.withStruct, SL = R2.totals.slicesWith;
  $('#tr-u1').textContent = `on ${WS.unsureFdp} of ${nS} scans, ${fmt(SL.unsureFdp)} slices`;
  $('#tr-u2').textContent = `on ${WS.unsureFds} of ${nS} scans, ${fmt(SL.unsureFds)} slices`;
  const dd = TR_DATA.dice;
  $('#tr-p4').textContent = `Both scores compare the two masks; IoU is the stricter one and always lower. On this slice the model draws the FDP ${dd.model > dd.hand ? 'a little larger' : 'a little smaller'} than the hand-made mask.`;
  const src = [
    `Right ring finger of person C, slice ${TR_DATA.train.slice}; one real draw of the training changes, with blur and noise both shown.`,
    `Right ring finger of person C, slice ${TR_DATA.train.slice}; the model's mask is from the model that never saw person C.`,
    `The ${nS} labeled scans of ${R2.totals.people} people; each model is trained anew from the same starting point.`,
    `The same ${nS} scans; the two fingers scanned twice (right middle of person D, left middle of person E) stay in one fold.`,
    `Right ring finger of person C, slice ${TR_DATA.dice.slice}, FDP; the model that never saw person C.`,
    'Right ring finger of person C, slice 84, 14.1 mm from the knuckle; masks as the lab drew them.',
  ];
  function draw(st){
    figs.forEach((s, i) => s.style.display = i === st ? '' : 'none');
    $$('#tr-text p, #tr-side > *').forEach(p => p.style.display = +p.dataset.s === st ? '' : 'none');
    $('#tr-src').textContent = src[st];
  }
  hooks['s-train'] = draw;
  draw(0);
})();
