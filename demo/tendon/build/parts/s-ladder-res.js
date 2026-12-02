(function(){
  const host = $('#lr-chart'); if (!host) return;
  const RUN = RESULTS.runs, noise = RESULTS.seedNoise.largestMeanChange;
  const f3 = v => (+v).toFixed(3), sgn = v => Math.abs(v) < 5e-4 ? '0.000' : (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(3);
  const m = r => RUN[r].dice.mean;
  const better = (a, b) => Object.keys(RUN[a].perFinger).filter(id => RUN[a].perFinger[id] > RUN[b].perFinger[id]).length;
  const nF = Object.keys(RUN.R0.perFinger).length;
  const c = r => r === 'R0' ? 'k' : 't';
  const tall = on => { host.classList.toggle('tall', on); return host; };

  const BAND = [
    `The gray band: two trainings of the same recipe differ by up to ${f3(noise)} in the mean.`,
    'Each run keeps everything of the run before it and adds one thing.',
    `Every score is the mean of two trainings, on the ${nF} held-out fingers.`,
  ];
  const STATES = [
    {
      draw: () => barChart(tall(true), { cols: { name: 280, bar: 300, val: 0, extra: [100] }, fmt: f3,
        head: ['Mean Dice of the five structures', 'against R0'],
        rows: ['R0', 'R1', 'R2', 'R3'].map(r => ({ n: RUN[r].label, sub: r === 'R0' ? RUN[r].adds : '+ ' + RUN[r].adds,
          v: m(r), c: c(r), nc: true, x: [r === 'R0' ? '' : sgn(m(r) - m('R0'))] })),
        noise: { from: m('R0'), to: m('R0') + noise, label: `two trainings differ by up to ${f3(noise)}` } }),
      text: () => `<p>R3, with all three additions, scores ${f3(m('R3') - m('R0'))} above R0: a small gain, not much larger than the noise between two trainings.</p><p>Most of it comes from R1, which is better on ${better('R1', 'R0')} of the ${nF} fingers. R2 and R3 each add less than the noise.</p>`,
      src: 'Each run trained twice with different seeds, ordering rule applied. Noise: the largest change of a mean between two trainings (R3).',
    },
    {
      draw: () => barChart(tall(false), { cols: { name: 200, tag: 44, bar: 336, val: 0, extra: [100] }, fmt: f3,
        head: ['Dice per structure, R0 against R3', 'change'],
        rows: STRUCT.flatMap((s, i) => {
          const a = RUN.R0.dice[s.k], b = RUN.R3.dice[s.k];
          return (i ? [{ sp: true }] : []).concat([
            { n: swatch(s.k) + s.plain, tag: 'R0', v: a, c: 'k', pr: true, x: [''] },
            { n: '', tag: 'R3', v: b, c: 't', pr: true, x: [sgn(b - a)] },
          ]);
        }) }),
      text: () => { const d = RUN.R0.dice, e = RUN.R3.dice; return `<p>The gain is in the bones: the distal bone goes from ${f2(d.distal)} to ${f2(e.distal)}, the middle bone from ${f2(d.middle)} to ${f2(e.middle)}.</p><p>The tendons do not move. The FDP stays at ${f2(e.fdp)}, and the FDS changes by less than 0.01.</p>`; },
      src: `R0 and R3, each the mean of two trainings, on the ${nF} held-out fingers, ordering rule applied.`,
    },
  ];

  $('#lr-band').innerHTML = BAND.map(t => `<p>${t}</p>`).join('');
  function draw(s){
    const st = STATES[s];
    st.draw();
    $('#lr-text').innerHTML = st.text();
    $('#lr-src').textContent = st.src;
  }
  hooks['s-ladder-res'] = draw;
  draw(0);
})();
