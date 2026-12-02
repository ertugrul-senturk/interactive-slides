(function(){
  if (!$('#s-path')) return;
  const T = R2.totals, P = RESULTS.paper;
  // ranges inside the table: en dash, no spaces
  const range = (a, b, d) => (+a).toFixed(d) === (+b).toFixed(d) ? (+a).toFixed(d) : `${(+a).toFixed(d)}–${(+b).toFixed(d)}`;
  $('#ph-people').textContent = T.people;
  $('#ph-n').textContent = T.scans;
  $('#ph-m-img').textContent = `${P.images} lengthwise`;
  $('#ph-m-gap').textContent = `${(P.spacingUm / 1000).toFixed(2)} mm`;
  $('#ph-m-len').textContent = `${P.roiMm} mm`;
  $('#ph-h-img').textContent = `${T.slicesPerScan[0]}–${T.slicesPerScan[1]} cross-sections`;
  $('#ph-h-gap').textContent = `${range(T.sliceMm[0], T.sliceMm[1], 2)} mm`;
  $('#ph-h-len').textContent = `${range(T.lengthMm[0], T.lengthMm[1], 0)} mm`;
})();
