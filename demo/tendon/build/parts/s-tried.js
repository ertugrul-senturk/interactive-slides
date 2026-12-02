(function(){
  const host = $('#td-table'); if (!host || typeof R2 === 'undefined' || !R2.tried) return;
  const R = R2.runs.context.person, se = R.se5;
  const f3 = v => (+v).toFixed(3);
  const sgn = v => Math.abs(v) < 5e-4 ? '0.000' : (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(3);
  // short names by key; a key not listed here shows R2's own description
  const ORDER = ['grow', 'vote', 'fingers', 'fine', 'recall'];
  const NAME = {
    grow: 'Every outline grown by a fraction of a mm',
    vote: 'A vote over neighboring slices',
    fingers: 'Every kind of finger drawn equally often',
    fine: 'Outlines decided on a twice finer grid',
    recall: 'The model pushed to draw more',
  };
  const HOW = { grow: 'on the saved masks', vote: 'on the saved masks' };
  const COLS = 7, TRACK = 170 - 24 - 16;          // track column minus its left padding and a right margin

  function render(){
    const rows = R2.tried.slice().sort((a, b) => (ORDER.indexOf(a.key) + 99 * (ORDER.indexOf(a.key) < 0)) - (ORDER.indexOf(b.key) + 99 * (ORDER.indexOf(b.key) < 0)));
    const n = rows.length;
    const rowH = Math.max(46, Math.min(64, Math.floor(270 / (n + 1))));
    const A = Math.max(0.03, 1.15 * Math.max(...rows.map(r => Math.abs(r.changeDice))));
    const X = v => 24 + TRACK * (v + A) / (2 * A);
    const best = rows.reduce((m, r) => (m && m.changeDice >= r.changeDice ? m : r), null);
    const cell = (cls, html) => `<div class="c ${cls}" style="min-height:${rowH}px">${html}</div>`;
    let h = ['What we tried', 'How', 'Dice', 'IoU', 'Change, Dice', 'Change, IoU', 'Change in Dice']
      .map((t, i) => `<div class="h${i >= 2 && i < 6 ? ' r' : ''}${i === 6 ? ' tk' : ''}">${t}</div>`).join('');
    h += cell('nm ref', 'The context model, unchanged') + cell('how ref', 'this deck’s model') +
      cell('r ref', f3(R.dice.mean5)) + cell('r ref', f3(R.iou.mean5)) + cell('r ref', '') + cell('r ref', '') + cell('tk ref', '');
    for (const r of rows){
      const b = r === best && r.changeDice > 0 ? ' best' : '';
      h += cell('nm', NAME[r.key] || r.what) + cell('how', r.kind || HOW[r.key] || '') +
        cell('r', f3(r.dice)) + cell('r', f3(r.iou)) + cell('r' + b, sgn(r.changeDice)) + cell('r', sgn(r.changeIou)) +
        cell('tk', `<i class="dot" style="left:${X(r.changeDice).toFixed(1)}px"></i>`);
    }
    const ticks = [-0.02, 0, 0.02].filter(v => Math.abs(v) < A);
    h += '<div class="c ax"></div>'.repeat(COLS - 1) + '<div class="c ax tk">' +
      ticks.map(v => `<span class="tl" style="left:${X(v).toFixed(1)}px">${v ? sgn(v).replace(/0+$/, '') : '0'}</span>`).join('') + '</div>';
    host.innerHTML = h;
    // the noise band and the zero line over the track column, from the first row to the last
    const tks = $$(':scope > .tk', host), first = tks[1], lastRow = tks[tks.length - 2];
    const x0 = first.offsetLeft, y0 = first.offsetTop, y1 = lastRow.offsetTop + lastRow.offsetHeight;
    const add = (cls, st) => { const e = document.createElement('i'); e.className = cls; Object.assign(e.style, st); host.append(e); };
    add('noise', { left: (x0 + X(-se)).toFixed(1) + 'px', width: (X(se) - X(-se)).toFixed(1) + 'px', top: y0 + 'px', height: (y1 - y0) + 'px' });
    add('zero', { left: (x0 + X(0)).toFixed(1) + 'px', top: y0 + 'px', height: (y1 - y0) + 'px' });

    const over = rows.filter(r => Math.abs(r.changeDice) >= se);
    const t1 = over.length
      ? `<p>Only ${over.map(r => (NAME[r.key] || r.what).replace(/^./, c => c.toLowerCase())).join(' and ')} moves the mean of the five by more than the noise, about ${f3(se)}.</p>`
      : `<p>None of them moves the mean of the five by more than the noise, about ${f3(se)}.</p>`;
    const t2 = best.key === 'recall' && best.precision != null
      ? `<p>Making the model draw more gives the largest change, ${sgn(best.changeDice)}. Recall goes from ${f2(R.recall.mean5)} to ${f2(best.recall)}, but precision drops from ${f2(R.precision.mean5)} to ${f2(best.precision)}.</p>`
      : `<p>The largest change, ${sgn(best.changeDice)}, comes from ${(NAME[best.key] || best.what).replace(/^./, c => c.toLowerCase())}.</p>`;
    $('#td-text').innerHTML = t1 + t2;
    $('#td-note').innerHTML = `<p>Change is measured against the context model on the same ${R.scans} scans, each scored by the model that never saw that person.</p>` +
      `<p>The gray band is ±${f3(se)}, the standard error of the mean Dice. Changes inside it are within the noise.</p>`;
  }
  $('#td-src').textContent = `Every row starts from the context model; one person held out at a time, ${R.scans} scans.`;
  hooks['s-tried'] = render;
  render();
})();
