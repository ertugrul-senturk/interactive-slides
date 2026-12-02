(function(){
  // The recorded demo: each arrow press plays one chapter and stops on its last frame. Whenever the video is not
  // playing, the still of that moment lies over it, so a static export (tendonDemoStatic, set by the export's
  // prep script) and a deck opened from disk show the right picture without playing anything.
  const slide = $('#s-demo'), video = $('#dm-video'), still = $('#dm-still');
  if (!slide || !video) return;
  // chapter ends in seconds of the video (from make_demo_video.py cut, chapters.json)
  const ENDS = [0, 12.933, 26.533, 41.4, 51.4, 65.733];
  const STILLS = ['start', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5'].map(n => `2026-12-tendon/demo/${n}.jpg`);
  const TEXT = [
    'A recording of me using the app on the left little finger. The model never saw this scan in training.',
    'I open the scanner’s zip. The app finds the video, the scan details and the probe positions, and I drag along the slice map to look through the slices.',
    'Segment scan runs the model on all 764 slices on the processor. Each slice shows its masks when it is done, and the slice map fills in.',
    'On one slice the model missed the FDP. I draw around it with the lasso, and that gap on the slice map closes, so 7 gaps become 6.',
    'The 3D model is built from the masks at the recorded slice positions, without AI. I turn it with the mouse.',
    'The list gives each tendon’s volume in mm³ and each bone’s length. Export writes the corrected scan as training data for the next model.',
  ];
  let shown = 0, active = false, playing = 0, raf = 0;

  function showStill(k){
    cancelAnimationFrame(raf); playing = 0;
    still.src = STILLS[k]; still.classList.remove('off');
    if (!video.paused) video.pause();
  }
  function watch(k){
    if (playing !== k) return;
    if (video.currentTime >= ENDS[k] - 0.04 || video.ended){ showStill(k); return; }
    raf = requestAnimationFrame(() => watch(k));
  }
  function play(k){
    showStill(k - 1);
    if (window.tendonDemoStatic){ showStill(k); return; }
    playing = k;
    const started = () => { if (playing !== k) return; still.classList.add('off'); watch(k); };
    const go = () => {
      if (playing !== k) return;
      let p;
      try { p = video.play(); } catch (e) { showStill(k); return; }
      if (p && p.then) p.then(started, () => { if (playing === k) showStill(k); });
      else started();
    };
    // a video that cannot load or play leaves the chapter's end still
    setTimeout(() => { if (playing === k && video.paused) showStill(k); }, 2500);
    if (Math.abs(video.currentTime - ENDS[k - 1]) < 0.01) go();
    else {
      video.addEventListener('seeked', go, { once: true });
      try { video.currentTime = ENDS[k - 1]; } catch (e) { showStill(k); }
    }
  }
  function draw(step){
    const k = Math.max(0, Math.min(5, step));
    $('#dm-text').textContent = TEXT[k];
    $$('#dm-list li').forEach((li, i) => li.classList.toggle('on', i + 1 === k));
    $('#dm-list').classList.toggle('idle', k === 0);
    if (active && k === shown + 1) play(k); else showStill(k);
    shown = k; active = true;
  }
  hooks['s-demo'] = draw;
  new MutationObserver(() => {
    if (!slide.classList.contains('active') && active){ active = false; showStill(shown); }
  }).observe(slide, { attributes: true, attributeFilter: ['class'] });
})();
