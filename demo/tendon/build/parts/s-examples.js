(function(){
  if (!$('#s-examples')) return;
  // the three slices, chosen by per-slice Dice over all 16 held-out scans and then by looking, with their
  // per-slice Dice and IoU (context model, person folds); demo/tendon/r2_examples.py writes the next line
  // EX start
  const EX = [{"kind":"works","scan":"2026-11-18_120410","slice":83,"mm":11.6,"dice":{"proximal":0.795,"fdp":0.841,"fds":0.854},"iou":{"proximal":0.659,"fdp":0.725,"fds":0.745},"unsure":false,"ends":null},{"kind":"fds","scan":"2026-11-18_122807","slice":63,"mm":10.3,"dice":{"proximal":0.666,"fdp":0.831,"fds":0.391},"iou":{"proximal":0.499,"fdp":0.711,"fds":0.243},"unsure":true,"ends":null},{"kind":"plate","scan":"2026-10-24_115549","slice":366,"mm":61.0,"dice":{"middle":0.89,"fdp":0.843,"dip":0.876},"iou":{"middle":0.802,"fdp":0.728,"dip":0.779},"unsure":false,"ends":{"plate":"dip","mask":[357,381],"model":[355,376],"startEarlyMm":0.31,"endEarlyMm":0.84,"startEarly":2,"endEarly":5}}];
  // EX end
  const A = '2026-12-tendon/results/';
  const WIN = [12.6, 6.3];       // mm of tissue shown, the same in every picture (r2_examples.py WIN_MM)
  const P = R2.runs.context.person;
  const scan = id => R2.scans.find(s => s.id === id);
  const lower = s => s[0].toLowerCase() + s.slice(1);
  const name = k => k === 'fdp' || k === 'fds' ? structOf(k).plain : structOf(k).plain[0].toUpperCase() + structOf(k).plain.slice(1);
  const finger = s => `the ${lower(s.name.split(',')[0])} finger of person ${s.person}`;

  const TEXT = [
    e => { const v = Object.values(e.dice);
      return `On ${finger(scan(e.scan))}, our DINOv3 model, the one in the app, covers nearly the same area as the hand-made masks. It scores ${f2(Math.min(...v))} to ${f2(Math.max(...v))} Dice on this slice, and its outlines are smoother than the hand-drawn ones.`; },
    e => { const s = scan(e.scan), by = R2.errors.context.byFinger;
      return `On ${finger(s)} the model draws the FDS much thinner than the mask. It scores ${f2(e.dice.fds)} Dice on this slice and ${f2(P.perScanFds[s.id])} over the whole scan. Little fingers are the weakest for the FDS, with ${f2(by.little.fds)} over their ${by.little.scans} scans.`; },
    e => { const n = e.ends, w = structOf(n.plate).plain, side = v => v >= 0 ? 'before' : 'after';
      return `At the last finger joint the model finds the ${w}, with ${f2(e.dice[n.plate])} Dice on this slice. Along the finger its plate starts ${f1(Math.abs(n.startEarlyMm))}&nbsp;mm ${side(n.startEarlyMm)} the mask’s and ${n.endEarlyMm >= 0 ? 'stops' : 'runs'} ${f1(Math.abs(n.endEarlyMm))}&nbsp;mm ${n.endEarlyMm >= 0 ? 'short of' : 'past'} the mask’s end.`; },
  ];

  function draw(s){
    const e = EX[s], sc = scan(e.scan);
    $('#ex-hand').src = A + `r2-ex-${s + 1}-hand.jpg`;
    $('#ex-model').src = A + `r2-ex-${s + 1}-model.jpg`;
    ['#ex-hand', '#ex-model'].forEach(q => maskImg($(q), A + `r2-ex-${s + 1}-plain.jpg`));   // one plain twin for both
    $('#ex-dice').innerHTML = '<span class="hd">On this slice</span><span class="hd r">Dice</span><span class="hd r">IoU</span>' +
      Object.keys(e.dice).map(k => `<span class="nm">${swatch(k)}${name(k)}</span><span class="v">${f2(e.dice[k])}</span><span class="v">${f2(e.iou[k])}</span>`).join('');
    $('#ex-cap').innerHTML = `${sc.name}, slice ${e.slice}, ${Math.round(e.mm)} mm from the knuckle` +
      (e.unsure ? `<br>Dashed line: the lab was unsure here. Not scored.` : '');
    $('#ex-text').innerHTML = TEXT[s](e);
    $('#ex-src').textContent = `DINOv3 context model, trained without person ${sc.person}. ${sc.name}, slice ${e.slice}. Both pictures show the same ${f1(WIN[0])} × ${f1(WIN[1])} mm.`;
  }
  EX.forEach((e, i) => maskPreload(...['hand', 'model', 'plain'].map(w => A + `r2-ex-${i + 1}-${w}.jpg`)));
  hooks['s-examples'] = draw;
  draw(0);
})();
