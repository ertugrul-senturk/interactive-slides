// Runs inside the tendon deck before it is converted to PowerPoint and PDF, where a video cannot play.
// Slides stepped by the arrow key (data-steps) become one page per step on their own and need nothing here.
(() => {
  // The demo recording: each page shows the still of its chapter (the first frame, then where each chapter
  // ends) and the video never plays.
  window.tendonDemoStatic = true;
  // Static pages: nothing may look clickable, so the small "hide masks" buttons in the pictures' corners go
  // (shared.css: html.deck-static .maskbtn); every picture keeps its masks.
  document.documentElement.classList.add('deck-static');
})();
