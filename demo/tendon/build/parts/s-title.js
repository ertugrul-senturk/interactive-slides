(function(){
  const n = $('#ti-n'); if (n) n.textContent = `${R2.totals.scans} labeled scans of ${R2.totals.fingers} fingers`;
  // the same finger as a slowly turning model on its plate (app/model3d.js, loaded with the 3D slide); the still picture stays if it is missing
  const host = $('#title-3d'); if (!host || !window.tendonModel) return;
  const w = host.clientWidth, h = host.clientHeight;
  const cv = document.createElement('canvas');
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The 3D model of one finger, built from the masks of all its slices');
  host.replaceChildren(cv);
  window.tendonModel(cv, { width: w, height: h, yaw: -0.6, pitch: 0.8, fill: 0.95, cy: 0.5 });
})();
