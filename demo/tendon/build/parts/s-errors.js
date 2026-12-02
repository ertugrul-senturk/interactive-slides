(function(){
  const host = $('#er-chart'); if (!host || typeof R2 === 'undefined' || !R2.errors || !R2.errors.context) return;
  const E = R2.errors.context, R = R2.runs.context.person;
  const f3 = v => (+v).toFixed(3), minus = v => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v);
  const jac = d => d / (2 - d);                       // IoU of one overlap from its Dice
  const plain = k => { const s = structOf(k); return s.kind === 'tendon' ? s.plain : s.plain.toLowerCase(); };
  const key = c => `<i class="key ${c}"></i>`;

  // one row per structure, dots on an axis from 0 to 1, value columns on the right (same grid as barChart)
  function dotRows(spec){
    const C = spec.cols, X = v => C.bar * v;
    host.className = 'chart bars num dr';
    host.style.gridTemplateColumns = [C.name, C.bar].concat(C.extra).map(w => w + 'px').join(' ');
    host.style.width = (C.name + C.bar + C.extra.reduce((a, b) => a + b, 0)) + 'px';
    let h = `<div class="hd" style="grid-column:span 2"><span>${spec.head[0]}</span></div>` + C.extra.map((_, i) => `<div class="hd r">${spec.head[i + 1]}</div>`).join('');
    STRUCT7.forEach((s, i) => {
      if (i === STRUCT.length) h += '<div class="sp"></div>';
      const ds = spec.dots(s.k), vs = ds.map(d => d.v), lo = Math.min(...vs), hi = Math.max(...vs);
      h += `<div class="nm"><span>${swatch(s.k)}${s.plain}</span></div>` +
        `<div class="tr"><i class="cn" style="left:${X(lo).toFixed(1)}px;width:${(X(hi) - X(lo)).toFixed(1)}px"></i>` +
        ds.map(d => `<i class="dot ${d.c}" style="left:${X(d.v).toFixed(1)}px"></i>`).join('') + '</div>' +
        spec.cells(s.k).map(t => `<div class="x">${t}</div>`).join('');
    });
    h += '<div class="axn"></div><div class="axt">' + [0, 0.25, 0.5, 0.75, 1].map(v => `<i style="left:${X(v)}px"></i>` +
      (v * 2 % 1 === 0 ? `<span style="left:${X(v)}px">${v ? v.toFixed(1) : '0'}</span>` : '')).join('') + '</div>' +
      C.extra.map(() => '<div class="axx"></div>').join('');
    host.innerHTML = h;
  }

  // state 1: precision against recall, what the wrong pixels are, the volumes
  const P = R.precision, Rc = R.recall, VB = E.volumeBias;
  const lowRecall = STRUCT7.filter(s => Rc[s.k] < P[s.k]).length;
  const missedBg = STRUCT7.map(s => E.wrong[s.k].missedBackground);
  const allLow = STRUCT.every(s => VB[s.k] < 0);
  const mostLow = STRUCT.slice().sort((a, b) => VB[a.k] - VB[b.k])[0].k;

  // state 2: the FDS by kind of finger, from the scan-by-scan FDS Dice (IoU of a scan follows from its Dice)
  const kindOf = Object.fromEntries(R2.scans.map(s => [s.id, s.finger]));
  const kinds = Object.keys(E.byFinger).sort((a, b) => E.byFinger[a].fds - E.byFinger[b].fds);
  const scansOf = k => Object.keys(R.perScanFds).filter(id => kindOf[id] === k);
  const kindIou = k => { const v = scansOf(k).map(id => jac(R.perScanFds[id])); return v.reduce((a, b) => a + b, 0) / v.length; };
  const worst = Object.keys(R.perScanFds).sort((a, b) => R.perScanFds[a] - R.perScanFds[b])[0];
  const ws = R2.scans.find(s => s.id === worst), worstName = `${ws.hand} ${ws.finger} finger of person ${ws.person}`;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const nScans = R2.totals.scans;

  // state 3: names against ends. Both columns pixel-pooled when R2 has the pooled all-slices Dice; else the mean over scans
  const pooled = !!E.allSlices;
  const allD = k => pooled ? E.allSlices[k] : R.dice[k], allJ = k => pooled ? jac(E.allSlices[k]) : R.iou[k];
  const swaps = [];
  STRUCT7.forEach(s => Object.entries(E.says[s.k]).forEach(([c, v]) => { if (c !== 'background' && c !== s.k) swaps.push({ s: s.k, c, v }); }));
  swaps.sort((a, b) => b.v - a.v);
  const sw = q => `${q.v}% of the ${plain(q.s)} called ${plain(q.c)}`;

  const STATES = [
    {
      draw: () => dotRows({ cols: { name: 170, bar: 250, extra: [86, 86, 88] },
        head: [`Per structure: ${key('k')}precision and ${key('t')}recall`, 'precision', 'recall', 'volume'],
        dots: k => [{ v: P[k], c: 'k' }, { v: Rc[k], c: 't' }],
        cells: k => [f2(P[k]), f2(Rc[k]), minus(VB[k]) + '%'] }),
      text: `<p>Recall is lower than precision for ${lowRecall} of the ${STRUCT7.length} structures, ${f2(Rc.mean5)} against ${f2(P.mean5)} for the mean of the five. The model draws too little.</p>` +
        `<p>${Math.min(...missedBg)} to ${Math.max(...missedBg)}% of its wrong pixels are mask pixels it called background. The volumes of ${allLow ? 'all five' : 'most'} come out too small, the ${plain(mostLow)} by ${Math.abs(VB[mostLow])}%.</p>`,
      band: ['Precision: the share of the model’s pixels that the mask also marks. Recall: the share of the mask the model finds.',
        `Volume: the model’s volume against the mask’s, mean over the ${nScans} scans. Below zero means drawn too small.`,
        'Each scan is scored by the context model that never saw that person.'],
    },
    {
      draw: () => {
        barChart(host, { cols: { name: 200, bar: 360, val: 20, extra: [100] },
          head: [`<span>FDS Dice by kind of finger; ${key('s')}one scan</span>`, 'IoU'], max: 1,
          rows: kinds.map(k => ({ n: cap(k) + ' finger' + (E.byFinger[k].scans > 1 ? 's' : ''), sub: E.byFinger[k].scans + ' scan' + (E.byFinger[k].scans > 1 ? 's' : ''),
            v: E.byFinger[k].fds, c: 't', x: [f2(kindIou(k))] }))
            .concat([{ n: `All ${nScans} scans`, v: R.dice.fds, c: 't', sum: true, x: [f2(R.iou.fds)] }]) });
        host.classList.add('kinds');
        const trs = $$(':scope > .tr', host), W = 360;
        kinds.forEach((k, i) => trs[i].insertAdjacentHTML('beforeend',
          scansOf(k).map(id => `<i class="dot s" style="left:${(W * R.perScanFds[id]).toFixed(1)}px"></i>`).join('')));
      },
      text: `<p>How well the FDS is found depends on the finger. Its Dice is ${f2(E.byFinger[kinds[0]].fds)} on ${kinds[0]} fingers and ${f2(E.byFinger[kinds[kinds.length - 1]].fds)} on ${kinds[kinds.length - 1]} fingers.</p>` +
        `<p>Of the ${nScans} scans, ${E.byFinger.middle.scans} are middle fingers. Only ${E.byFinger.index.scans} are index and ${E.byFinger.little.scans} are little fingers.</p>` +
        `<p>Scans of the same kind of finger also differ. The ${worstName} scores ${f2(R.perScanFds[worst])}.</p>`,
      band: ['FDS: the thinner flexor tendon, the one that bends the middle joint.',
        'The bar is the mean of a kind; each dot under it is one held-out scan.',
        'IoU: the overlap divided by everything either one marks.'],
    },
    {
      draw: () => dotRows({ cols: { name: 170, bar: 250, extra: [130, 130] },
        head: [`Dice: ${key('o')}all slices ${key('t')}slices where both show it`, 'Dice', 'IoU'],
        dots: k => [{ v: allD(k), c: 'o' }, { v: E.bothShow[k], c: 't' }],
        cells: k => [`${f3(allD(k))} → ${f3(E.bothShow[k])}`, `${f3(allJ(k))} → ${f3(jac(E.bothShow[k]))}`] }),
      text: `<p>The model rarely mixes up two structures. The largest mix-up is ${sw(swaps[0])}, then ${sw(swaps[1])}.</p>` +
        `<p>Most of the loss is where a structure starts and ends. On slices where the mask and the model both show the distal bone, its Dice is ${f2(E.bothShow.distal)} instead of ${f2(allD('distal'))}. For the DIP plate it is ${f2(E.bothShow.dip)} instead of ${f2(allD('dip'))}.</p>`,
      band: ['Both show it: the slices where the mask and the model each mark the structure.',
        'The other slices are at the ends, where only one of the two still shows the structure.',
        pooled ? `Both columns: the pixels of all ${nScans} scans added up.` : `All slices: mean over the ${nScans} scans; both show it: the pixels of all scans added up.`],
    },
  ];
  $('#er-src').textContent = `Context model, one person held out: each of the ${nScans} scans scored by the model that never saw that person.`;
  function draw(s){
    const st = STATES[s];
    host.className = 'chart';
    st.draw();
    $('#er-text').innerHTML = st.text;
    $('#er-band').innerHTML = st.band.map(t => `<p>${t}</p>`).join('');
  }
  hooks['s-errors'] = draw;
  draw(0);
})();
