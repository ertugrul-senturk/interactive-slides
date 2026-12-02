(function(){
  const fig = $('#nt-fig'); if (!fig) return;
  const chart = $('#nt-chart');
  // ---------------------------------------------------------------- numbers, all from R2 (any 3D part may be missing)
  const RUNS = R2.runs || {}, PAIRS = R2.pairs || {};
  const FALLBACK = { base: 'Base', context: 'Context', resenc: 'nnU-Net ResEnc-L', nnf: 'nnFoundation CNN' };
  const ORDER = ['base', 'context', 'resenc', 'nnf'];                     // R2.runOrder lists only scored runs
  const test = (k, t = 'person') => (RUNS[k] && RUNS[k][t]) || null;      // null while a run is being scored
  const name = k => (RUNS[k] && RUNS[k].label) || FALLBACK[k];
  const mean = (k, m = 'dice', t = 'person') => { const r = test(k, t); return r && r[m] ? r[m].mean5 : null; };
  // the pair a-b on one test, from R2.pairs ('a-b', or 'b-a' turned around); null when not scored
  function pair(a, b, t = 'person'){
    const p = PAIRS[`${a}-${b}`] && PAIRS[`${a}-${b}`][t];
    if (p) return p;
    const q = PAIRS[`${b}-${a}`] && PAIRS[`${b}-${a}`][t];
    return q ? { scans: q.scans, change: -q.change, se: q.se, better: q.scans - q.better, iou: -q.iou } : null;
  }
  const f3 = v => (+v).toFixed(3), sgn = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(3);
  const NOISE = 0.015;    // BRIEF2: a difference under about 0.015 cannot be told apart from noise
  const nScans = R2.totals.scans;

  // ---------------------------------------------------------------- the 3D block (round 2 plan)
  // nnU-Net ResEnc-L as planned for the 16 scans (shared by nnunet_resenc and nnfound_cnn; BlueHive training logs
  // of Dataset502_TendonRound2): patch [slices, depth px, width px] = [112, 160, 224] at [0.1632, 0.04, 0.04] mm
  const PATCH = { slices: 112, sliceMm: 0.16321, depthPx: 160, widthPx: 224, pxMm: 0.04 };
  const blockLen = PATCH.slices * PATCH.sliceMm, blockD = PATCH.depthPx * PATCH.pxMm, blockW = PATCH.widthPx * PATCH.pxMm;
  const mm1 = v => v.toFixed(1);
  // slice 100 of the right ring finger, the same picture as s-why2d (why/why.json; block placed by r2_why.py)
  const SLICE = { w: 19.1, d: 13.32, block: [8.653, 2.355] };
  // the slice of the finger chart and what the context recipe sees around it (as s-recipes: 1.5 to 32 mm)
  const AT = 33.44, NEAR = 0.33, FAR = [1.5, 4, 8, 16, 32];

  const red = css('--tuned'), ink = css('--ink'), ink2 = css('--ink-2'), ink3 = css('--ink-3'), tok = css('--token'), tokLine = css('--token-line');
  const vline = (svg, x, y1, y2, o = {}) => svg.append(el('line', { x1: x, x2: x, y1, y2, stroke: o.c || red, 'stroke-width': o.w || DS.stroke, 'stroke-opacity': o.op || 1 }));

  let svg1 = null;
  function drawWhat(){
    if (svg1){ fig.replaceChildren(svg1); return; }
    const W = 640, H = 440;
    const svg = svgOf(W, H, 'Along the finger: the 3D block against the slices the context model sees; across one slice: the block against the whole slice');
    fig.replaceChildren(svg);
    // along the finger
    tx(svg, 0, 15, 'Along the finger', `font-size:16px;fill:${ink};font-weight:600`, 'start');
    const top = 28;
    const P = drawFinger(svg, { x: 0, y: top, w: W, ends: true, depth: [0.8, 8.2], marks: 28, tracks: false, names: false, ruler: true,
                                labels: { picture: 'side view', ruler: 'mm from\nthe knuckle' } });
    const lo = Math.max(0, AT - blockLen / 2), hi = Math.min(FINGER.lengthMm, AT + blockLen / 2);
    const a = P.x(lo), b = P.x(hi), y0 = P.yTop, y1 = P.y(Math.min(0.8 + blockD, 8.2));
    svg.append(el('rect', { x: a, y: y0 + 0.75, width: b - a, height: y1 - y0 - 0.75, fill: 'none', stroke: css('--white'), 'stroke-width': DS.stroke }));
    FAR.flatMap(d => [AT - d, AT + d]).filter(m => m >= 0 && m <= FINGER.lengthMm)
      .forEach(m => vline(svg, P.x(m), P.yTop, P.yBottom, { w: 1.25, op: 0.45 }));
    [-NEAR, 0, NEAR].forEach(d => vline(svg, P.x(AT + d), P.yTop, P.yBottom));
    // the block's length in the marks row: a gray dimension line, broken around its label
    const ym = P.marks.y, t = label(svg, (a + b) / 2, ym + 5, `${mm1(blockLen)} mm`, { size: DS.small });
    const bb = t.getBBox();
    [[a, bb.x - 8], [bb.x + bb.width + 8, b]].forEach(([p, q]) => { if (q > p) svg.append(el('line', { x1: p, x2: q, y1: ym, y2: ym, stroke: ink3, 'stroke-width': DS.stroke })); });
    [a, b].forEach(p => vline(svg, p, ym - 5, ym + 5, { c: ink3 }));
    // across one slice
    const yS = P.bottom + 36;
    tx(svg, 0, yS, 'Across one slice', `font-size:16px;fill:${ink};font-weight:600`, 'start');
    const ph = H - yS - 14, k = ph / SLICE.d, pw = SLICE.w * k, py = yS + 14;
    picture(svg, '2026-12-tendon/why/slice-100-whole.jpg', 0, py, pw, ph, { us: true, plain: '2026-12-tendon/why/slice-100-whole-plain.jpg' });
    svg.append(el('rect', { x: .75, y: py + .75, width: pw - 1.5, height: ph - 1.5, fill: 'none', stroke: red, 'stroke-width': DS.stroke }));
    svg.append(el('rect', { x: SLICE.block[0] * k, y: py + SLICE.block[1] * k, width: blockW * k, height: blockD * k, fill: 'none', stroke: css('--white'), 'stroke-width': DS.stroke }));
    // its key, to the right of the picture
    const kx = pw + 32, kRows = [
      [{ stroke: red, fill: 'none' }, 'My models read the whole slice:', `${mm1(SLICE.w)} × ${mm1(SLICE.d)} mm, at 0.02 mm`],
      [{ block: true }, 'One 3D block covers', `${mm1(blockW)} × ${mm1(blockD)} mm, at ${PATCH.pxMm} mm`],
      [{ stroke: red, fill: 'none', line: true }, 'Along the finger, context sees', `the slice, 2 neighbors, 10 far slices`],
    ];
    kRows.forEach(([s, l1, l2], i) => {
      const cy = py + 22 + i * (ph - 30) / 2.4;
      if (s.line) vline(svg, kx + 9, cy - 9, cy + 9);
      else if (s.block){ svg.append(el('rect', { x: kx, y: cy - 9, width: 20, height: 18, rx: 2, fill: '#000' })); svg.append(el('rect', { x: kx + 4, y: cy - 5, width: 12, height: 10, fill: 'none', stroke: css('--white'), 'stroke-width': DS.stroke })); }
      else svg.append(el('rect', { x: kx + .75, y: cy - 8, width: 18, height: 16, rx: 2, fill: 'none', stroke: s.stroke, 'stroke-width': DS.stroke }));
      tx(svg, kx + 30, cy + 5, l1, `font-size:16px;fill:${ink}`, 'start');
      tx(svg, kx + 30, cy + 26, l2, `font-size:15.5px;fill:${ink2}`, 'start');
    });
    const used = Math.ceil(py + ph + 1);
    svg.setAttribute('height', used); svg.setAttribute('viewBox', `0 0 ${W} ${used}`);
    svg1 = svg;
  }

  // ---------------------------------------------------------------- state 2: structure by structure
  const STRUCTS = (R2.structs || ['proximal', 'middle', 'distal', 'fdp', 'fds', 'dip', 'pip']);
  function drawStructs(){
    const c = test('context'), f = test('nnf');
    if (!c || !f){ chart.innerHTML = ''; return; }
    const rows = [];
    STRUCTS.forEach((s, i) => {
      if (i) rows.push({ sp: true });
      const st = structOf(s);
      rows.push({ n: swatch(s) + st.plain, tag: 'context', v: c.dice[s], c: 't', pr: true, x: [f3(c.iou[s])] });
      rows.push({ n: '', tag: '3D', v: f.dice[s], c: 'g', pr: true, x: [f3(f.iou[s])] });
    });
    barChart(chart, { cols: { name: 170, tag: 76, bar: 290, val: 64, extra: [80] }, fmt: f3,
      head: [`Dice, ${name('context')} against ${name('nnf')}`, 'IoU'], rows });
    chart.classList.add('dense');
  }

  // ---------------------------------------------------------------- sentences, built from what R2 holds
  const P = pair('nnf', 'context');
  const small = P && Math.abs(P.change) < Math.max(NOISE, 2 * P.se);
  const lead = P ? `On the mean of the five it is ${P.change >= 0 ? 'ahead of' : 'behind'} context by ${f3(Math.abs(P.change))}, with a standard error of ${f3(P.se)}, and better on ${P.better} of ${P.scans} scans` +
    (small ? `: slightly ${P.change >= 0 ? 'ahead' : 'behind'}, about the size of the noise.` : '.') : '';
  // what the pretrained weights add to the same 3D network
  function pretrainText(){
    const r = mean('resenc'), f = mean('nnf');
    if (r == null || f == null) return '';
    const pr = pair('nnf', 'resenc');
    return `Trained from scratch, the same network reaches ${f3(r)}, so the pretrained weights add ${sgn(f - r)}` + (pr ? ` (standard error ${f3(pr.se)}).` : '.');
  }
  function structsText(){
    const c = test('context'), f = test('nnf');
    if (!c || !f) return '';
    const BONES = ['proximal', 'middle', 'distal'];
    const plainList = ks => {
      const all3 = BONES.every(b => ks.includes(b));
      const n = (all3 ? ['the three bones'] : []).concat(ks.filter(k => !(all3 && BONES.includes(k)))
        .map(k => 'the ' + structOf(k).plain.replace(/^(Proximal|Middle|Distal) /, m => m.toLowerCase())));
      return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0];
    };
    const d = s => f.dice[s] - c.dice[s];
    const ahead = STRUCTS.filter(s => d(s) >= NOISE), behind = STRUCTS.filter(s => -d(s) >= NOISE);
    const level = STRUCTS.filter(s => !ahead.includes(s) && !behind.includes(s));
    const span = ks => { const v = ks.map(s => Math.abs(d(s))).sort((a, b) => a - b); const a = v[0].toFixed(2), b = v[v.length - 1].toFixed(2); return a === b ? `about ${a}` : `${a} to ${b}`; };
    const parts = [];
    if (ahead.length) parts.push(`ahead on ${plainList(ahead)}, by ${span(ahead)}`);
    if (behind.length) parts.push(`behind on ${plainList(behind)}, by ${span(behind)}`);
    if (level.length) parts.push(`level on ${plainList(level)}`);
    const s1 = parts.length ? `Structure by structure, the pretrained 3D network is ${parts.join('; ')}.` : '';
    return [s1, lead, pretrainText()].filter(Boolean).map(t => `<p>${t}</p>`).join('');
  }

  const SRC_STOP = 'The 3D runs stop by a rule that watches the held-out person, which favors them slightly; my DINOv3 runs have a fixed length.';
  const STATES = [
    { draw: () => { drawWhat(); },
      text: () => `<p>The two 3D networks we compared earlier read a block of the stack at once. Along the finger, one block covers ${mm1(blockLen)} mm without gaps; across, it covers under half of the slice.</p>`,
      facts: [['Network', 'nnU-Net ResEnc-L, 3D'], ['Pretrained', 'nnFoundation CNN, DKFZ 2026'], ['On', '2.1 million CT, MRI and PET volumes, no ultrasound'], ['Block', `${mm1(blockLen)} mm along, ${mm1(blockW)} × ${mm1(blockD)} mm across`]],
      src: 'Right ring finger, person C, slice 100. Block as nnU-Net plans it for these scans (Isensee et al. 2024); nnFoundation: Ulrich Harsy et al. 2026.' },
    { draw: drawStructs, text: structsText, src: SRC_STOP },
  ];

  function draw(s){
    const st = STATES[s];
    const what = s === 0;
    fig.style.display = what ? '' : 'none';
    chart.style.display = what ? 'none' : '';
    chart.classList.remove('dense', 'tall');
    st.draw();
    $('#nt-text').innerHTML = st.text();
    $('#nt-foot').style.display = st.facts ? '' : 'none';
    if (st.facts) $('#nt-facts').innerHTML = st.facts.map(([l, v]) => `<span class="fl">${l}</span><span class="fv">${v}</span>`).join('');
    const band = $('#nt-band');
    band.style.display = st.band ? '' : 'none';
    band.innerHTML = (st.band || []).map(t => `<p>${t}</p>`).join('');
    $('#nt-src').textContent = st.src;
  }
  // speaker notes: the same sentences as the slide, so they follow R2
  const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const sents = h => plain(h).split(/(?<=\.) (?=[A-Z])/);
  $('#nt-notes').textContent = `Back to the two 3D networks we compared earlier. A 3D network reads a block of the stack at once, here ${mm1(blockLen)} millimeters along the finger without gaps, where our context model sees the slice, its two neighbors and ten far slices up to 32 millimeters away. Across, the block covers ${mm1(blockW)} by ${mm1(blockD)} millimeters of a slice that is ${mm1(SLICE.w)} wide. ` +
    `ResEnc-L was trained from scratch; nnFoundation CNN is the same network started from weights that DKFZ pretrained on CT, MRI and PET volumes, never on ultrasound. ` +
    `Step two, structure by structure. ${plain(structsText())}`;
  hooks['s-nets'] = draw;
  draw(0);
})();
