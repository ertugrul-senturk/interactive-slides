(function(){
  const S = $('#s-volume'), V = window.TENDON_VOLUME; if (!S || !V) return;
  const fig = $('#vo-fig'), text = $('#vo-text'), facts = $('#vo-facts'), src = $('#vo-src');
  const W = 1078, H = 260;                                  // inside the plate (20 px padding)
  const n0 = v => Math.round(v).toLocaleString('en-US');
  const VC = RESULTS.volumeCheck;
  const within = f1(100 * VC.largestDiff) + '%';
  const amiraOff = Math.round(100 * V.amiraOff.worst) + '%';
  const tickPx = V.ruler.ticks[1] - V.ruler.ticks[0];
  const ring = RESULTS.fingers.find(f => f.id === V.scan);

  // 1. the idea: the FDP cut into slabs along the finger, one slab marked, and the real slice beside it
  function idea(){
    const svg = svgOf(W, H, 'The FDP along the right ring finger cut into thin slabs, one marked, and the cross-section of that slice');
    const pw = 252, ph = Math.round(pw * 2 / 3), W1 = W - 40 - pw;
    const top = Math.round((H - ph - 29) / 2);              // the slice and its caption, centered in the plate
    const pictureH = (W1 - 136) * (FINGER.depthMm[1] - FINGER.depthMm[0]) / FINGER.lengthMm;
    // the whole chart (ends row, picture, marks row, ruler with its two-line unit) centered in the plate
    const P = drawFinger(svg, { x: 0, y: Math.round((H - (pictureH + 100)) / 2), w: W1, ends: true, marks: 28, ruler: true });
    const sc = P.scene, at = sc.sliceAt, fdp = structOf('fdp');
    const outline = sc.poly.fdp.map(p => smoothRing(p.map(([a, b]) => [P.x(a), P.y(b)]), 3.2)).join('');
    const cp = el('clipPath', { id: 'vo-fdp' }); cp.append(el('path', { d: outline })); svg.append(cp);
    const slabs = el('g', { 'clip-path': 'url(#vo-fdp)' }); svg.append(slabs);
    const light = lighten(fdp.fill, 0.35);
    const edge = j => j <= 0 ? at[0] : j >= at.length ? at[at.length - 1] : (at[j - 1] + at[j]) / 2;
    for (let j = 0; j < at.length; j++){
      const a = P.x(edge(j)), b = P.x(edge(j + 1));
      slabs.append(el('rect', { x: a.toFixed(2), y: P.yTop, width: (b - a).toFixed(2), height: P.yBottom - P.yTop, fill: light, 'fill-opacity': j % 2 ? 0.2 : 0.5 }));
    }
    const edgeLine = el('path', { d: outline, fill: 'none', stroke: light, 'stroke-width': 1.25, 'stroke-linejoin': 'round' }); svg.append(edgeLine);
    // the slab of the slice on the right
    const m = V.sliceMm, xa = P.x(m - V.gapBefore / 2), xb = P.x(m + V.gapAfter / 2);
    slabs.append(el('rect', { x: xa.toFixed(2), y: P.yTop, width: (xb - xa).toFixed(2), height: P.yBottom - P.yTop, fill: css('--tuned') }));
    sliceMark(svg, P, m, { color: 'tuned', label: `slice ${V.slice}` });
    maskSvg(svg, P.picBox, [slabs, edgeLine], 'side');      // the FDP's outline and its slabs are mask
    const x2 = W1 + 40;
    picture(svg, '2026-12-tendon/app/vol-slice.jpg', x2, top, pw, ph, { us: true, plain: '2026-12-tendon/app/vol-slice-plain.jpg' });
    label(svg, x2, top + ph + 8 + 13, `Slice ${V.slice}, FDP outlined by hand`, { size: 15.5, color: 'gray', anchor: 'start' });
    return svg;
  }

  // 2. where the two sizes come from: the depth ruler in a frame, and the probe's step between slices
  function sources(){
    const svg = svgOf(W, H, 'The depth ruler in one frame, and the distance from each slice to the one before along the finger');
    const R = V.ruler, k = H / R.h, rw = R.w * k;
    picture(svg, '2026-12-tendon/app/' + R.file, 0, 0, rw, H, { us: true });
    const ty = R.ticks.map(t => t * k), names = ['0', '0.5 cm', '1 cm'];
    const ink3 = css('--ink-3');
    ty.forEach((y, i) => {
      svg.append(el('line', { x1: rw + 8, x2: rw + 24, y1: y, y2: y, stroke: ink3, 'stroke-width': DS.stroke }));
      label(svg, rw + 32, y + 5.5, names[i], { anchor: 'start' });
    });
    const dx = rw + 100;                                     // the 0.5 cm between the first two ticks, in pixels
    svg.append(el('path', { d: `M${dx - 5} ${ty[0]}H${dx + 5}M${dx} ${ty[0]}V${ty[1]}M${dx - 5} ${ty[1]}H${dx + 5}`, fill: 'none', stroke: css('--ink'), 'stroke-width': DS.stroke }));
    label(svg, dx + 14, (ty[0] + ty[1]) / 2 - 4, `${tickPx} pixels`, { anchor: 'start', color: 'ink' });
    label(svg, dx + 14, (ty[0] + ty[1]) / 2 + 18, 'of the frame', { anchor: 'start' });

    // the chart: distance from each slice to the one before, along the finger
    const st = V.steps, L = ring.lengthMm, ymax = 0.32;
    const cx0 = 400, cx1 = 980, cy0 = 36, cy1 = 202;
    const X = mm => cx0 + mm / L * (cx1 - cx0), Y = v => cy1 - v / ymax * (cy1 - cy0);
    label(svg, cx0 - 40, 14, 'Distance from each slice to the one before (mm)', { anchor: 'start' });
    svg.append(el('line', { x1: cx0, x2: cx0, y1: cy0 - 6, y2: cy1, stroke: ink3, 'stroke-width': 1 }));
    svg.append(el('line', { x1: cx0, x2: cx1, y1: cy1, y2: cy1, stroke: ink3, 'stroke-width': 1 }));
    for (let v = 0; v <= 0.3 + 1e-9; v += 0.1){
      svg.append(el('line', { x1: cx0 - 5, x2: cx0, y1: Y(v), y2: Y(v), stroke: ink3, 'stroke-width': 1 }));
      label(svg, cx0 - 10, Y(v) + 5, v.toFixed(1), { size: 15, color: 'gray', anchor: 'end' });
    }
    for (let mm = 0; mm <= L; mm += 10){
      svg.append(el('line', { x1: X(mm), x2: X(mm), y1: cy1, y2: cy1 + 5, stroke: ink3, 'stroke-width': 1 }));
      label(svg, X(mm), cy1 + 22, String(mm), { size: 15, color: 'gray' });
    }
    label(svg, (cx0 + cx1) / 2, cy1 + 48, 'mm from the knuckle', { size: 15, color: 'gray' });
    st.mm.forEach((v, i) => svg.append(el('circle', { cx: X(st.along[i]).toFixed(1), cy: Y(v).toFixed(1), r: 2, fill: ink3, 'fill-opacity': 0.7 })));
    svg.append(el('line', { x1: cx0, x2: cx1, y1: Y(st.mean), y2: Y(st.mean), stroke: css('--ink'), 'stroke-width': DS.stroke, 'stroke-dasharray': '6 4' }));
    label(svg, cx1 + 12, Y(st.mean) - 4, 'mean', { anchor: 'start', color: 'ink' });
    label(svg, cx1 + 12, Y(st.mean) + 16, `${st.mean.toFixed(3)} mm`, { anchor: 'start', color: 'ink' });
    return svg;
  }

  // 3. the checks: three ways to the same volumes, and the bones as lengths
  function check(){
    const box = document.createElement('table'); box.className = 'vo-table num';
    const ways = ['Slabs of the slices', 'Cubes of the 3D grid', 'Inside the 3D surface'];
    const name = k => swatch(k) + structOf(k).plain;
    let h = '<thead><tr><th></th>' + ways.map(w => `<th>${w}</th>`).join('') + '</tr></thead><tbody>';
    VC.rows.filter(r => r.k === 'fdp' || r.k === 'fds').forEach(r => {
      h += `<tr><td>${name(r.k)}</td>` + r.mm3.map(v => `<td>${n0(v)} mm³</td>`).join('') + '</tr>';
    });
    h += '</tbody><tbody class="bones"><tr><td>Bone length</td>' +
      ['proximal', 'middle', 'distal'].map(k => `<td>${name(k)} ${f1(V.boneLengthMm[k])} mm</td>`).join('') + '</tr></tbody>';
    box.innerHTML = h;
    return box;
  }

  const STATES = [
    {
      make: idea,
      text: 'Each pixel has a known size, so the FDP mask on one slice gives an area. Each slice stands for a thin slab that reaches halfway to its neighbors. Area times slab thickness is a small volume, and all slabs together give the tendon volume.',
      facts: [[`${n0(V.pixels)} FDP pixels, each ${V.pixelMm} mm on a side`, `${f2(V.areaMm2)} mm²`],
        [`times the slab, ${V.slabMm.toFixed(4)} mm`, `${f2(V.slabMm3)} mm³`],
        [`added up over ${V.fdpSlices} slices`, `${n0(V.fdpMm3)} mm³`]],
      src: `Right ring finger of person C, masks from before the November revision. Slice ${V.slice}, ${f1(V.sliceMm)} mm from the knuckle.`,
    },
    {
      make: sources,
      text: 'The pixel size comes from the depth ruler the scanner prints in every frame, with a tick every 0.5 cm. The slice positions come from the scanner’s record of where the probe was for each frame, so uneven steps are counted as they were.',
      facts: [['one pixel, from the ruler', `${V.ruler.pixelMm} mm`],
        ['slice step, probe record', `${V.steps.mean.toFixed(3)} mm on average`],
        ['sizes typed into Amira', `off by up to ${amiraOff}`]],
      src: `Ruler from one video frame of the same scan, ${tickPx} pixels between ticks. Positions from the scanner’s probe record, every second frame kept.`,
    },
    {
      make: check,
      text: 'Three different ways of computing the volumes of this finger give almost the same numbers. Bones get a length and no volume, because ultrasound shows only the palm-side surface of a bone. A bone mask covers only that bright band.',
      facts: [['the three ways agree within', within], ['bones get', 'a length, no volume']],
      src: 'Same finger. 3D grid cubes 0.08 × 0.08 × 0.10 mm, surface as drawn in the 3D view. Volumes inside the scanned stretch.',
    },
  ];
  function draw(s){
    const st = STATES[s];
    fig.replaceChildren(st.make());
    text.textContent = st.text;
    facts.innerHTML = st.facts.map(([l, v]) => `<span class="fl">${l}</span><span class="fv">${v}</span>`).join('');
    src.textContent = st.src;
  }
  hooks['s-volume'] = draw;
  draw(0);
})();
