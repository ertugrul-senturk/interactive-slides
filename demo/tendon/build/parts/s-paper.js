(function(){
  const host = $('#pa-chart'); if (!host) return;
  const P = RESULTS.paper, stv = P.stv;
  const pm = v => v.toFixed(Math.round(v * 1000) % 10 ? 3 : 2);   // as printed: 0.158, 0.10
  const peak = stv.days[stv.mm3.indexOf(Math.max(...stv.mm3))];

  barChart(host, { cols: { name: 120, bar: 440, val: 120 }, max: 2,
    head: ['Scar tissue volume after the repair (mm³)'],
    rows: stv.days.map((d, i) => ({ n: 'Day ' + d, v: stv.mm3[i], c: 'f', err: [stv.mm3[i] - stv.pm[i], stv.mm3[i] + stv.pm[i]],
      txt: `${stv.mm3[i].toFixed(2)}<span class="pm"> ± ${pm(stv.pm[i])}</span>` })) });

  $('#pa-cap').textContent = `Its Fig. 3B: more scar, less bending; days 14 and 28 pooled`;
  $('#pa-band').innerHTML = [
    `The study used ${P.animal} only. A flexor tendon was cut and repaired, and each mouse was scanned four times in four weeks.`,
    `The scar was largest on day ${peak}. More scar went with a toe that bent less (R² ${P.r2Flexion.toFixed(2)}).`,
    `Volumes came within ${P.histologyErrorPct}% of tissue sections, two readers ${P.readerErrorPct}% apart. The authors say hand outlining is slow and should be automated.`,
  ].map(t => `<p>${t}</p>`).join('');
})();
