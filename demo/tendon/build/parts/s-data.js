(function(){
  const host = $('#da-fig'); if (!host) return;
  const T = R2.totals, S = R2.scans, W = T.withStruct;
  const n = v => v.toLocaleString('en-US');
  const ink = css('--ink'), ink2 = css('--ink-2'), ink3 = css('--ink-3'), rule = css('--rule');

  $('#da-text').textContent = `The orthopedics lab outlined every scan by hand in Amira, slice by slice. Two fingers were scanned twice, and ${T.fingerKinds.middle} of the ${T.scans} scans are middle fingers. For a segmentation model this is still a small set.`;
  $('#da-facts').innerHTML =
    `<span class="fl">Scans</span><span class="fv">${T.scans}, of ${T.fingers} fingers</span>` +
    `<span class="fl">People</span><span class="fv">${T.people}, A to ${String.fromCharCode(64 + T.people)}</span>` +
    `<span class="fl">Labeled slices</span><span class="fv">${n(T.labeledSlices)}</span>` +
    `<span class="fl">Volar plates</span><span class="fv">PIP on ${W.pip}, DIP on ${W.dip} scans</span>`;
  $('#da-src').textContent = 'Each bar runs from the first to the last labeled slice of a bone, in mm from the knuckle end of the scan.';

  // one row per scan: person | finger | the three bones on one mm scale | labeled slices
  const WD = 638, HT = 444, NX = 30, X0 = 196, X1 = WD - 60, HEAD = 30, RULER = 36, BH = 12;
  const groups = S.reduce((a, s, i) => a + (i && s.person !== S[i - 1].person ? 1 : 0), 0), SEP = 10;
  const ROW = Math.floor((HT - HEAD - 4 - RULER - groups * SEP) / S.length);
  const maxMm = Math.ceil(Math.max(...S.map(s => s.lengthMm)) / 10) * 10, k = (X1 - X0) / maxMm, x = mm => X0 + mm * k;
  const svg = svgOf(WD, HT, `Where the three bones were labeled along the ${S.length} scans, on one mm scale`); host.append(svg);

  // heading: the key of the three bones over the bars, the column headings
  let kx = X0;
  ['proximal', 'middle', 'distal'].forEach(b => { const s = structOf(b);
    svg.append(el('rect', { x: kx + .5, y: 6.5, width: 12, height: 12, rx: 2, fill: s.fill, stroke: s.line }));
    const t = tx(svg, kx + 18, 18, s.plain, `font-size:15.5px;fill:${ink2}`, 'start');
    kx += 18 + t.getComputedTextLength() + 20; });
  tx(svg, NX + 12, 18, 'Finger', `font-size:15.5px;fill:${ink3}`, 'start');
  tx(svg, WD, 18, 'slices', `font-size:15.5px;fill:${ink3}`, 'end');
  svg.append(el('line', { x1: 0, x2: WD, y1: HEAD + .5, y2: HEAD + .5, stroke: ink, 'stroke-width': 1 }));

  let y = HEAD + 4, first = 0;
  S.forEach((s, i) => {
    if (i && s.person !== S[i - 1].person){
      svg.append(el('line', { x1: 0, x2: WD, y1: y + SEP / 2 + .5, y2: y + SEP / 2 + .5, stroke: rule }));
      y += SEP; first = i;
    }
    const cy = y + ROW / 2, base = cy + 5.5;
    if (i === first) tx(svg, 8, base, s.person, `font-size:17px;fill:${ink};font-weight:600`, 'middle');
    svg.append(el('line', { x1: x(0), x2: x(s.lengthMm), y1: cy + .5, y2: cy + .5, stroke: rule }));   // the whole scan
    ['proximal', 'middle', 'distal'].forEach(b => { const r = s.s[b], st = structOf(b); if (!r) return;
      svg.append(el('rect', { x: x(r.from).toFixed(1), y: cy - BH / 2, width: Math.max(2, x(r.to) - x(r.from) - 2).toFixed(1), height: BH, rx: 2, fill: st.fill, stroke: st.line, 'stroke-width': 1 })); });
    const where = `${s.hand[0].toUpperCase() + s.hand.slice(1)} ${s.finger}`;
    const t = tx(svg, NX + 12, base, where, `font-size:16px;fill:${ink}`, 'start');
    if (s.repeat) tx(svg, NX + 12 + t.getComputedTextLength() + 6, base, `scan ${s.repeat}`, `font-size:15.5px;fill:${ink3}`, 'start');
    if (s.repeat === 1){   // the two scans of one finger, joined by a bracket
      const a = y + 4, b = y + 2 * ROW - 4;
      svg.append(el('path', { d: `M${NX + 5} ${a}H${NX}V${b}H${NX + 5}`, fill: 'none', stroke: ink3, 'stroke-width': 1.25 }));
    }
    tx(svg, WD, base, n(s.slices), `font-size:16px;fill:${ink};font-variant-numeric:tabular-nums`, 'end');
    y += ROW;
  });

  // one ruler for all: a tick every 5 mm, a number every 10
  const rulerY = y + 8;
  svg.append(el('line', { x1: x(0), x2: x(maxMm), y1: rulerY + .5, y2: rulerY + .5, stroke: ink3 }));
  for (let m = 0; m <= maxMm; m += 5){
    svg.append(el('line', { x1: x(m), x2: x(m), y1: rulerY, y2: rulerY + (m % 10 ? 4 : 7), stroke: ink3 }));
    if (m % 10 === 0) tx(svg, x(m), rulerY + 23, String(m), `font-size:15px;fill:${ink3}`);
  }
  tx(svg, X0 - 14, rulerY + 23, 'mm from the knuckle', `font-size:15.5px;fill:${ink3}`, 'end');
})();
