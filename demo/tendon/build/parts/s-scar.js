(function(){
  if (!$('#s-scar')) return;
  $$('#s-scar .sc-arrow').forEach(svg => {
    const w = +svg.getAttribute('width'), h = +svg.getAttribute('height');
    arrow(svg, [[8, h / 2], [w - 8, h / 2]]);
  });
  // step k shows the pieces marked data-k="k": what scar is, who did worse, where a model helps
  hooks['s-scar'] = step => $$('#s-scar [data-k]').forEach(e => e.classList.toggle('on', +e.dataset.k === step));
})();
