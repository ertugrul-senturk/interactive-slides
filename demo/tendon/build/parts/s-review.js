(function(){
  const host = $('#rv-facts'); if (!host) return;
  const V = R2.review || {};
  if (!V.decided) { host.parentNode.style.display = 'none'; return; }
  const rows = [
    ['First review', `${V.decided} of ${V.listed} slices decided`],
    ['Approved', `${V.approved}, and ${V.notSure} marked not sure`],
    ['Started from the AI’s mask', `${V.startedFromAi} of the ${V.approved}`],
    ['Then corrected by hand', `${V.aiCorrected} of those ${V.startedFromAi}`],
  ];
  host.innerHTML = rows.map(([l, v]) => `<span class="fl">${l}</span><span class="fv num">${v}</span>`).join('');
  $('#rv-src').textContent = `First review by one reviewer from the lab, ${V.listed} slices of the 16 scans. Corrected means the approved mask matches the AI's mask by less than 90%.`;
})();
