(function(){
  if (!$('#s-next')) return;
  const T = R2.totals, K = T.fingerKinds || {};
  $('#nx-n').textContent = T.scans;
  const V = R2.review || {};
  if (V.decided) { $('#nx-decided').textContent = V.decided; $('#nx-listed').textContent = V.listed; }
  if (V.listed) $('#nx-src-listed').textContent = V.listed;
  if (V.groups) $('#nx-groups').textContent = V.groups;
  if (K.little != null) $('#nx-little').textContent = K.little;
  if (K.index != null) $('#nx-index').textContent = K.index;
})();
