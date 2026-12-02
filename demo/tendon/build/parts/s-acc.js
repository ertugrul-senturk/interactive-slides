(function(){
  const host = $('#acc-chart'); if (!host) return;
  const P = R2.runs.context.person, d = P.dice, u = P.iou, mm = P.surfaceMm;
  const old = RESULTS.runs.R3, od = old.dice, ou = old.iou;
  const name = k => swatch(k) + structOf(k).plain;
  const avg = v => v.reduce((a, b) => a + b, 0) / v.length;
  const f3 = v => (+v).toFixed(3);
  const nOld = Object.keys(old.perFinger).length;
  const gap = avg(R2.totals.sliceMm);

  // person by person: the mean of the person's scans (as R2.perPerson), and each scan
  const people = Object.keys(P.perPerson).sort();
  const scansOf = p => R2.scans.filter(s => s.person === p);
  const pv = p => scansOf(p).map(s => P.perScan[s.id]);
  const pIou = p => avg(scansOf(p).map(s => P.perScanIou[s.id]));
  const all = R2.scans.map(s => P.perScan[s.id]);
  const pMeans = people.map(p => P.perPerson[p]);

  const HELD = 'Held out: each person is scored by a model trained on the other five people.';
  const DICE = 'Dice and IoU: how much the model’s mask and the hand-made mask overlap. 1 is a perfect match.';
  const DOT = 10;     // px, one scan

  const STATES = [
    {
      draw: () => barChart(host, { cols: { name: 200, bar: 300, val: 76, extra: [104] },
        head: ['Dice on 16 scans of people the model never saw', 'IoU'],
        rows: R2.five.map(k => ({ n: name(k), v: d[k], c: 't', x: [f2(u[k])] }))
          .concat([{ sp: true }], ['dip', 'pip'].map(k => ({ n: name(k), v: d[k], c: 't', x: [f2(u[k])] })),
                  [{ n: 'Mean of the five', v: d.mean5, c: 't', sum: true, x: [f2(u.mean5)] }]) }),
      text: `<p>These are the scores of our DINOv3 model, the context recipe the app uses. It finds the FDP and the first two bones well, at ${f2(d.fdp)}, ${f2(d.proximal)} and ${f2(d.middle)} Dice. The distal bone and the FDS are harder, at ${f2(d.distal)} and ${f2(d.fds)}.</p><p>The two volar plates are new this round and reach ${f2(d.dip)} and ${f2(d.pip)}.</p>`,
      band: [DICE, HELD],
      src: `DINOv3 context recipe, leave one person out: 6 models, 16 scans of 6 people, ordering rule applied. The mean of the five leaves out the plates.`,
    },
    {
      draw: () => {
        const ch = barChart(host, { cols: { name: 200, bar: 300, val: 76, extra: [104] },
          head: ['Mean Dice of the five, each person and each scan', 'IoU'],
          rows: people.map(p => ({ n: 'Person ' + p, sub: `${scansOf(p).length} scan${scansOf(p).length > 1 ? 's' : ''}`, v: P.perPerson[p], c: 't', x: [f2(pIou(p))] })) });
        // under each person's bar: a hairline over the range of the scans, one open dot per scan
        const trs = $$(':scope > .tr', host);
        people.forEach((p, i) => {
          const tr = trs[i], y = tr.offsetTop + tr.offsetHeight - 14, v = pv(p);
          const a = ch.x(Math.min(...v)), b = ch.x(Math.max(...v));
          const line = document.createElement('i'); line.className = 'rng';
          Object.assign(line.style, { left: a.toFixed(1) + 'px', width: (b - a).toFixed(1) + 'px', top: (y - 0.75).toFixed(1) + 'px' });
          host.append(line);
          v.forEach(x => {
            const dot = document.createElement('i'); dot.className = 'dot';
            Object.assign(dot.style, { left: (ch.x(x) - DOT / 2).toFixed(1) + 'px', top: (y - DOT / 2).toFixed(1) + 'px' });
            host.append(dot);
          });
        });
      },
      text: `<p>No person does much worse than the others. The six people score ${f2(Math.min(...pMeans))} to ${f2(Math.max(...pMeans))} on average, and single scans ${f2(Math.min(...all))} to ${f2(Math.max(...all))}.</p><p>In 3D the model’s surfaces lie ${f2(mm.mean5)}&nbsp;mm from the hand-made ones, about two slices.</p>`,
      band: ['Bar: the mean of a person’s scans. Dot: one scan.',
        `Surface distance: the mean gap between the 3D surfaces of model and mask. Two slices are ${f2(2 * gap)}&nbsp;mm apart.`],
      src: `DINOv3 context recipe, leave one person out; each scan scored by the model that never saw its person. 3D distance: mean of the five.`,
    },
    {
      draw: () => barChart(host, { cols: { name: 200, tag: 64, bar: 236, val: 76, extra: [104] },
        head: ['Dice, before and now', 'IoU'],
        rows: [['Mean of the five', 'mean', 'mean5']].concat(R2.five.map(k => [name(k), k, k])).flatMap(([n, ko, kn], i) => (i ? [{ sp: true }] : []).concat([
          { n, tag: 'before', v: od[ko], c: 'k', pr: true, x: [f2(ou[ko])] },
          { n: '', tag: 'now', v: d[kn], c: 't', pr: true, x: [f2(u[kn])] },
        ])) }),
      text: `<p>The two rounds used different tests, and the lab revised the masks in between. So the numbers do not compare exactly.</p><p>The distal bone still rose from ${f2(od.distal)} to ${f2(d.distal)} and the FDS from ${f2(od.fds)} to ${f2(d.fds)}. The FDP went down from ${f2(od.fdp)} to ${f2(d.fdp)}.</p>`,
      band: [`Before: ${nOld} fingers of 3 people. The model had often seen other fingers of the test person.`,
        `Now: 16 scans of 6 people. The test person is never in training.`],
      src: `Before: R3 of the 8-finger round, mean of two trainings. Now: DINOv3 context recipe, leave one person out.`,
    },
  ];
  function draw(s){
    const st = STATES[s];
    [0, 1, 2].forEach(i => host.classList.toggle('s' + i, i === s));
    st.draw();
    $('#acc-text').innerHTML = st.text;
    const band = $('#acc-band'); band.classList.toggle('two', st.band.length === 2);
    band.innerHTML = st.band.map(t => `<p>${t}</p>`).join('');
    $('#acc-src').textContent = st.src;
  }
  hooks['s-acc'] = draw;
  draw(0);
})();
