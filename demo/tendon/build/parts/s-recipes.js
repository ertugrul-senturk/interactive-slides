(function(){
  const host = $('#rc-fig'); if (!host) return;
  // what each recipe gives the model for slice 200 of the shared finger, computed the way
  // scripts/train_ladder.py computes it (demo/tendon/r2_recipes.py writes the next line)
  // LAD start
  const LAD = {"scan":"2026-10-24_113640","slice":200,"mm":33.44,"scanEndMm":67.71,"scanSlices":406,"near":[33.1,33.44,33.76],"far":[{"offMm":-2.0,"mm":31.43,"ok":true},{"offMm":2.0,"mm":35.43,"ok":true},{"offMm":-4.0,"mm":29.43,"ok":true},{"offMm":4.0,"mm":37.51,"ok":true},{"offMm":-8.0,"mm":25.43,"ok":true},{"offMm":8.0,"mm":41.35,"ok":true},{"offMm":-16.0,"mm":17.42,"ok":true},{"offMm":16.0,"mm":49.36,"ok":true},{"offMm":-32.0,"mm":1.51,"ok":true},{"offMm":32.0,"mm":65.39,"ok":true}],"aux":{"proximal":{"fromMm":0.0,"toMm":28.43,"share":null},"middle":{"fromMm":29.09,"toMm":54.36,"share":0.172},"distal":{"fromMm":55.36,"toMm":66.73,"share":null},"fdp":{"fromMm":0.0,"toMm":56.04,"share":0.597},"fds":{"fromMm":0.0,"toMm":38.35,"share":0.872}},"pos":{"mmFromStart":33.44,"mmToEnd":34.27,"share":0.494}};
  // LAD end
  const RUN = R2.runs, B = RUN.base, C = RUN.context, PAIR = R2.pairs['context-base'];
  const f3 = v => (+v).toFixed(3), sgn = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(3);
  const mm1 = v => v.toFixed(1) + ' mm', mmH = v => v.toFixed(1) + '&nbsp;mm';
  const pct = v => Math.round(v * 100) + '%';
  const TESTS = [['person', 'Leave one person out'], ['balanced', 'Balanced folds']].filter(([t]) => B[t] && C[t]);

  // the finger chart, to scale; the whole scan fits, and a value column of VC px stays free on the right
  const W = 1078, GUT = 136, VC = 56, ROW = 28, FIG_H = 316;
  const K = (W - GUT - VC) / LAD.scanEndMm;
  const red = css('--tuned'), ink3 = css('--ink-3');
  const line = (svg, x, y1, y2, o = {}) => svg.append(el('line', { x1: x, x2: x, y1, y2, stroke: o.c || red, 'stroke-width': o.w || DS.stroke, 'stroke-opacity': o.op || 1 }));
  const gutter = (svg, y, s, c = 'ink2') => label(svg, GUT - 16, y + 5, s, { size: DS.small, color: c, anchor: 'end' });
  const value = (svg, y, s, c = 'ink') => label(svg, W, y + 5, s, { size: DS.small, color: c, anchor: 'end' });

  function finger(desc, extra){
    const svg = svgOf(W, 10, desc); host.replaceChildren(svg);     // in the page, so labels can be measured
    const P = drawFinger(svg, { x: 0, y: 0, w: GUT + FINGER.lengthMm * K, ends: true, depth: [1.2, 7.5], marks: ROW,
                                tracks: true, ruler: true, labels: { ruler: 'mm' } });
    P.extra = P.bottom + ROW / 2;
    const H = P.bottom + (extra ? ROW : 0);
    svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const x = P.x(LAD.mm);
    LAD.near.forEach(m => line(svg, P.x(m), P.yTop, P.yBottom));
    line(svg, x, P.marks.top + P.marks.h, P.stripY.fds + 10);
    return { svg, P, x };
  }
  // a dimension line from a to b (px) at y, broken where its labels sit
  function dim(svg, y, a, b, c, gaps){
    let x0 = a;
    for (const [g0, g1] of gaps.concat([[b, b]])){ svg.append(el('line', { x1: x0, x2: g0, y1: y, y2: y, stroke: c, 'stroke-width': DS.stroke })); x0 = g1; }
    [a, b].forEach(p => line(svg, p, y - 5, y + 5, { c }));
  }

  const runsHTML = on => `<div class="runs">` + [
    ['Base', 'the slice and its two neighbors'],
    ['Context', 'the same, plus ten far slices, how far along each structure the slice is, and where it is in the scan'],
  ].map(([n, t], i) => `<div${i === on ? ' class="on"' : ''}><b>${n}</b>${t}</div>`).join('') + '</div>';

  // the context figure: far slices; with full, also the place along each structure and in the scan
  function context(full){
    host.classList.add('plate');
    const { svg, P, x } = finger(full ? 'Context: the slice, ten far slices, its place along each structure and in the scan'
                                      : 'Context: the slice and ten far slices, drawn to scale on the finger', full);
    LAD.far.forEach(d => line(svg, P.x(d.mm), P.yTop, P.yBottom, { w: 1.25, op: 0.7 }));
    LAD.far.forEach(d => label(svg, P.x(d.mm), P.marks.y + 5, String(Math.abs(d.offMm)), { size: DS.small, color: 'tuned' }));
    gutter(svg, P.marks.y, 'mm away');
    if (!full) return;
    // its place along each structure it lies in: a dot on the track, the share in the value column
    [['bones', 'middle'], ['fdp', 'fdp'], ['fds', 'fds']].forEach(([t, k]) => {
      if (LAD.aux[k].share == null) return;
      svg.append(el('circle', { cx: x, cy: P.stripY[t], r: 4.5, fill: red, stroke: css('--white'), 'stroke-width': 1.5 }));
      value(svg, P.stripY[t], pct(LAD.aux[k].share));
    });
    label(svg, W, P.names, 'along it', { size: DS.small, color: 'gray', anchor: 'end' });
    // its place in the scan: mm from the start and to the end, in a row under the ruler
    const y = P.extra, x0 = P.x(0), xe = P.x(LAD.scanEndMm);
    const l1 = label(svg, (x0 + x) / 2, y + 5, `${mm1(LAD.pos.mmFromStart)} from the start`, { size: DS.small });
    const l2 = label(svg, (x + xe) / 2, y + 5, `${mm1(LAD.pos.mmToEnd)} to the end`, { size: DS.small });
    const gap = t => { const b = t.getBBox(); return [b.x - 8, b.x + b.width + 8]; };
    dim(svg, y, x0, xe, ink3, [gap(l1), gap(l2)]);
    line(svg, x, y - 7, y + 7, { w: 2 });
    gutter(svg, y, 'in the scan');
  }
  const farMax = Math.max(...LAD.far.map(d => d.offMm)), farMin = Math.min(...LAD.far.map(d => Math.abs(d.offMm)));

  const STATES = [
    { draw(){
        host.classList.add('plate');
        const { svg, P, x } = finger('Base: the slice and its two neighbors, drawn to scale on the finger');
        label(svg, x, P.marks.y + 5, `the slice and its two neighbors, ${f2((LAD.near[2] - LAD.near[0]) / 2)} mm before and after`, { size: DS.small, color: 'tuned' });
      },
      text: () => `<p>The base recipe is the model of the first app. It sees one slice and the two slices next to it. On this ${Math.round(FINGER.lengthMm)}&nbsp;mm finger that is almost a single line.</p>`,
      side: () => runsHTML(0),
      src: () => `Right ring finger, person C, slice ${LAD.slice} at ${mm1(LAD.mm)} from the knuckle, drawn to scale. The neighbors are two slices away.`,
    },
    { draw: () => context(false),
      text: () => `<p>From one thin slice the model cannot always tell whether it is in the proximal or the middle bone, or whether the FDS has already ended. The context recipe also sees ten slices further along the finger, ${farMin} to ${farMax}&nbsp;mm before and after.</p>`,
      side: () => runsHTML(1),
      src: () => `Far slices ${LAD.far.filter(d => d.offMm > 0).map(d => d.offMm).join(', ')} mm before and after the slice, drawn to scale.`,
    },
    { draw: () => context(true),
      text: () => `<p>In training it learns how far along each structure the slice is, here ${pct(LAD.aux.fds.share)} of the way along the FDS. It is also told where the slice is in the scan, ${mmH(LAD.pos.mmFromStart)} from the start and ${mmH(LAD.pos.mmToEnd)} to the end. Both help it place the slice on the finger.</p>`,
      side: () => runsHTML(1),
      src: () => `“Along it”: the share of the structure that lies before the slice, learned in training. The place in the scan is given as input.`,
    },
    { draw(){
        host.classList.remove('plate');
        const rows = TESTS.flatMap(([t, name]) => [{ grp: `${name}, ${C[t].scans} scans` },
          { n: 'Base', v: B[t].dice.mean5, c: 'k', nc: true, x: [f3(B[t].iou.mean5)] },
          { n: 'Context', v: C[t].dice.mean5, c: 't', nc: true, x: [f3(C[t].iou.mean5)] }]);
        barChart(host, { cols: { name: 200, bar: 720, val: 90, extra: [110] }, fmt: f3,
          head: ['Mean Dice of the five structures, people or scans the model never saw', 'IoU'], rows });
      },
      text: () => {
        const d0 = B.person.dice, d1 = C.person.dice;
        const big = R2.five.slice().sort((a, b) => (d1[b] - d0[b]) - (d1[a] - d0[a]))[0];
        return `<p>Context scores a little higher on both tests, by ${f3(PAIR.person.change)} Dice with one person out and ${f3(PAIR.balanced.change)} in the balanced folds. IoU rises by about the same. Most of the gain is in the ${structOf(big).plain.toLowerCase()}, ${f2(d0[big])} to ${f2(d1[big])}. Context is the model in the app now.</p>`;
      },
      side: () => `<div class="facts">` + TESTS.map(([t, name]) => {
          const q = PAIR[t];
          return `<span class="fl">${name}</span><span class="fv num">${sgn(q.change)} Dice, ${sgn(q.iou)} IoU<br>± ${f3(q.se)}, better on ${q.better} of ${q.scans} scans</span>`;
        }).join('') + `</div>`,
      src: () => `One training per fold; ± is the standard error of the change over the 16 scans.`,
    },
  ];

  function draw(s){
    const st = STATES[s];
    host.style.height = FIG_H + 'px';
    host.classList.remove('bars', 'num'); host.style.gridTemplateColumns = ''; host.style.width = '';
    host.replaceChildren();
    st.draw();
    $('#rc-text').innerHTML = st.text();
    $('#rc-side').innerHTML = st.side();
    $('#rc-src').textContent = st.src();
  }
  hooks['s-recipes'] = draw;
  draw(0);
})();
