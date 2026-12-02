(function(){
  if (!$('#s-summary')) return;
  const T = R2.totals, RUNS = R2.runs || {};
  const run = k => (RUNS[k] && RUNS[k].person) || null;
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const word = n => WORDS[n] || String(n);
  const c = run('context'), f = run('nnf');
  $('#su-d1').textContent = `${T.scans} scans of ${T.fingers} healthy fingers from ${T.people} people, ${T.labeledSlices.toLocaleString('en-US')} labeled slices. The lab drew every mask by hand, now with the two volar plates.`;
  if (c) $('#su-d2').textContent = `The 2D context model reaches ${f2(c.dice.mean5)} Dice and ${f2(c.iou.mean5)} IoU on people it never saw, and ${f2(c.dice.fdp)} Dice on the FDP.`;
  const tried = (R2.tried || []).length;
  const pr = R2.plateRule && R2.plateRule.context;
  $('#su-d3').textContent = pr
    ? `More scans help the FDS and the plates, and ${word(tried)} quick fixes did not. Using the plates to mark the joints raises the distal bone from ${f2(pr.before.distal[0])} to ${f2(pr.after.distal[0])}.`
    : `More scans still help the FDS and the plates. ${word(tried)[0].toUpperCase() + word(tried).slice(1)} quick fixes did not move the mean beyond the noise.`;
  if (c && f) $('#su-d4').textContent = `3D networks are slightly better, ${f2(f.dice.mean5)} against ${f2(c.dice.mean5)} Dice, but much slower, so the app stays 2D for now.`;
})();
