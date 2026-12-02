(function(){
  const host = $('#cv-chart'); if (!host || typeof R2 === 'undefined' || !R2.curve) return;
  const P = R2.curve.pooled, Pp = R2.curve.person, Pb = R2.curve.balanced;
  const f3 = v => (+v).toFixed(3);
  const sgn = v => Math.abs(v) < 5e-4 ? '0.000' : (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(3);
  const last = P.length - 1;
  const xName = i => i === last ? 'all scans' : P[i].scans + ' scans';
  const allN = P[last].scans;   // '11 to 14'
  const se = R2.runs.base.person.se5;

  // state 1: the learning curve of the mean of the five, Dice and IoU, both tests together; each test alone under it
  function curve(){
    host.className = 'chart'; host.style.width = ''; host.style.gridTemplateColumns = '';
    host.innerHTML = '';
    const W = 680, H = 380, svg = svgOf(W, H, 'Mean Dice and IoU of the five against the number of training scans');
    host.append(svg);
    const ink = css('--ink'), ink2 = css('--ink-2'), ink3 = css('--ink-3'), red = css('--tuned'), redL = css('--tuned-line');
    const yT = 58, yB = 240, ax = 64, xs = [190, 405, 620];
    const y = v => yB - (yB - yT) * v;
    tx(svg, 0, 18, 'Mean of the five structures, both tests', `font-size:16px;fill:${ink3}`, 'start');
    svg.append(el('line', { x1: 0, x2: W, y1: 29.25, y2: 29.25, stroke: ink, 'stroke-width': 1.5 }));
    // axis from 0
    svg.append(el('line', { x1: ax, x2: ax, y1: yT, y2: yB, stroke: ink3, 'stroke-width': 1 }));
    svg.append(el('line', { x1: ax, x2: W, y1: yB + .5, y2: yB + .5, stroke: ink3, 'stroke-width': 1 }));
    [0, 0.5, 1].forEach(v => {
      svg.append(el('line', { x1: ax - 5, x2: ax, y1: y(v) + .5, y2: y(v) + .5, stroke: ink3, 'stroke-width': 1 }));
      tx(svg, ax - 10, y(v) + 5, v ? v.toFixed(1) : '0', `font-size:15px;fill:${ink3}`, 'end');
    });
    xs.forEach((x, i) => tx(svg, x, yB + 26, xName(i), `font-size:17px;fill:${ink2}`));
    tx(svg, xs[last], yB + 46, `(${allN})`, `font-size:15px;fill:${ink3}`);
    const line = (key, col, hollow) => {
      const pts = P.map((p, i) => [xs[i], y(p[key].mean5)]);
      svg.append(el('path', { d: 'M' + pts.map(p => p.join(' ')).join('L'), fill: 'none', stroke: col, 'stroke-width': 2 }));
      pts.forEach(([x, yy]) => svg.append(hollow
        ? el('circle', { cx: x, cy: yy, r: 5, fill: css('--white'), stroke: red, 'stroke-width': 1.5 })
        : el('circle', { cx: x, cy: yy, r: 6, fill: red })));
      return pts;
    };
    const iouPts = line('iou', redL, true), dicePts = line('dice', red, false);
    dicePts.forEach(([x, yy], i) => tx(svg, x, yy - 14, f3(P[i].dice.mean5), `font-size:18px;font-weight:600;fill:${ink}`));
    iouPts.forEach(([x, yy], i) => tx(svg, x, yy + 26, f3(P[i].iou.mean5), `font-size:17px;fill:${ink2}`));
    // the header names the two lines, so there is no legend box
    const kx = 386;
    svg.append(el('circle', { cx: kx + 6, cy: 13, r: 6, fill: red }));
    tx(svg, kx + 18, 18, 'Dice', `font-size:16px;fill:${ink2}`, 'start');
    svg.append(el('circle', { cx: kx + 68, cy: 13, r: 5, fill: css('--white'), stroke: red, 'stroke-width': 1.5 }));
    tx(svg, kx + 80, 18, 'IoU', `font-size:16px;fill:${ink2}`, 'start');
    // each test alone
    const y0 = 296;
    svg.append(el('line', { x1: 0, x2: W, y1: y0 + .5, y2: y0 + .5, stroke: css('--rule'), 'stroke-width': 1 }));
    tx(svg, 0, y0 + 22, 'Each test alone, Dice / IoU', `font-size:15.5px;fill:${ink3}`, 'start');
    [['One person out', Pp], ['Balanced folds', Pb]].forEach(([name, rows], r) => {
      const yy = y0 + 46 + r * 28;
      tx(svg, 0, yy, name, `font-size:17px;fill:${ink2}`, 'start');
      rows.forEach((p, i) => tx(svg, xs[i], yy, `${f3(p.dice.mean5)} / ${f3(p.iou.mean5)}`, `font-size:17px;fill:${ink2};font-variant-numeric:tabular-nums lining-nums`));
    });
  }

  // state 2: per structure, one row each, three dots on an axis from 0 to 1 (4, 8, all scans)
  function perStructure(){
    const C = { name: 180, bar: 300, extra: [100, 100] };
    host.className = 'chart bars num dr';
    host.style.gridTemplateColumns = [C.name, C.bar].concat(C.extra).map(w => w + 'px').join(' ');
    host.style.width = (C.name + C.bar + C.extra.reduce((a, b) => a + b, 0)) + 'px';
    const X = v => C.bar * v;
    const key = c => `<i class="key ${c}"></i>`;
    let h = `<div class="hd" style="grid-column:span 2"><span>Dice per structure, trained on ${key('o')}4 ${key('g')}8 ${key('t')}all scans (${allN})</span></div>` +
      `<div class="hd r">Dice, 4 → all</div><div class="hd r">IoU, 4 → all</div>`;
    STRUCT7.forEach((s, i) => {
      if (i === STRUCT.length) h += '<div class="sp"></div>';
      const v = P.map(p => p.dice[s.k]), lo = Math.min(...v), hi = Math.max(...v);
      const dots = ['o', 'g', 't'].map((c, j) => `<i class="dot ${c}" style="left:${X(v[j]).toFixed(1)}px"></i>`).join('');
      h += `<div class="nm"><span>${swatch(s.k)}${s.plain}</span></div>` +
        `<div class="tr"><i class="cn" style="left:${X(lo).toFixed(1)}px;width:${(X(hi) - X(lo)).toFixed(1)}px"></i>${dots}</div>` +
        `<div class="x">${sgn(P[last].dice[s.k] - P[0].dice[s.k])}</div><div class="x">${sgn(P[last].iou[s.k] - P[0].iou[s.k])}</div>`;
    });
    h += `<div class="axn"></div><div class="axt">` + [0, 0.25, 0.5, 0.75, 1].map(v => `<i style="left:${X(v)}px"></i>` + (v * 2 % 1 === 0 ? `<span style="left:${X(v)}px">${v ? v.toFixed(1) : '0'}</span>` : '')).join('') +
      `</div><div class="axx"></div><div class="axx"></div>`;
    host.innerHTML = h;
  }

  const ch = k => P[last].dice[k] - P[0].dice[k];
  const flat = Math.max(...['proximal', 'middle', 'distal', 'fdp'].map(k => Math.abs(ch(k))));
  const STATES = [
    {
      draw: curve,
      text: `<p>We trained the base recipe again on only ${P[0].scans} and on only ${P[1].scans} of the training scans. All three versions were tested on the same scans.</p>` +
        `<p>From ${P[0].scans} scans to all of them, the mean Dice goes from ${f3(P[0].dice.mean5)} to ${f3(P[last].dice.mean5)}. The gain from more data is small.</p>` +
        `<p>From ${P[0].scans} to ${P[1].scans} scans there is no clear change. One test goes down and the other goes up.</p>`,
    },
    {
      draw: perStructure,
      text: `<p>The FDS gains the most, from ${f2(P[0].dice.fds)} to ${f2(P[last].dice.fds)}. The bones and the FDP change by ${f2(flat)} or less.</p>` +
        `<p>The plates also rise, the DIP plate from ${f2(P[0].dice.dip)} to ${f2(P[last].dice.dip)}. Each ${P[0].scans}-scan set had 1 to 3 scans with the DIP plate drawn and 3 or 4 with the PIP plate.</p>`,
    },
  ];
  $('#cv-band').innerHTML = [
    'Base recipe: one slice and its two neighbors, as in the first app.',
    `${P[0].scans} and ${P[1].scans} scans: picked to spread over people and fingers. The ${P[0].scans} are part of the ${P[1].scans}.`,
    `All: ${Pp[last].scans} training scans with one person held out, ${Pb[last].scans} in the balanced folds.`,
  ].map(t => `<p>${t}</p>`).join('');
  $('#cv-src').textContent = `Base recipe, one training per point. Every scan scored in both tests. Differences under about ${f3(se)} are within noise.`;
  function draw(s){
    STATES[s].draw();
    $('#cv-text').innerHTML = STATES[s].text;
  }
  hooks['s-curve'] = draw;
  draw(0);
})();
