(function(){
  const host = $('#ur-chart'); if (!host) return;
  const RUN = RESULTS.runs, noise = RESULTS.seedNoise.largestMeanChange;
  const f3 = v => (+v).toFixed(3), sgn = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(3);
  const s2 = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2);
  const m = r => RUN[r].dice.mean;
  // the two October 7 fingers where nnU-Net 3D finds no distal bone at all (distal Dice 0.000 in
  // runs_ladder/N_3d_fullres/0 and /1, heldout_metrics.json; not part of RESULTS)
  const NO_DISTAL = ['2026-10-07_123845', '2026-10-07_120546'];

  const fingers = RESULTS.fingers.map(f => ({ ...f, a: RUN.R3.perFinger[f.id], b: RUN.N3d.perFinger[f.id] }));
  const days = [...new Set(fingers.map(f => f.day))];
  const people = day => [...new Set(fingers.filter(f => f.day === day).map(f => f.person))];
  const nBetter = fingers.filter(f => f.b > f.a).length;
  const best = fingers.reduce((x, f) => (f.b - f.a > x.b - x.a ? f : x));
  const lost = fingers.filter(f => NO_DISTAL.includes(f.id));
  const lower = s => s[0].toLowerCase() + s.slice(1);
  const hand = RESULTS.handSliceChange.mean;
  const mode = cls => { host.classList.remove('tall', 'dense'); if (cls) host.classList.add(cls); return host; };
  const run = (r, sub, c, x) => ({ n: RUN[r].label, sub, v: m(r), c, nc: c === 't', x });
  const DICE = 'Dice compares a mask with the hand-made one: 1 means identical, 0 no overlap. Here the mean of the five structures.';

  const STATES = [
    {
      draw: () => barChart(mode('tall'), { cols: { name: 280, bar: 300, val: 0, extra: [100] }, fmt: f3,
        head: ['Mean Dice of the five structures', 'difference'],
        rows: [
          { grp: 'Slice by slice' },
          run('R0', 'my model, three slices', 't', ['']),
          run('N2d', 'one slice at a time', 'g', [sgn(m('N2d') - m('R0'))]),
          { grp: 'Seeing along the finger' },
          run('R3', 'my model, + far slices and place', 't', ['']),
          run('N3d', 'blocks of 112 neighboring slices', 'g', [sgn(m('N3d') - m('R3'))]),
        ] }),
      text: () => `<p>Each nnU-Net is set next to the run of mine that sees about as much. nnU-Net 2D is ${f3(m('R0') - m('N2d'))} below R0, and nnU-Net 3D is ${f3(m('R3') - m('N3d'))} below R3.</p><p>Two trainings of one of my recipes already differ by up to ${f3(noise)}, so both pairs are ties.</p>`,
      band: ['nnU-Net is a standard network, trained from scratch: the 2D one sees one slice at a time, the 3D one blocks of 112 neighboring slices.',
        'R0 sees three neighboring slices. R3 also sees slices far along the finger and is told its place in the finger.', DICE],
      src: 'R0 and R3: mean of two trainings; nnU-Net: one training each. Same four splits, scored the same way, ordering rule applied.',
    },
    {
      draw: () => barChart(mode('dense'), { cols: { name: 220, tag: 40, bar: 320, val: 0, extra: [100] }, fmt: f3,
        head: ['Mean Dice of the five structures, per finger', '3D − R3'],
        rows: days.flatMap(day => {
          const p = people(day);
          return [{ grp: `${day}, person${p.length > 1 ? 's' : ''} ${p.join(' and ')}` }].concat(
            fingers.filter(f => f.day === day).sort((x, y) => y.a - x.a).flatMap((f, i) => (i ? [{ sp: true }] : []).concat([
              { n: f.name, tag: 'R3', v: f.a, c: 't', pr: true, x: [''] },
              { n: '', tag: '3D', v: f.b, c: 'g', pr: true, x: [sgn(f.b - f.a)] },
            ])));
        }) }),
      text: () => `<p>Finger by finger they differ more than on average. nnU-Net 3D is better on ${nBetter} of the ${fingers.length} fingers, most on the ${lower(best.name.replace(', person', ' finger, person'))} (${f3(best.b)} against ${f3(best.a)}).</p><p>On two of the ${days[0]} fingers (${lost.map(f => lower(f.name)).join('; ')}) it finds no distal bone at all and ends ${s2(Math.max(...lost.map(f => f.b - f.a))).slice(1)} to ${s2(Math.min(...lost.map(f => f.b - f.a))).slice(1)} lower.</p>`,
      band: null,
      src: `R3: mean of two trainings, which differ by up to ${s2(RESULTS.seedNoise.largestFingerChange).slice(1)} on one finger; nnU-Net 3D: one training.`,
    },
    {
      draw: () => barChart(mode('tall'), { cols: { name: 280, bar: 400, val: 0 }, fmt: f3, max: 0.15,
        head: ['Outline change between neighboring slices'],
        rows: [
          { n: RUN.R0.label, sub: 'my model', v: RUN.R0.sliceChange.mean, c: 't', nc: true },
          { n: RUN.R3.label, sub: 'my model, + far slices and place', v: RUN.R3.sliceChange.mean, c: 't', nc: true },
          { n: RUN.N2d.label, sub: 'one slice at a time', v: RUN.N2d.sliceChange.mean, c: 'g' },
          { n: RUN.N3d.label, sub: 'blocks of 112 slices', v: RUN.N3d.sliceChange.mean, c: 'g' },
        ],
        ref: { v: hand, label: `hand-made masks ${f3(hand)}` } }),
      text: () => `<p>My runs change more than the hand-made masks, so their outlines flicker from slice to slice.</p><p>nnU-Net 3D, which sees the slices together, changes least, ${f3(RUN.N3d.sliceChange.mean)}: a little less than the hand-made masks.</p>`,
      band: ['Outline change: one minus the Dice between a structure’s mask on one slice and on the next. 0 means no change at all.',
        'Real outlines change a little from slice to slice, so a value below the hand-made one means smoother than the truth, not better.'],
      src: 'Mean over neighboring slices, the five structures and the 8 held-out fingers; my runs: mean of two trainings.',
    },
  ];

  function draw(s){
    const st = STATES[s];
    st.draw();
    $('#ur-text').innerHTML = st.text();
    const band = $('#ur-band');
    band.style.display = st.band ? '' : 'none';
    if (st.band){ band.classList.toggle('two', st.band.length === 2); band.innerHTML = st.band.map(t => `<p>${t}</p>`).join(''); }
    $('#ur-src').textContent = st.src;
  }
  hooks['s-unet-res'] = draw;
  draw(0);
})();
