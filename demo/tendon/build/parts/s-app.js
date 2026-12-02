(function(){
  const host = $('#ap-loop'); if (!host) return;
  $('#ap-scans').textContent = R2.totals.scans; $('#ap-new').textContent = R2.totals.scans;
  // the labeling loop, one direction (clockwise): the three steps in the app in red, retraining in ink
  const W = 358, BW = 156, BH = 72, GX = W - 2 * BW, GY = 40, TOP = 48;
  const H = TOP + 2 * BH + GY;
  const svg = svgOf(W, H, 'The labeling loop: a new scan comes in, the model drafts, a clinician corrects, the scan becomes training data, and a better model is trained on more scans');
  host.append(svg);
  const xl = 0, xr = BW + GX, yt = TOP, yb = TOP + BH + GY;
  const a = box(svg, xl, yt, BW, BH, { color: 'tuned', title: 'Draft', sub: 'by the model' });
  const b = box(svg, xr, yt, BW, BH, { color: 'tuned', title: 'Correct', sub: 'by a clinician' });
  const c = box(svg, xr, yb, BW, BH, { color: 'tuned', title: 'Export', sub: 'as training data' });
  const d = box(svg, xl, yb, BW, BH, { color: 'ink', title: 'Retrain', sub: 'on more scans' });
  arrow(svg, [[a.r + 8, a.cy], [b.l - 8, b.cy]]);
  arrow(svg, [[b.cx, b.b + 8], [c.cx, c.t - 8]]);
  arrow(svg, [[c.l - 8, c.cy], [d.r + 8, d.cy]]);
  arrow(svg, [[d.cx, d.t - 8], [a.cx, a.b + 8]]);
  // a new scan enters from outside, into the draft
  label(svg, a.cx + 12, 15, 'a new scan', { size: DS.small, color: 'gray', anchor: 'start' });
  arrow(svg, [[a.cx, 2], [a.cx, a.t - 8]]);
})();
