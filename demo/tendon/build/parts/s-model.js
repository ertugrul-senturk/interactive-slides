(function(){
  const host = $('#md-fig'); if (!host) return;
  const words = ['', '', '', '', '', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const nClasses = words[R2.structs.length + 1];   // background and the trained structures
  // the models we trained, mean Dice of the five with a whole person held out (R2); nnU-Net 2D only ran on the
  // first 8 fingers (TendonSegmentation docs/ladder-results.md, run N 2D: 0.619; DINOv3 base there: 0.621)
  const f3 = v => (+v).toFixed(3), d = k => R2.runs[k].person.dice.mean5, iou = k => R2.runs[k].person.iou.mean5;
  const N2D = { dice: 0.619, iou: 0.478, base: 0.621 };
  const ROWS = [
    ['DINOv3, context', 'in the app', d('context'), iou('context'), true],
    ['DINOv3, base', 'as drawn above', d('base'), iou('base')],
    [R2.runs.resenc.label, '3D', d('resenc'), iou('resenc')],
    [R2.runs.nnf.label, '3D', d('nnf'), iou('nnf')],
    ['nnU-Net, 2D', 'first 8 fingers', N2D.dice, N2D.iou],
  ];
  $('#md-runs').innerHTML = '<span class="hd">Models we trained</span><span class="hd v">Dice</span><span class="hd v">IoU</span>' +
    ROWS.map(([n, sub, v, u, on]) => `<span class="${on ? 'on' : ''}">${n} <small>${sub}</small></span><span class="v${on ? ' on' : ''}">${f3(v)}</span><span class="v${on ? ' on' : ''}">${f3(u)}</span>`).join('');
  $('#md-notes').textContent = `This is the model, in two parts. The blue part is DINOv3, a Vision Transformer that Meta trained on 1.7 billion images without any labels. ` +
    `I take it as it is and only fine-tune it gently, with a learning rate ten times smaller. It gives one feature for every 16 by 16 pixel patch. ` +
    `The red part is mine: a small decoder that I train from scratch. It joins features from four depths of the backbone with a quarter-size view of the slices, and turns them into a mask that names every pixel, background or one of seven structures, so ${nClasses} classes. ` +
    `The input is three slices, 0.33 millimeters apart, put in as the three color channels. The mask on the right is a real output, on a finger this model never saw. ` +
    `DINOv3 is the model the app uses, in the context recipe that also sees far slices, which comes later; it reaches ${f3(d('context'))} Dice and ${f3(iou('context'))} IoU with a whole person held out. ` +
    `We also trained other models. The base recipe drawn here reaches ${f3(d('base'))}. The two 3D networks from the last slide reach ${f3(d('resenc'))} and ${f3(d('nnf'))}. ` +
    `On the first 8 fingers we also trained nnU-Net in 2D; it reached ${f3(N2D.dice)}, the same as DINOv3 base on those fingers, ${f3(N2D.base)}.`;
  const A = '2026-12-tendon/method/';
  const W = 1070, PH = 160, PW = 200, OFF = 12, BW = 170, CAP = 30;
  const stackW = PW + 2 * OFF, stackH = PH + 2 * OFF;
  const gap = (W - stackW - 2 * BW - PW) / 3;
  const H = stackH + CAP, axis = 2 * OFF + PH / 2;   // the axis runs through the front picture
  const svg = svgOf(W, H, 'Three neighboring slices go into DINOv3, then into my decoder, which gives the mask'); host.append(svg);
  // in: the slice in front, its neighbors 0.33 mm before and after behind it
  const x0 = 0;
  ['model-in-102.jpg', 'model-in-098.jpg', 'model-in-100.jpg'].forEach((f, i) => picture(svg, A + f, x0 + (2 - i) * OFF, i * OFF, PW, PH, { us: true }));
  label(svg, x0, stackH + 23, 'the slice and its neighbors', { anchor: 'start', size: DS.small, color: 'gray' });
  // DINOv3 (given, blue), my decoder (red); boxes of one size on the axis
  const bx1 = x0 + stackW + gap, bx2 = bx1 + BW + gap, by = axis - PH / 2;
  box(svg, bx1, by, BW, PH, { color: 'frozen', title: 'DINOv3', sub: 'pretrained by Meta\non 1.7 billion images\nwithout labels' });
  box(svg, bx2, by, BW, PH, { color: 'tuned', title: 'Decoder', sub: 'mine, trained\nfrom scratch' });
  // out: the mask
  const ox = bx2 + BW + gap;
  picture(svg, A + 'model-out-100.jpg', ox, by, PW, PH, { us: true, plain: A + 'model-out-100-plain.jpg' });
  label(svg, ox, stackH + 23, 'the mask', { anchor: 'start', size: DS.small, color: 'gray' });
  // arrows on the axis, each with its label above it
  [[x0 + stackW, bx1, 'as the three\ncolor channels'], [bx1 + BW, bx2, 'a feature per\n16 × 16 patch'], [bx2 + BW, ox, 'a class\nper pixel']].forEach(([a, b, s]) => {
    arrow(svg, [[a + 8, axis], [b - 8, axis]]);
    label(svg, (a + b) / 2, axis - 34, s, { size: DS.small, lh: 19 });
  });
})();
