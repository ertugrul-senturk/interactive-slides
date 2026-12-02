(function(){
  const S = $('#s-3d'); if (!S) return;
  const cv = $('#d3-cv'), host = $('#d3-svg'), text = $('#d3-text');
  const W = 1070, H = 268;
  let st = 0;
  const ring = (RESULTS.fingers || []).find(f => f.id === '2026-10-24_113640');
  const every = (window.TENDON_MESH && window.TENDON_MESH.every) || 8;
  const gap = ring ? f1(every * ring.sliceMm) : '1.3';
  const TEXT = [
    `Each slice’s masks are placed at the probe position the scanner recorded for that frame. Here are the hand-made outlines of every ${every}th slice, about ${gap}&nbsp;mm apart.`,
    'For each small cube of a 3D grid, the app computes how much of it a structure fills, blending from one slice to the next. The surface goes where a cube is half full, so it comes out smooth without stair-steps.',
    'The finished model of the same finger has five closed surfaces and takes about 4 seconds to build. There is no AI in this step. I checked it by looking at the renders and have not compared it with Amira yet.',
  ];
  $('#d3-key').innerHTML = keyHTML(STRUCT.map(s => ({ k: s.k, name: s.plain })));

  const model = window.tendonModel ? window.tendonModel(cv, { width: W, height: H, yaw: -0.42, pitch: 0.42, fill: 0.9, cy: 0.52, active: () => st !== 1 }) : null;

  /* ---- step 2: how the surface is made between two slices ---- */
  // shares of the FDP in a column of cubes, in slice 1 and slice 2 (top: inside the tendon; lower down, its edge)
  const A = [1, 1, 1, .85, .55, .2, 0, 0], B = [1, .9, .6, .25, .05, 0, 0, 0];
  function drawShares(){
    const svg = svgOf(W, H, 'How the surface is placed between two slices');
    const fdp = structOf('fdp'), ink = css('--ink'), ink3 = css('--ink-3'), rule = css('--rule'), red = css('--tuned');
    const cols = 4, rows = A.length, cw = 96, ch = 24, x0 = 56, y0 = 28, xr = x0 + cols * cw, yb = y0 + rows * ch;
    const share = (c, r) => { const w = c / (cols - 1); return (1 - w) * A[r] + w * B[r]; };
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++)
      svg.append(el('rect', { x: x0 + c * cw, y: y0 + r * ch, width: cw, height: ch, fill: fdp.fill, 'fill-opacity': (share(c, r) * 0.8).toFixed(3), stroke: rule, 'stroke-width': 1 }));
    [0, cols - 1].forEach((c, i) => {
      svg.append(el('rect', { x: x0 + c * cw + .75, y: y0 + .75, width: cw - 1.5, height: rows * ch - 1.5, fill: 'none', stroke: ink, 'stroke-width': DS.stroke }));
      label(svg, x0 + c * cw + cw / 2, y0 - 10, i ? 'slice 2' : 'slice 1', { color: 'ink' });
      (i ? B : A).forEach((v, r) => label(svg, i ? xr + 8 : x0 - 8, y0 + r * ch + 18, Math.round(v * 100) + '%', { size: 15.5, anchor: i ? 'start' : 'end' }));
    });
    label(svg, (x0 + xr) / 2, y0 - 10, 'cubes between', { size: 15.5, color: 'gray' });
    // where the mix is one half: the field between the cube centers, solved for 0.5 at every x
    const at = (arr, y) => { const q = Math.max(0, Math.min(rows - 1.0001, y)), i = Math.floor(q), f = q - i; return arr[i] * (1 - f) + arr[i + 1] * f; };
    const pts = [];
    for (let k = 0; k <= 60; k++){
      const w = k / 60; let y = 0;
      for (let s = 0; s <= 800; s++){ const yy = s / 800 * (rows - 1); if ((1 - w) * at(A, yy) + w * at(B, yy) >= 0.5) y = yy; }
      pts.push([x0 + cw / 2 + w * (cols - 1) * cw, y0 + ch / 2 + y * ch]);
    }
    svg.append(el('polyline', { points: pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: red, 'stroke-width': 2 }));
    // the distance between the two slices
    const yd = yb + 16;
    svg.append(el('path', { d: `M${x0 + cw / 2} ${yd - 6}V${yd}H${xr - cw / 2}V${yd - 6}`, fill: 'none', stroke: ink3, 'stroke-width': DS.stroke }));
    label(svg, (x0 + xr) / 2, yd + 20, `${ring ? ring.sliceMm.toFixed(2) : '0.17'} mm between two slices`, { size: 15.5, color: 'gray' });
    // what the red line is
    const kx = xr + 64;
    svg.append(el('line', { x1: kx, x2: kx + 28, y1: y0 + 3 * ch, y2: y0 + 3 * ch, stroke: red, 'stroke-width': 2 }));
    label(svg, kx + 40, y0 + 3 * ch + 5, 'the surface: where a\ncube is half full', { anchor: 'start', color: 'ink' });
    // the same edge over several slices: cubes counted as full or empty, against the half-full surface
    const edge = [2.2, 2.9, 2.4, 3.6, 4.3, 4.0, 4.6], n = edge.length, pw = 330, ph = 72, px = W - pw - 8;
    const panel = (yTop, smooth, title) => {
      const sx = pw / n, sy = ph / 6, X = i => px + (i + .5) * sx, Y = v => yTop + v * sy;
      let d;
      if (smooth) d = `M${px} ${Y(edge[0])}` + edge.map((v, i) => `L${X(i)} ${Y(v)}`).join('') + `L${px + pw} ${Y(edge[n - 1])}`;
      else { d = `M${px} ${Y(Math.round(edge[0]))}`; edge.forEach((v, i) => { d += `V${Y(Math.round(v))}H${px + (i + 1) * sx}`; }); }
      svg.append(el('path', { d: d + `V${yTop}H${px}Z`, fill: fdp.fill, 'fill-opacity': .45 }));
      for (let i = 0; i < n; i++) svg.append(el('line', { x1: X(i), x2: X(i), y1: yTop, y2: yTop + ph, stroke: rule, 'stroke-width': 1 }));
      svg.append(el('path', { d, fill: 'none', stroke: smooth ? red : ink, 'stroke-width': smooth ? 2 : DS.stroke }));
      svg.append(el('rect', { x: px + .5, y: yTop + .5, width: pw - 1, height: ph - 1, fill: 'none', stroke: rule }));
      label(svg, px, yTop - 10, title, { anchor: 'start', color: 'ink' });
    };
    panel(y0, false, 'Each cube full or empty: stair-steps');
    panel(yb - ph, true, 'Surface where a cube is half full: smooth');
    label(svg, px + pw, yd + 20, 'gray lines: slices', { size: 15.5, color: 'gray', anchor: 'end' });
    host.replaceChildren(svg);
  }

  function draw(s){
    st = s;
    text.innerHTML = TEXT[s];
    // '' and not 'visible': a child set to visible would show through on every other slide
    cv.style.visibility = s === 1 ? 'hidden' : '';
    host.style.visibility = s === 1 ? '' : 'hidden';
    if (s === 1) drawShares();
    if (model){ model.setMode(s === 0 ? 'outlines' : 'surface'); if (s !== 1) model.start(); else model.stop(); }
  }
  hooks['s-3d'] = draw;
  window.tendon3d = model;   // for the export prep: tendon3d.setView(yaw, pitch)
})();
