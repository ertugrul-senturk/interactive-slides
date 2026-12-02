(function(){
  const c1 = $('#wy-c1'), c2 = $('#wy-c2'); if (!c1) return;
  const RUNS = R2.runs, nScans = R2.totals.scans;
  const dice = k => RUNS[k].person.dice.mean5, iou = k => RUNS[k].person.iou.mean5;
  const f3 = v => (+v).toFixed(3), h1 = v => v.toFixed(1);

  // hours per training, leave one person out (folds 0-5): the sum of the epoch times in the nnU-Net training logs,
  // TendonSegmentation/runs/bluehive_r2/Dataset502_TendonRound2/<trainer>/fold_<k>/training_log_*.txt (restarts
  // counted once per epoch). The runs stopped early, after 225 to 363 of 1,000 epochs.
  const HOURS = {
    resenc: [14.545, 9.870, 22.940, 12.242, 8.879, 9.540],   // ...nnFcnn__from_scratch__3d_fullres
    nnf:    [7.634, 14.407, 22.544, 15.597, 15.681, 13.211], // ...nnFcnn__3d_fullres
  };
  const EPOCHS = [225, 363];
  const DINO_H = 2;     // docs/training-round2.md: "DINOv3: about 2 hours per training (measured)", on a 2080 Ti
  const RUN_X = 5;      // the presenter: running a 3D network takes about 5 times longer on a GPU
  const avg = v => v.reduce((a, b) => a + b, 0) / v.length;
  const hr = k => ({ mean: avg(HOURS[k]), lo: Math.min(...HOURS[k]), hi: Math.max(...HOURS[k]) });
  const R = hr('resenc'), N = hr('nnf');

  // ---------------------------------------------------------------- state 1: the four models
  const row = (k, sub) => ({ n: k === 'context' ? 'DINOv3, context' : k === 'base' ? 'DINOv3, base' : RUNS[k].label, sub,
    v: dice(k), c: k === 'base' || k === 'context' ? 't' : 'g', nc: true, x: [f3(iou(k))] });
  function drawScores(){
    barChart(c1, { cols: { name: 290, bar: 250, val: 60, extra: [80] }, fmt: f3,
      head: ['Mean Dice of the five, a whole person held out', 'IoU'],
      rows: [{ grp: 'Slice by slice' }, row('base', 'one slice and its two neighbors'), row('context', 'also far slices; the app uses it'),
             { grp: '3D' }, row('resenc', 'trained from scratch'), row('nnf', 'started from pretrained weights')] });
    c1.classList.add('tall');
    c2.style.display = 'none';
  }
  // ---------------------------------------------------------------- state 2: what each costs
  function drawCost(){
    c1.classList.remove('tall');
    const hFmt = v => `${h1(v)} h`;
    barChart(c1, { cols: { name: 290, bar: 300, val: 90 }, max: 24, fmt: hFmt,
      head: ['Hours to train one model, mean of six'],
      rows: [{ n: 'DINOv3', sub: 'slice by slice', v: DINO_H, txt: `about ${DINO_H} h`, c: 't', nc: true },
             { n: RUNS.resenc.label, sub: '3D, from scratch', v: R.mean, err: [R.lo, R.hi], c: 'g', nc: true },
             { n: RUNS.nnf.label, sub: '3D, pretrained', v: N.mean, err: [N.lo, N.hi], c: 'g', nc: true }] });
    barChart(c2, { cols: { name: 290, bar: 300, val: 90 }, max: 6,
      head: ['Time to segment a scan on a GPU, DINOv3 = 1'],
      rows: [{ n: 'DINOv3', sub: 'slice by slice', v: 1, txt: '1×', c: 't', nc: true },
             { n: '3D networks', sub: 'either of the two', v: RUN_X, txt: `about ${RUN_X}×`, c: 'g', nc: true }] });
    c2.style.display = '';
  }

  const DEF = 'Dice: twice the overlap of model and mask divided by their two areas. IoU: the overlap divided by everything either one marks.';
  const HELD = 'Held out: six models per network, each trained on five people and scored on every scan of the sixth.';
  const lo = Math.floor(Math.min(R.mean, N.mean)), hi = Math.round(Math.max(R.mean, N.mean));
  const STATES = [
    { draw: drawScores,
      text: [`Our model reads one slice at a time. We also trained two 3D networks on the same ${nScans} scans; they read a block of many slices at once.`,
             `The better one reaches ${f3(dice('nnf'))} Dice and ${f3(iou('nnf'))} IoU, against ${f3(dice('context'))} and ${f3(iou('context'))} for our model. That is marginally higher.`],
      band: [DEF, HELD, 'Mean of the five: the three bones, the FDP and the FDS.'],
      src: `Leave one person out: ${nScans} scans of 6 people, one training per held-out person.` },
    { draw: drawCost,
      text: [`3D also takes much longer. One 3D training took ${lo} to ${hi} hours on average against about ${DINO_H} for DINOv3, and segmenting a scan takes about ${RUN_X} times longer on a GPU.`,
             'With this little data I stay with 2D for now. We may move to 3D later, as the data grows.'],
      band: ['Hours: the epoch times in the training logs added up; the whisker spans the six trainings.',
             `The 3D trainings stopped early, after ${EPOCHS[0]} to ${EPOCHS[1]} of 1,000 planned epochs.`,
             'DINOv3 trained on an RTX 2080 Ti, the 3D networks on the university cluster.'],
      src: 'Training logs of the six leave-one-person-out models per network; DINOv3 measured at about 2 hours per training.' },
  ];

  function draw(s){
    const st = STATES[s];
    st.draw();
    $('#wy-text').innerHTML = st.text.map(t => `<p>${t}</p>`).join('');
    $('#wy-band').innerHTML = st.band.map(t => `<p>${t}</p>`).join('');
    $('#wy-src').textContent = st.src;
  }
  $('#wy-notes').textContent = `Before the model, one choice: slice by slice or 3D. Our model reads one slice at a time. ` +
    `We also trained two 3D networks on the same ${nScans} scans: nnU-Net ResEnc-L from scratch, and the same network started from nnFoundation CNN weights. ` +
    `With a whole person held out, the better 3D network reaches ${f3(dice('nnf'))} Dice and ${f3(iou('nnf'))} IoU, against ${f3(dice('context'))} and ${f3(iou('context'))} for our model. So 3D is marginally better. ` +
    `Step two, the cost. One 3D training took ${h1(R.mean)} hours on average from scratch and ${h1(N.mean)} from pretrained weights, between ${h1(Math.min(R.lo, N.lo))} and ${h1(Math.max(R.hi, N.hi))} hours, even though every run stopped early. ` +
    `DINOv3 takes about ${DINO_H} hours, on a smaller GPU. Segmenting a scan takes about ${RUN_X} times longer with a 3D network on a GPU. ` +
    `With this little data the gain is small, so I stay with 2D for now. We may move to 3D later, when there is more data.`;
  hooks['s-why2d'] = draw;
  draw(0);
})();
