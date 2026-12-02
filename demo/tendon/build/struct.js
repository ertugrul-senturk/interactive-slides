
/* ---------------- the five structures: one name, one color, everywhere ---------------- */
// k is the key used in RESULTS; name is the anatomical name, said once; plain is what the slides call it afterwards.
const STRUCT = [
  { k: 'proximal', id: 1, name: 'Proximal phalanx', plain: 'Proximal bone', kind: 'bone',   fill: css('--s-prox'), line: css('--s-prox-line') },
  { k: 'middle',   id: 2, name: 'Middle phalanx',   plain: 'Middle bone',   kind: 'bone',   fill: css('--s-mid'),  line: css('--s-mid-line') },
  { k: 'distal',   id: 3, name: 'Distal phalanx',   plain: 'Distal bone',   kind: 'bone',   fill: css('--s-dist'), line: css('--s-dist-line') },
  { k: 'fdp',      id: 4, name: 'FDP tendon',       plain: 'FDP',           kind: 'tendon', fill: css('--s-fdp'),  line: css('--s-fdp-line') },
  { k: 'fds',      id: 5, name: 'FDS tendon',       plain: 'FDS',           kind: 'tendon', fill: css('--s-fds'),  line: css('--s-fds-line') },
];
// Round 2 (16 scans): the lab also draws the two volar plates, the thick pads on the palm side of the two finger
// joints. Keys as in R2; colors from the lab's label key. STRUCT7 = the five and the two plates.
const PLATES = [
  { k: 'dip', id: 8, name: 'DIP volar plate', plain: 'DIP plate', kind: 'plate', fill: css('--s-dip'), line: css('--s-dip-line') },
  { k: 'pip', id: 9, name: 'PIP volar plate', plain: 'PIP plate', kind: 'plate', fill: css('--s-pip'), line: css('--s-pip-line') },
];
const STRUCT7 = STRUCT.concat(PLATES);
const structOf = k => STRUCT7.find(s => s.k === k);
// two decimals for a Dice score, "0.62"; one decimal for mm and mm³ unless told otherwise
const f2 = v => (+v).toFixed(2), f1 = v => (+v).toFixed(1), pct = v => Math.round(v * 100) + '%';
