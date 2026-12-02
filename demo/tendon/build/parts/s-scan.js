(function(){
  const host = $('#sc-fig'); if (!host) return;
  const sc = FINGER, W = 1078;
  const white = css('--white'), ink2 = css('--ink-2');
  // the side view is the plain picture; the bars under it say where each part was outlined
  const svg = svgOf(W, 10, 'The right ring finger seen from the side, with where each part was outlined'); host.append(svg);
  const P = drawFinger(svg, { x: 0, y: 0, w: W, depth: [1.3, 8.4], masks: false, ends: true, tracks: true, names: 'anat' });
  // the two tendons: hatched where the lab was not sure the tendon is there
  const defs = el('defs'); P.g.append(defs);
  ['fdp', 'fds'].forEach(k => {
    const st = structOf(k);
    const pat = el('pattern', { id: 'sc-h-' + k, width: 4, height: 4, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
    pat.append(el('rect', { width: 4, height: 4, fill: white }), el('rect', { width: 2, height: 4, fill: st.fill }));
    defs.append(pat);
    ((sc.unsure || {})[k] || []).forEach(([a, b]) => P.g.append(el('rect', { x: P.x(a), y: P.stripY[k] - 4, width: Math.max(2, P.x(b) - P.x(a)), height: 8, rx: 2, fill: `url(#sc-h-${k})`, stroke: st.line })));
  });
  // a fourth track: the volar plates of the two joints, each named right of its bar (names over the slice line)
  const names = el('g'), py = P.stripY.fds + 20;
  P.g.append(el('line', { x1: P.left, x2: P.right, y1: py, y2: py, stroke: css('--rule'), 'stroke-width': 1 }));
  ['pip', 'dip'].forEach(k => {
    const st = structOf(k), r = sc.s[k]; if (!r) return;
    r.runs.forEach(([a, b]) => P.g.append(el('rect', { x: P.x(a), y: py - 7, width: Math.max(2, P.x(b) - P.x(a)), height: 14, rx: 2, fill: st.fill, stroke: st.line })));
    tx(names, P.x(r.to) + 8, py + 5, st.plain, `font-size:15.5px;fill:${ink2};paint-order:stroke;stroke:${white};stroke-width:6px;stroke-linejoin:round`, 'start');
  });
  tx(P.g, P.gutterX, py + 5, 'Plates', `font-size:15.5px;fill:${ink2}`, 'end');
  P.stripY.plates = py;                                           // the slice line runs down through this track too
  const bottom = py + 12;
  svg.setAttribute('height', bottom); svg.setAttribute('viewBox', `0 0 ${W} ${bottom}`);
  const mark = el('g'); svg.append(mark, names);

  $('#sc-key').innerHTML = keyHTML([
    { ks: ['proximal', 'middle', 'distal'], name: 'Bones', note: 'the phalanges' },
    { k: 'fdp', name: 'FDP', note: 'bends the fingertip' },
    { k: 'fds', name: 'FDS', note: 'bends the middle joint' },
    { ks: ['pip', 'dip'], name: 'Plates', note: 'pads at the two joints' },
  ]) + `<span class="k"><i class="sw" style="background:repeating-linear-gradient(135deg,${structOf('fdp').fill} 0 2px,${white} 2px 4px);border-color:${structOf('fdp').line}"></i>Not sure</span><span class="n">tendon may not be there</span>`;

  const SLICES = [52, 200, 306];
  const mmOf = i => sc.sliceAt[i - sc.firstSlice];
  const CAP = ['over the proximal bone', 'over the middle bone', 'at the last joint'];
  const sliceMm = f2(R2.scans.find(r => r.id === sc.id).sliceMm);
  const TEXT = [
    `Every second frame of the sweep is a slice, ${sliceMm} mm apart, ${sc.slices} for this finger. The bars show where the lab outlined each part. Hatched stretches are where they were not sure the tendon is there.`,
    'Over the middle bone the FDS lies under the FDP. Bone stops ultrasound, so a bone shows only as a bright line with a shadow under it.',
    'At each finger joint a volar plate, a thick pad, lies on the palm side. Past the last joint only the FDP goes on.',
  ];
  $('#sc-src').textContent = `Right ring finger of person C; slices ${SLICES.join(', ').replace(/, (\d+)$/, ' and $1')} of ${sc.slices}; masks drawn by hand in Amira by the orthopedics lab.`;
  function draw(st){
    const i = SLICES[st], mm = mmOf(i), n = String(i).padStart(3, '0');
    mark.replaceChildren(sliceMark(svg, P, mm, { probe: true, tracks: true }));
    $('#sc-mask').src = `2026-12-tendon/intro/slice-${n}-mask.jpg`;
    maskImg($('#sc-mask'), `2026-12-tendon/intro/slice-${n}-raw.jpg`);   // the raw slice is its plain twin
    $('#sc-cap').textContent = `Slice at ${f1(mm)} mm, ${CAP[st]}`;
    $('#sc-text').textContent = TEXT[st];
  }
  SLICES.forEach(i => { const n = String(i).padStart(3, '0'); maskPreload(`2026-12-tendon/intro/slice-${n}-mask.jpg`, `2026-12-tendon/intro/slice-${n}-raw.jpg`); });
  hooks['s-scan'] = draw;
  draw(0);
})();
