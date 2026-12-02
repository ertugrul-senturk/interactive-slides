(function(){
  const host = $('#ld-fig'); if (!host) return;
  // written from public/decks/2026-12-tendon/results/results.json (demo/tendon/results_assets.py), computed the
  // way scripts/train_ladder.py computes them for slice 200 of the right ring finger (the shared scene)
  const LAD = {"slice":200,"mm":33.44,"scanEndMm":67.71,"scanSlices":406,"near":[33.1,33.44,33.76],
    "far":[-1.5,1.5,-4,4,-8,8,-16,16,-32,32].map((o, i) => ({ offMm: o, mm: [31.94,34.93,29.43,37.51,25.43,41.35,17.42,49.36,1.51,65.39][i] })),
    "aux":{"middle":{"fromMm":29.09,"toMm":54.52,"share":0.171},"fdp":{"fromMm":0,"toMm":55.53,"share":0.602},"fds":{"fromMm":0,"toMm":38.52,"share":0.868}},
    "pos":{"mmFromStart":33.44,"mmToEnd":34.27,"share":0.494},"cutStartMm":15,"cutEndMm":8};

  // the finger chart, to scale; the whole scan (a little past the labeled stretch) fits, and a value column
  // of VC px stays free on the right for the numbers of a row (R2, R3)
  const W = 1078, GUT = 136, VC = 56, ROW = 28;
  const K = (W - GUT - VC) / LAD.scanEndMm;
  const red = css('--tuned'), ink3 = css('--ink-3');
  const pct = v => Math.round(v * 100) + '%';
  const mm1 = v => v.toFixed(1) + ' mm';
  const line = (svg, x, y1, y2, o = {}) => svg.append(el('line', { x1: x, x2: x, y1, y2, stroke: o.c || red, 'stroke-width': o.w || DS.stroke, 'stroke-opacity': o.op || 1 }));
  const gutter = (svg, y, s, c = 'ink2') => label(svg, GUT - 16, y + 5, s, { size: DS.small, color: c, anchor: 'end' });
  const value = (svg, y, s, c = 'ink') => label(svg, W, y + 5, s, { size: DS.label, color: c, anchor: 'end' });

  function base(desc){
    const svg = svgOf(W, 10, desc); host.replaceChildren(svg);   // in the page, so labels can be measured
    const P = drawFinger(svg, { x: 0, y: 0, w: GUT + FINGER.lengthMm * K, ends: true, depth: [1.2, 7.5], marks: ROW,
                                tracks: true, ruler: true, labels: { ruler: 'mm' } });
    P.extra = P.bottom + ROW / 2;                    // one more row under the ruler (R3: the cuts in training)
    const H = P.bottom + ROW;
    svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // what every run sees: the slice (through the picture and the tracks; it pauses in the marks row) and its
    // two neighbors 0.33 mm away (picture only)
    const x = P.x(LAD.mm), trackEnd = P.stripY.fds + 10;
    LAD.near.forEach(m => line(svg, P.x(m), P.yTop, P.yBottom));
    line(svg, x, P.marks.top + P.marks.h, trackEnd);
    return { svg, P, x };
  }
  const farLines = (svg, P, op) => LAD.far.forEach(d => line(svg, P.x(d.mm), P.yTop, P.yBottom, { w: 1.25, op }));
  // a dimension line from a to b (px) at y, broken where its labels sit
  function dim(svg, y, a, b, c, gaps = []){
    let x0 = a;
    for (const [g0, g1] of gaps.concat([[b, b]])){ svg.append(el('line', { x1: x0, x2: g0, y1: y, y2: y, stroke: c, 'stroke-width': DS.stroke })); x0 = g1; }
    [a, b].forEach(p => line(svg, p, y - 5, y + 5, { c }));
  }

  const STATES = [
    { run: 'R0', adds: "the app's recipe: the slice and two neighbors",
      draw(){
        const { svg, P, x } = base('R0: the slice and its two neighbors, drawn to scale on the finger');
        label(svg, x, P.marks.y + 5, `the slice and its two neighbors, ${f2((LAD.near[2] - LAD.near[0]) / 2)} mm before and after`, { size: DS.small, color: 'tuned' });
        return svg;
      },
      text: `Drawn to scale on this ${Math.round(FINGER.lengthMm)} mm finger, the three slices are almost one line. From so little it can be hard to tell which bone the slice is in, or whether the FDS has ended.`,
      src: `Right ring finger, person C, slice ${LAD.slice} at ${mm1(LAD.mm)} from the knuckle, drawn to scale. The neighbors are two slices away.`,
    },
    { run: 'R1', adds: '+ ten slices far along the finger',
      draw(){
        const { svg, P } = base('R1: the slice, its neighbors and ten far slices, drawn to scale');
        farLines(svg, P, 0.7);
        LAD.far.forEach(d => label(svg, P.x(d.mm), P.marks.y + 5, String(Math.abs(d.offMm)), { size: DS.small, color: 'tuned' }));
        gutter(svg, P.marks.y, 'mm away');
        return svg;
      },
      text: `R1 also sees ten slices 1.5 to 32 mm before and after, through a small module after the backbone. A joint or the end of the FDS can then be in view even when the slice itself shows neither.`,
      src: `Far slices: two attention layers over coarse summaries; the last starts at zero, so R1 starts as R0. In training the distances vary by up to 25%.`,
    },
    { run: 'R2', adds: '+ predicts its place in each structure',
      draw(){
        const { svg, P, x } = base('R2: how far along each structure the slice lies, on the tracks');
        farLines(svg, P, 0.3);
        [['bones', 'middle'], ['fdp', 'fdp'], ['fds', 'fds']].forEach(([t, k]) => {
          const y = P.stripY[t];
          svg.append(el('circle', { cx: x, cy: y, r: 4.5, fill: red, stroke: css('--white'), 'stroke-width': 1.5 }));
          value(svg, y, pct(LAD.aux[k].share));
        });
        label(svg, W, P.names, 'along it', { size: DS.small, color: 'gray', anchor: 'end' });
        return svg;
      },
      text: `R2 must also say, for every structure, whether the slice lies inside it and how far along. These answers are only an extra training target, meant to make the model keep track of where it is.`,
      src: `Targets per structure: inside or not, share of the way, mm from its start and to its end, from the hand-made masks.`,
    },
    { run: 'R3', adds: '+ told where the slice is in the scan',
      draw(){
        const { svg, P, x } = base('R3: the slice position in the scan, and the random cuts used in training');
        farLines(svg, P, 0.3);
        const y = P.marks.y, x0 = P.x(0), xe = P.x(LAD.scanEndMm);
        const l1 = label(svg, (x0 + x) / 2, y + 5, `${mm1(LAD.pos.mmFromStart)} from the start`, { size: DS.small });
        const l2 = label(svg, (x + xe) / 2, y + 5, `${mm1(LAD.pos.mmToEnd)} to the end`, { size: DS.small });
        const gap = t => { const b = t.getBBox(); return [b.x - 8, b.x + b.width + 8]; };
        dim(svg, y, x0, xe, ink3, [gap(l1), gap(l2)]);
        line(svg, x, y - 7, y + 7, { w: 2 });
        gutter(svg, y, 'in the scan');
        value(svg, y, pct(LAD.pos.share));
        // the stretches training may cut away (from R1 on): a quiet second row
        const yc = P.extra, a = P.x(LAD.cutStartMm), b = P.x(LAD.scanEndMm - LAD.cutEndMm);
        [[x0, a], [b, xe]].forEach(([p, q]) => {
          svg.append(el('line', { x1: p, x2: q, y1: yc, y2: yc, stroke: ink3, 'stroke-width': 3 }));
          [p, q].forEach(v => line(svg, v, yc - 5, yc + 5, { c: ink3 }));
        });
        label(svg, a + 8, yc + 5, `0 to ${LAD.cutStartMm} mm`, { size: DS.small, color: 'gray', anchor: 'start' });
        label(svg, b - 8, yc + 5, `0 to ${LAD.cutEndMm} mm`, { size: DS.small, color: 'gray', anchor: 'end' });
        gutter(svg, yc, 'cut in training', 'gray');
        return svg;
      },
      text: `R3 is also told where the slice lies in the scan. Scans start and end at different places, so from R1 on, training cuts random lengths off both ends: the position is a hint, not an address.`,
      src: `Whole scan: ${LAD.scanSlices} slices, ${mm1(LAD.scanEndMm)}. In training 7 of 10 crops come from a scan cut at both ends; 1 step in 5 leaves the position out.`,
    },
  ];

  const svgs = [];
  function draw(s){
    svgs[s] = svgs[s] || STATES[s].draw();
    host.replaceChildren(svgs[s]);
    $('#ld-runs').innerHTML = STATES.map((st, i) => `<div${i === s ? ' class="on"' : ''}><b>${st.run}</b>${st.adds}</div>`).join('');
    $('#ld-text').textContent = STATES[s].text;
    $('#ld-src').textContent = STATES[s].src;
  }
  hooks['s-ladder'] = draw;
  draw(0);
})();
