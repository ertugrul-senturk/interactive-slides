# Tendon report deck, round 2: the brief for the update to 16 scans

The deck (`public/decks/2026-12-tendon-segmentation.html`) was built for 8 labeled fingers. The lab has since
sent 16 labeled scans and every model was trained again. The presenter approved this plan on 2026-12-01:
**round 2 is the story**; the 8-finger numbers stay only as a "before" column; the deck keeps its length.

Read first, in this order: `BRIEF.md` sections 0 to 2 (how the deck is built from parts, the look, the words;
its sections 3 and 6 are the OLD content, superseded here), `DESIGN.md`, `STYLE.md`, then this file. Everything
those files say about layout, components, colors, wording and checking still holds. What the presenter says
about slides, in his words: too complicated, too wordy, too AI-looking, sloppy. One more rule from him:
**every table or chart that shows Dice also shows IoU next to it.**

You own only the part files of your slides (`parts/<id>.html|css|js`) and your own asset files and scripts.
Shared files (`shared.css`, `shared-top.js`, `struct.js`, `draw.js`, `results.js`, `round2.js`, `scene.js`,
`shared-end.js`, `head.html`, `assemble.py`, `order.txt`) are the orchestrator's: if you need a change there,
say so in your report (exception named in your task). Do not commit, push, start a dev server, or touch the
tendon project (`C:/Users/ASUS/Repositories/TendonSegmentation`: read only). Never use the graphics card:
everything on the processor.

Build `python demo/tendon/build/assemble.py`; look with
`node .claude/skills/paper-deck/scripts/shot.mjs 2026-12-tendon-segmentation.html "<your scratch dir>" <ids>`
(add `--eval "for(let i=0;i<K;i++)dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))"` for step K).
**Read every PNG you make** and iterate until each state is clean. Other agents work at the same time: a page
error from a slide that is not yours is not your problem; build again later.

## What changed in the data

- **16 labeled scans of 14 fingers from 6 people** (8 fingers of 3 people before), 6,666 labeled slices, three
  scanning days (October 7: 4 scans, October 24: 5, November 18: 7). 9 of the 16 are middle fingers, 3 index,
  2 ring, 2 little. Two fingers were scanned twice on the same day (person D right middle, person E left middle).
- People on slides are **A to F** (never the subject numbers): A, B, C as before; D, E, F are new. Scans are
  named by finger and person ("Right ring, person C"); the repeat scans add "scan 1" / "scan 2".
- The lab revised the masks of the old scans too and added labels: the **DIP and PIP volar plate** (the thick
  pads on the palm side of the two finger joints; drawn on 11 and 14 of the 16 scans) and **lower-confidence
  stretches** of the FDP and FDS (the annotator was not sure the tendon is there; on 10 scans each). Plain
  names on slides: "DIP plate", "PIP plate", "lower-confidence FDP / FDS".
- Label values in `data/scans/<id>/labels/NNNN.png` (tendon project): 1 proximal, 2 middle, 3 distal phalanx,
  4 FDP, 5 FDS, 6 lower-confidence FDP, 7 lower-confidence FDS, 8 DIP plate, 9 PIP plate, 10 metacarpal (one
  scan, ignored). The old asset scripts in `demo/tendon/` assume values 1 to 5 only: check before reusing one.
- Rules of round 2 (`docs/training-round2.md`, `scripts/protocol.py`): seven structures are trained (the five
  and the two plates). On a lower-confidence pixel "tendon" and "background" both count as right, and the pixel
  is not scored. A scan on which a plate was never drawn does not teach "no plate".

## What changed in the test

- **Leave one person out**: six models, each trained on five people and scored on all scans of the sixth. This
  is the main number. Stricter than round 1, where a model was scored on 2 held-out fingers but had usually seen
  other fingers of the same person.
- **Balanced four folds**, the second test: 12 scans train, 4 test, every scan tested once, people and kinds of
  finger mixed, the two scans of one finger always together.
- One training per fold (round 1 had two seeds). Noise is read from the spread over the 16 scans: the standard
  error of a mean Dice is about 0.014; of a difference between two runs on the same scans 0.005 to 0.017
  (`R2.pairs`). **A difference under about 0.015 cannot be told apart from noise: say so wherever one is shown.**

## The numbers: `R2` (new) and `RESULTS` (old, for "before")

`round2.js` holds `const R2 = {...}`, written by `demo/tendon/fill_round2.py` (its header comment documents
every key; read it). **Render every number from `R2` (or `RESULTS` for the 8-finger round); do not type
numbers.** A sentence may state a number, built from `R2` in the slide's JS. Round Dice and IoU to two decimals
in sentences and three in charts that compare runs (as `s-ladder-res.js` did). `STRUCT7` (struct.js) = the five
structures plus the two plates (`k: 'dip' | 'pip'`, colors `--s-dip`, `--s-pip`); `structOf(k)` knows all seven;
`--s-unsure-fdp`, `--s-unsure-fds` are the lab's colors for the lower-confidence stretches.

Runs in `R2.runs` (each with `.person` and `.balanced`, either may be null):

| key | what | person folds, mean of the five: Dice / IoU |
|---|---|---|
| `base` | DINOv3 ViT-B, one slice with two neighbors: the recipe of round 1's R0 and of the app's model | 0.668 / 0.518 |
| `context` | base + far slices along the finger + place within each structure + position in the scan (round 1's R3): **the model of this deck** | 0.680 / 0.531 |
| `resenc` | nnU-Net ResEnc-L, a 3D network from scratch | being scored: read it from `R2` |
| `nnf` | the same network started from nnFoundation CNN weights | 0.694 / 0.550 |
| `n4`, `n8` | `base` trained on 4 and on 8 scans (learning curve) | 0.642 / 0.492, 0.628 / 0.479 |
| `fingers`, `fine` | two variants of `context` that did not help | 0.671 / 0.522, 0.676 / 0.527 |

`context`, person folds, per structure (Dice / IoU): proximal bone 0.73 / 0.58, middle bone 0.75 / 0.60, distal
bone 0.58 / 0.43, FDP 0.77 / 0.63, FDS 0.57 / 0.41, DIP plate 0.68 / 0.52, PIP plate 0.76 / 0.62. Precision
0.75, recall 0.65. Per person 0.63 to 0.71; per scan 0.57 to 0.79. Surface distance 0.34 mm (mean of five).
"Mean of the five" (`mean5`) is the headline everywhere, so it compares with round 1; `mean7` includes the plates.
Round 1 for "before" (`RESULTS.runs`): R0 0.621 Dice / 0.479 IoU, R3 0.645 / 0.497, 8 fingers, 3 people, masks
before the lab's revision. **Before and now are different tests and partly different masks: never present the
difference as a clean gain; label the old column "8 fingers, earlier test".**

Held-out predictions of round 2 for pictures: `runs_round2/<dino_base|dino_context|nnfound_cnn|nnunet_resenc>/
<loso-109…115|bal4-1…4>/pred_<scan>.npz` (`pred` [slices, H, W] uint8 with values 0 background, 1 to 5 the five,
6 DIP plate, 7 PIP plate, at 0.02 mm per pixel, ordering rule applied; `labeled` = the slice numbers the rows of
`pred` stand for, or indices into `pred` when `pred` covers every slice: check the lengths). The hand-made masks
on the same grid: `scripts/error_breakdown.py` function `masks(scan_id)` (values as `protocol.encode`: 0 to 7 as
above, 250 / 251 lower-confidence FDP / FDS, 255 not scored). Subject numbers of the fold names: 110 = A,
109 = B, 111 = C, 113 = D, 114 = E, 115 = F.

Pythons: `C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python` (numpy, PIL, onnxruntime, VTK,
PySide6; no OpenCV) and, with numpy, OpenCV, PIL, SimpleITK,
`C:/Users/ASUS/AppData/Local/Temp/claude/04cb396b54651725/3b45247e-2097-4ba1-8bef-871313a857e5/scratchpad/testenv/Scripts/python`.
Use `-X utf8`. In Bash heredocs backslashes and quotes get mangled: write scripts to a file and run the file.
New asset scripts go in `demo/tendon/` (name them `r2_<what>.py`), assets in `public/decks/2026-12-tendon/<group>/`
(JPEG 88 to 92 for ultrasound, under 600 KB each).

## The slides after the update (22 content slides, then demo and references)

`s-title, s-goal, s-scan, s-data, s-why2d, s-model, s-train, s-order, s-acc, s-examples, s-recipes, s-curve,
s-errors, s-tried, s-nets, s-app, s-3d, s-volume, s-paper, s-path, s-next, s-summary, s-demo, s-refs`.
Gone: `s-ladder`, `s-ladder-res` (merged into `s-recipes`), `s-unet`, `s-unet-res`, `s-unet-plan` (merged into
`s-nets`); their part files stay on disk as examples to copy from. Unchanged: `s-goal`, `s-3d`, `s-volume`,
`s-paper`, `s-demo`. Titles (h2) below are fixed. Text given here is direction, not final copy: his voice,
first person, short full sentences, two or three per step, nothing overstated, every term defined once.

### Group A: data and method (`s-title`, `s-scan`, `s-data`, `s-model`, `s-train`, `s-order`)

- **s-title**: only the lede's last sentence: "This is where the project stands with 16 labeled scans of 14 fingers."
- **s-scan** "What one scan contains": same slide. The finger scene (`scene.js`, made by `make_scene.py`) and
  the three slice pictures (`intro/`) were made from the old masks of the right ring finger (113640): make them
  again from the current masks (group A may run `make_scene.py` and let it rewrite the scene lines in
  `scene.js`; adapt the scripts to the new label values first). Lower-confidence tendon pixels are drawn as the
  tendon in a lighter tone or left out, whichever is cleaner; say which in your report. Name the volar plates
  once, in the key or in one sentence of the step where a joint is in view, if a clean slice shows one; do not
  add a step.
- **s-data** "Sixteen labeled scans". 2 states. State 1: all 16 scans in one chart, one row per scan on a shared
  mm axis, grouped by person A to F (a thin rule or a group label between people), tracks as in the old `s-data`
  but compact enough for 16 rows (the plate may use the full height; rows about 26 px), the number of labeled
  slices at the row's end, the two fingers scanned twice visibly paired. Text: 16 scans of 14 fingers from 6
  people, 6,666 labeled slices, three scanning days, every mask drawn by hand in Amira by the orthopedics lab;
  9 of the 16 are middle fingers. State 2, "what the lab added to the masks": the same chart with the two plates
  (small marks at the joints, their colors) and the lower-confidence stretches (the tendon's bar hatched or
  lighter) brought out and the rest toned down, a key for them, and two or three sentences: what a volar plate
  is; that the annotator can now say "I am not sure the tendon is still there"; and how training treats both
  (the two rules above, in plain words). From `R2.scans`, `R2.totals`.
- **s-model** "The model": the output is now "one of eight classes per pixel" (background and seven
  structures); if the output picture or a fact line says five structures or six classes, fix it. Nothing else.
- **s-train** "Training and testing". 3 states as now. State 1 (one training step) and state 3 (what Dice is):
  keep the design; remake the pictures from round 2 (a `dino_context` person-fold prediction; compute the Dice
  of the example and also state its IoU: "IoU = overlap / everything either one marks"). State 2 (the test):
  the 16 scans as columns grouped by person A to F, six rows for the six models, held-out person dark, the rest
  gray; under or beside it, smaller, the four balanced folds. Sentences: I train on five people and score the
  model on every scan of the sixth, so no person is scored by a model that saw any of their fingers; the second
  test holds out four mixed scans at a time. Facts block: steps 12,000; crops per step 4; crop 640 × 512 at
  0.02 mm; loss cross-entropy plus Dice; tests: 6 models leave one person out, 4 models balanced folds. From
  `R2.folds`, `R2.scans`.
- **s-order** "The ordering rule": pictures and steps stay (the app's model on the left little finger). Only
  the numbers of the last state change: Dice before and after the rule on the 16 held-out scans for `context`
  (`R2.runs.context.person.unordered` against `.dice`, the three bones and the mean of five; IoU from
  `.unorderedIou` and `.iou`). The honest sentence stays: the score barely moves; the rule is there for a valid
  anatomy. Fix "eight held-out fingers" wherever it appears.

### Group B: results (`s-acc`, `s-examples`, `s-recipes`)

- **s-acc** "Accuracy on people the model never saw". 3 states, L-chart. State 1: `context`, person folds, Dice
  per structure as seven bars (the five, a small gap, the two plates) with IoU as the value column next to it,
  and the mean of the five (0.68 Dice, 0.53 IoU); red bars. Sentences: the two tendons and three bones as they
  are (FDP and two bones found well, distal bone and FDS about half), and that the plates, new this round, are
  already at 0.68 and 0.76. State 2: person by person (A to F) and scan by scan (dots or short bars under each
  person, 0.57 to 0.79), plus the surface distance in mm; the point: no person falls apart, the spread between
  scans is larger than between people. State 3, "before and now": the mean of five and each of the five
  structures, 8-finger round (R3 of `RESULTS`, gray or ink) against `context` on 16 scans (red), Dice with IoU;
  the text names the caveat plainly (a different, stricter test and revised masks) and what stands out anyway
  (distal bone 0.51 to 0.58, FDS 0.50 to 0.57, FDP 0.80 to 0.77). Band: what Dice and IoU are; what "held out"
  means now (a whole person).
- **s-examples** "AI masks next to hand-made masks". 3 states, big sharp pictures, left "Hand-made", right
  "Model" (`context`, the person-fold model that never saw that person), same crop. State 1: a slice where it
  works. State 2: a slice where the FDS is missed or thinner than the mask (typical: a little or index finger).
  State 3: a joint with a volar plate (found, or found a few slices early or late: say which). Choose typical
  slices by per-slice Dice, then by looking; draw lower-confidence regions as a thin dashed outline or leave
  them out; the seven structure colors only. Source line: finger, person, slice.
- **s-recipes** "Two recipes: base and context". 3 states, replaces `s-ladder` and `s-ladder-res` (copy their
  drawing code). State 1, base, on the shared finger chart for one slice at about 30 mm: the slice and its two
  neighbors 0.33 mm away. State 2, context: the same picture with the ten far slices (1.5, 4, 8, 16, 32 mm
  before and after), and the two other additions as short readouts (the model also predicts how far along each
  structure the slice is; it is told the slice's mm from the start and the end of the scan); one sentence why
  (one slice cannot know which bone it is in, or whether the FDS has ended). State 3, the result, L-chart or a
  chart on the plate: base against context on both tests, Dice and IoU, with the change, its standard error and
  "better on N of 16 scans" from `R2.pairs['context-base']`; sentences: context is ahead by about 0.013 to
  0.017 on both tests, about the size of the noise; most of the gain is the proximal bone
  (0.70 to 0.73); on 8 fingers the same additions gave +0.024 (`RESULTS`); it is the model I keep.

### Group C: what the 16 scans taught (`s-curve`, `s-errors`, `s-tried`): all new

- **s-curve** "Does more data help". 2 states. The base recipe trained on 4, on 8, and on all training scans
  (11 to 14 in the person folds, 12 in the balanced folds), same test scans (`R2.curve`). State 1: the mean of
  the five, Dice and IoU, at the three sizes, both tests pooled (0.636, 0.643, 0.665 Dice), with the two tests
  shown separately as small marks or a second row so it is visible that they disagree at 8 scans (0.628 against
  0.659): one training per point, so the step from 4 to 8 is inside the noise and only the rise to all scans
  shows. State 2: per structure, pooled: FDS 0.46, 0.54, 0.57 and the plates (DIP 0.52, 0.62, 0.66; PIP 0.63,
  0.68, 0.73) still rise; the bones and the FDP stay where they are. The reading, in his words and marked as a
  reading: more scans keep helping the FDS and the plates; the bones are not held back by the number of scans.
  A dot-and-line chart is allowed here (three points, x = number of training scans) if it is as plain as the
  bar charts: axis from 0, values printed, no legend box.
- **s-errors** "Where the Dice is lost". 3 states, from `R2.errors.context`, `R2.runs.context.person`. State 1,
  the model draws too little: precision against recall per structure (0.75 against 0.65 on the mean of five),
  and what the wrong pixels are (47 to 68% of them are mask pixels the model called background); the predicted
  volumes come out low (proximal bone −13%, FDS −20%, FDP −5%). State 2, the FDS depends on the finger: FDS Dice
  by kind of finger (little 0.31, index 0.45, middle 0.63, ring 0.71, with the number of scans of each) and scan
  by scan (`perScanFds`); 9 of 16 scans are middle fingers. State 3, names are right, ends are not: a structure
  is rarely given another structure's name (`errors.context.says`: FDS called FDP 6%, distal called middle 10%);
  the loss is where a structure begins and ends along the finger: Dice in slices where mask and model both show
  it (`bothShow`: distal bone 0.73, DIP plate 0.83) against the Dice over all slices (0.58, 0.68). Keep each
  state to one chart and two or three sentences. No blame on the annotator: "the masks and the model disagree".
- **s-tried** "What did not help". One slide, no steps: a table (five rows, `R2.tried`): what I tried, how
  (on the saved masks, a new training, on the saved model), Dice, IoU, change against `context`. Rows: every
  outline grown by a fraction of a millimeter; a vote over neighboring slices; every kind of finger drawn
  equally often in training; outlines decided at a finer grid; the model pushed to draw more. (`R2.tried` holds
  the last three now; the first two arrive when `build/tried.json` is written by a job that is running: build
  the table from whatever `R2.tried` holds, keyed by `key`: grow, vote, fingers, fine, recall.) Under the table
  two sentences: none of them moves the mean by more than the noise (about 0.014); pushing the model to draw
  more gives the largest change, +0.012, by trading precision for recall. Calm table style: thin rules, numbers
  right aligned in tabular figures, the best row not highlighted beyond a red value.

### Group D: 3D networks and the way forward (`s-nets`, `s-why2d`, `s-app`, `s-path`, `s-next`, `s-summary`, `s-refs`)

- **s-nets** "3D networks on the same 16 scans". 3 states, replaces `s-unet`, `s-unet-res`, `s-unet-plan`
  (copy their drawings). State 1, what they are: a 3D network reads a block of the stack at once instead of one
  slice; two runs on the university's GPU cluster: nnU-Net ResEnc-L trained from scratch, and the same network
  started from nnFoundation CNN weights (DKFZ, September 2026; pretrained without labels on 2.1 million MRI, CT
  and PET volumes, no ultrasound). State 2, results: the four runs (`R2.runOrder`) on the person folds, mean of
  the five, Dice and IoU; DINOv3 runs red, 3D networks gray. State 3, per structure and what follows: where the
  pretrained 3D network is ahead (read it from `R2`), `R2.pairs['nnf-context']` (change, standard error, scans
  better), and the plan in two sentences. Facts that must be on the slide or in its source line: the 3D runs
  stop by a rule that looks at the held-out person, which favors them slightly, the DINOv3 runs have a fixed
  length; a 3D training needs a GPU with more than 20 GB and the app runs on a lab PC without one, so the app
  keeps the slice model. `resenc` and the balanced folds are still being scored: build every number from `R2`
  with a guard for a missing run, write the sentences for what `R2` holds when you finish, and list in your
  report every sentence that depends on a number still missing. The orchestrator finalizes the wording.
- **s-why2d** "Why slice by slice, not 3D": read it; if it shows numbers of the 8-finger nnU-Net runs or says
  something the new 3D results contradict (a pretrained 3D network is now slightly ahead of the slice model),
  bring it in line with the smallest change; otherwise leave it.
- **s-app** "Why I built an app": "With eight fingers" becomes 16 scans; add one plain sentence that the app
  still runs the model trained on 8 fingers and that the 16-scan model is trained and goes in next.
- **s-path** "From healthy fingers to repaired tendons": 6 volunteers; seven structures.
- **s-next** "Next steps", `.rows4`, four rows: **Check the masks with the lab** (I built a small review program
  for the orthopedists: the 263 slices where mask and model disagree most, in 103 groups, mask and model side by
  side; they pick one, correct it, approve; corrected masks go back into training); **The 16-scan model into the
  app** (context recipe trained on all 16 scans; the app has to learn the far slices and the two plates);
  **More scans where they help** (the learning curve: FDS and plates still rise; little and index fingers are
  the weak ones and there are only 2 and 3 of them); **Repaired tendons** (scar as a new label; the lab's goal).
- **s-summary** "Summary": "Done so far" / "Planned", four or five plain rows each with the key number: 16
  scans of 14 fingers from 6 people; a model at 0.68 Dice / 0.53 IoU on people it never saw (FDP 0.77); two
  volar plates added; more scans help FDS and plates, five cheap fixes did not; a pretrained 3D network slightly
  ahead on the cluster (state the numbers from `R2`); the app. Planned: the four rows of `s-next`. No slogan.
- **s-refs**: add what the deck now cites and drop what it no longer does: nnFoundation (DKFZ 2026: verify
  authors, title and arXiv id on the web; if you cannot verify it, say so in the report and cite only what you
  verified) and the nnU-Net ResEnc presets (Isensee et al. 2024 is already there).

## Report back (short)

Slide ids, titles, states; what each shows in one or two sentences; where every number comes from; files you
created with sizes; anything shared you needed; anything unverified or unsure; the paths of your final
screenshots (every state).
