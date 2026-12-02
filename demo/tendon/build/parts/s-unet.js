(function(){
  const host = $('#un-fig'); if (!host) return;
  // nnU-Net 3D full resolution, from its own plans file (nnUNetPlans.json of Dataset501_Tendon on the lab node):
  // patch [slices, depth px, width px] = [112, 112, 128] at [0.1668, 0.04, 0.04] mm
  const PATCH = { slices: 112, sliceMm: 0.16678, depthPx: 112, widthPx: 128, pxMm: 0.04 };
  const blockLen = PATCH.slices * PATCH.sliceMm, blockDepth = PATCH.depthPx * PATCH.pxMm, blockWidth = PATCH.widthPx * PATCH.pxMm;
  // the same slice and context as s-ladder (demo/tendon/results_assets.py): slice 200 of the ring finger
  const AT = 33.44, NEAR = [33.1, 33.44, 33.76], SCAN_END = 67.71;
  const FAR = [31.94, 34.93, 29.43, 37.51, 25.43, 41.35, 17.42, 49.36, 1.51, 65.39];
  // the finger chart of s-ladder, to the same scale and with the same rows (s-ladder's extra bottom row left out)
  const W = 1078, GUT = 136, VC = 56, ROW = 28;
  const K = (W - GUT - VC) / SCAN_END;
  const red = css('--tuned'), ink3 = css('--ink-3'), tok = css('--token');
  const mm1 = v => v.toFixed(1);
  const line = (svg, x, y1, y2, o = {}) => svg.append(el('line', { x1: x, x2: x, y1, y2, stroke: o.c || red, 'stroke-width': o.w || DS.stroke, 'stroke-opacity': o.op || 1 }));

  function base(desc){
    const svg = svgOf(W, 10, desc); host.replaceChildren(svg);   // in the page, so labels can be measured
    const P = drawFinger(svg, { x: 0, y: 0, w: GUT + FINGER.lengthMm * K, ends: true, depth: [1.2, 7.5], marks: ROW,
                                tracks: true, ruler: true, labels: { ruler: 'mm' } });
    svg.setAttribute('height', P.bottom); svg.setAttribute('viewBox', `0 0 ${W} ${P.bottom}`);
    return { svg, P, x: P.x(AT) };
  }
  // my three slices: through the picture; the slice itself also through the tracks (it pauses in the marks row)
  function mine(svg, P, x){
    NEAR.forEach(m => line(svg, P.x(m), P.yTop, P.yBottom));
    line(svg, x, P.marks.top + P.marks.h, P.stripY.fds + 10);
  }

  const STATES = [
    {
      draw(){
        const { svg, P, x } = base("My model's view: one slice, its two neighbors and, from R1 on, ten far slices, to scale");
        FAR.forEach(m => line(svg, P.x(m), P.yTop, P.yBottom, { w: 1.25, op: 0.4 }));
        mine(svg, P, x);
        label(svg, x, P.marks.y + 5, 'the slice and its two neighbors; fainter: the ten far slices of R1 to R3', { size: DS.small, color: 'tuned' });
        return svg;
      },
      text: `To test my choice of slices, I trained nnU-Net on the same data, in 2D and in 3D. First, my model's view along the finger, to scale: the slice and its two neighbors, and from R1 on ten far slices.`,
      src: `Right ring finger, person C, slice 200, to scale as on the runs slide. DINOv3 ViT-B/16 (Siméoni et al. 2025), fine-tuned with my decoder.`,
    },
    {
      draw(){
        const { svg, P, x } = base('The block nnU-Net 3D reads at once, to scale, next to the three slices of my model');
        const a = P.x(AT - blockLen / 2), b = P.x(AT + blockLen / 2), y0 = P.yTop, y1 = P.y(1.2 + blockDepth);
        svg.append(el('rect', { x: a, y: y0 + 0.75, width: b - a, height: y1 - y0 - 0.75, fill: tok, 'fill-opacity': 0.3, stroke: tok, 'stroke-width': DS.stroke }));
        mine(svg, P, x);
        // its length in the marks row: a gray dimension line, broken around its label
        const y = P.marks.y, t = label(svg, x, y + 5, `one block: ${PATCH.slices} slices, ${mm1(blockLen)} mm`, { size: DS.small });
        const bb = t.getBBox();
        [[a, bb.x - 8], [bb.x + bb.width + 8, b]].forEach(([p, q]) => svg.append(el('line', { x1: p, x2: q, y1: y, y2: y, stroke: ink3, 'stroke-width': DS.stroke })));
        [a, b].forEach(p => line(svg, p, y - 5, y + 5, { c: ink3 }));
        return svg;
      },
      text: `nnU-Net 3D reads one block at a time, slid over the whole scan. It sees ${mm1(blockLen)} mm along the finger at once, but across only ${mm1(blockWidth)} mm, as the slide before the model showed.`,
      src: `nnU-Net 2.8.1 (Isensee et al. 2021), default trainer, no pretrained weights; the block size is from its own plan for this data.`,
    },
  ];
  // the facts of the trial
  const FACTS = [
    ['Model', 'nnU-Net 2.8.1, its own settings'],
    ['Versions', `2D and 3D full resolution, at ${PATCH.pxMm} mm`],
    ['Training', 'from scratch, 1,000 epochs'],
    ['Data', 'the same four splits, one training each'],
    ['3D block', `${mm1(blockLen)} mm long, ${mm1(blockWidth)} × ${mm1(blockDepth)} mm across`],
  ];
  $('#un-facts').innerHTML = FACTS.map(([l, v]) => `<span class="fl">${l}</span><span class="fv">${v}</span>`).join('');

  const svgs = [];
  function draw(s){
    svgs[s] = svgs[s] || STATES[s].draw();
    host.replaceChildren(svgs[s]);
    $('#un-text').textContent = STATES[s].text;
    $('#un-src').textContent = STATES[s].src;
  }
  hooks['s-unet'] = draw;
  draw(0);
})();
