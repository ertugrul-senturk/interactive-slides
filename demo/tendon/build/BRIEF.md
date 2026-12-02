# Tendon report deck: the brief every agent reads first

Deck: `public/decks/2026-12-tendon-segmentation.html` in `C:/Users/ASUS/Desktop/slides-site`.
Presenter: Ertugrul Senturk, a grad student, in Prof. Jiebo Luo's class (computer science; they saw his earlier
talks on MAE, VPT, LoRA and NeRF, so they know what a Vision Transformer is; they know **no anatomy**).
Slot: about 18 minutes of slides, then he shows the app live, then questions. Three people present that day.
He asked for the best deck he has made so far: **extremely clear, good visuals, nothing overstated**.

This is a **project report**, not a paper reading. It is honest about where the project stands: 8 labeled
fingers, a model with a mean Dice of 0.62, a finished app, and a goal (scar volume after tendon repair) that is
not reached yet because the data for it does not exist.

## 0. Read these before you write anything

1. `.claude/skills/paper-deck/SKILL.md` (sections 2 to 4 are the style) and
   `.claude/skills/paper-deck/references/feedback-log.md` (his real verdicts). Each review he does ends in one
   of three verdicts: **too complicated, too wordy, too AI-looking**. This brief does not repeat those files.
2. Look at his existing slides before you design. Screenshot a few with
   `node .claude/skills/paper-deck/scripts/shot.mjs <deck> <your scratch dir> <ids>` from the repo root:
   - `2026-11-smart-teeth.html`: `s-title s-sync s-plaque-v2 s-next s-take s-refs s-desk` (his other project
     report: the closest relative of this deck)
   - `2026-11-nerf-neural-radiance-fields.html`: `s-store s-train s-main s-gres s-take` (stepped drawings on
     one shared scene, charts, a summary table)
   - `2026-10-vpt-visual-prompt-tuning.html`: `s-main s-cost` (the chart pattern he praised)
   Match that visual language exactly: same fonts, sizes, spacing, rules, restraint.

## 1. How this deck is built (different from the other decks: read carefully)

The deck is **assembled from parts**, so several agents can work at once without editing one file.

- `demo/tendon/build/order.txt` lists the slide ids in order. Do not change it.
- Each slide is up to three files in `demo/tendon/build/parts/`:
  - `<id>.html`: the whole `<section class="slide" id="<id>" data-title="…" [data-steps="N"]> … </section>`,
    ending with `<aside class="notes">…</aside>` inside it
  - `<id>.css`: its rules, **every selector starts with `#<id>`**
  - `<id>.js`: one `(function(){ … })();` block; it runs inside the deck's main closure, so it can use the
    shared helpers below
- **You only write the part files of your own slides** (and your own assets). Never edit `shared.css`,
  `shared-top.js`, `struct.js`, `results.js`, `scene.js`, `shared-end.js`, `head.html`, `assemble.py`, another
  agent's parts, or the assembled deck itself (it is overwritten on every build). If you need something shared
  changed, say so in your report.
- Build: `python demo/tendon/build/assemble.py` (from the repo root). It rewrites the deck from all parts. Other
  agents' parts may be half done when you build; a page error from another slide is not yours, re-run later.
- Look: `node .claude/skills/paper-deck/scripts/shot.mjs 2026-12-tendon-segmentation.html "<your scratch dir>" <your ids>`
  and for a later step add `--eval "for(let i=0;i<K;i++)dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))"`.
  **Read every PNG you make.** Iterate until every state is clean: no overflow, no collision with the source
  line or the page number, no text under 18 px in the body (15 px minimum in charts and source lines), no dead
  half-empty slide, nothing that jumps between steps.
- Do not start a dev server, do not commit, do not push, do not upload anything.

### Shared helpers you may use in `<id>.js`

From `shared-top.js`: `$`, `$$`, `css('--token')`, `el(tag, attrs, text)` (SVG element), `svgOf(w, h, label)`,
`tx(svg, x, y, text, style, anchor, lineHeight)`, `hooks`, `stepTabs`, `pressTab`.
From `struct.js`: `STRUCT` (the five structures: `k`, `name`, `plain`, `kind`, `fill`, `line`), `structOf(k)`,
`f2`, `f1`, `pct`. From `results.js`: `RESULTS` (section 4). From `scene.js`: `FINGER` and `drawFinger` (section 5).

### Stepped slides

`data-steps="N"` on the section means N extra arrow presses (N+1 states). Register
`hooks['<id>'] = step => draw(step)`. The engine calls it with 0 on entering the slide and with the last step
when arriving backwards. A small "Step 2 of 4" indicator is added automatically before the element whose id
ends in `-text` (or after the h2), so give the per-step paragraph holder an id like `sc-text`.
Rules he set: **every step looks complete on its own** (replace one finished picture with the next, never fill
in blanks); the per-step text gets a fixed `min-height` for its longest version so nothing below it moves; no
sliders or clicks are needed during the talk, only the arrow key.

### Contract details

- Canvas 1280 x 720. Slide padding is `52px 80px 60px`. The page number is added automatically bottom right:
  keep the corner (right 40 px, bottom 38 px) free. `<p class="src">` is the source line at the bottom (it ends
  at right 100 px).
- Every slide has `<aside class="notes">`: what he says, in first person, plain spoken English, 60 to 130 words,
  matching what the slide shows in each step.
- Assets go in `public/decks/2026-12-tendon/` (reference them as `2026-12-tendon/<file>` from the deck). Use a
  subfolder per slide group. JPEG quality 88 to 92 for ultrasound and screenshots, PNG for drawings; keep the
  whole asset folder small (aim under 12 MB in total; no single image over 600 KB).
- Static export: the PDF and PowerPoint are made by stepping every state in headless Chrome. Anything animated
  must look right as a still, and nothing may look clickable.

## 2. Look and words (the short version; the skill files are the long one)

- Academic print look: Source Serif 4 titles and big numbers, Source Sans 3 body, paper background, thin rules.
  No eyebrow lines, tags, pills, numbered mini-headers, icons, emoji, gradients, shadows, cards with rounded
  tinted backgrounds, progress dots.
- **US English** everywhere: color, gray, center, labeled, neighboring, optimize.
- **h2 titles are fixed by this brief** (section 6). They name what the slide is about; the claim goes in a
  sentence on the slide.
- Body text: **short full sentences, two or three per slide or per step, never bullet points**, no bold run-in
  labels. Body at least 18 px (the default `p` is 20.5 px). Say what a thing is for. No number without meaning.
- First person for his work: "I trained", "I built", "I tried". "We" only for the lab's shared goal.
- **Nothing overstated.** No "accurate", "robust", "state of the art", "powerful". Say the number and what it
  is. Where a result is weak, say it plainly (FDS is found half the time; the gain is inside the noise).
- Define every term on the slide that first uses it: phalanx, FDP, FDS, slice, mask, Dice, held-out finger.
- **Color carries meaning, fixed for the whole deck:**
  - red `--tuned`: what he trained or built (his model, his runs, the app)
  - blue `--frozen`: what was given as it is (the pretrained DINOv3 weights, the 2019 paper)
  - dark ink: the hand-made reference (what a person drew)
  - gray `--token` / `--ink-3`: other baselines, inputs, context
  - the five **structure colors** (`--s-prox`, `--s-mid`, `--s-dist`, `--s-fdp`, `--s-fds`; the lab's agreed
    colors) only ever identify a structure: masks on images, strips along the finger, the `.sw` swatch in front
    of a name. Never as text color, never for anything else. The yellow and pink are light: on the paper
    background give them the matching `-line` outline.
- Charts are drawn in code (SVG), large and plain: horizontal bars from 0, the value at the end of the bar,
  names next to the bars instead of a legend, axis text at least 15 px, no gridline clutter.
- Images are sharp and never cropped into slivers. Ultrasound pictures keep their aspect ratio; use class `us`
  (thin rule, black background).
- Plain names on slides after the first mention: **proximal bone, middle bone, distal bone, FDP, FDS**
  (`STRUCT[i].plain`). The anatomical names (proximal phalanx …) are said once, on `s-scan`.

## 3. Where the facts are (never invent a number)

Tendon project: `C:/Users/ASUS/Repositories/TendonSegmentation` (read only for you, except nothing: do not
edit it). Python with numpy, OpenCV, PIL, onnxruntime, VTK and PySide6: `…/TendonSegmentation/.venv-app/Scripts/python`
(the global `python` has numpy, PIL and PyMuPDF only). Use `python -X utf8`. In Bash heredocs backslashes get
eaten: write scripts to a file in your scratch dir and run the file.

| What | Where |
|---|---|
| Ladder results, the text | `docs/ladder-results.md` |
| Ladder tables (per structure, per finger, 3D, seeds, before the ordering rule) | `results/ladder/summary.md` |
| Raw scores per run and fold | `runs_ladder/<R0,R0s1,R1,…,N_2d,N_3d_fullres>/<fold>/heldout_metrics.json`, `metrics3d.json` |
| **Held-out predictions** (label maps, ordering rule applied, at 0.02 mm per pixel) | `runs_ladder/<R0..R3>/<fold>/pred_<scan>.npz` (`pred` [slices, H, W] uint8, `labeled` = indices of labeled slices) |
| The plan and why | `docs/training-next-steps.md` |
| Scans: images, hand-made masks, positions | `data/scans/<scan_id>/images/NNNN.png`, `labels/NNNN.png` (ids 1 to 5 as in `STRUCT`, 255 = ignore), `slices.csv`, `meta.json`; one row per scan in `data/registry.csv` |
| Model and training code | `scripts/train_seg.py` (R0), `scripts/train_ladder.py` (R1 to R3), `scripts/postprocess.py` (`order_phalanges`) |
| The ordering rule in the app | `app/tendon_app/core/model/bone_order.py` |
| SAM 3 trial | `scripts/sam_propagation_bench.py`, `results/sam3_propagation/summary.csv` |
| 3D and volumes | `docs/inputs-3d-volumes-0.6.md` (sections 4 and 5), `docs/reconstruction-v0.5.md`, `app/tendon_app/core/measure.py`, `app/tendon_app/core/reconstruction.py`, `app/tendon_app/core/volume/` |
| What the app is for | `PRODUCT.md`, `app/README.txt` |
| The 2019 paper | `C:/Users/ASUS/Desktop/nihms-1054367.pdf` (read with PyMuPDF), notes in `docs/references/README.md` |
| The app's shipped model | `app/models/tendon_seg.onnx` (trained on all 8 fingers: its output on those 8 is **not** a fair picture of accuracy) |

Scans: 12 so far. 8 are labeled and used: `2026-10-07_120546` (left middle, person 110), `2026-10-07_122950`
(left index, 110), `2026-10-07_123845` (left index, 109), `2026-10-24_113047` (right middle, 111),
`2026-10-24_113423` (right index, 111), `2026-10-24_113640` (right ring, 111), `2026-10-24_113806` (right
little, 111), `2026-10-24_115549` (left middle, 111). So 8 fingers from 3 people, 5 of them from one person,
scanned on two days. On slides people are "person A, B, C" (never the subject numbers) and scans are named by
finger ("right ring finger"), never by id; ids may appear in source lines. Two more scans are unlabeled and were
never used in training: `2026-10-24_115721` (left ring) and `2026-10-24_115844` (left little).

How a scan is made: the probe sits on the palm side of the finger and a motorized rail moves it from the
knuckle toward the fingertip at 5 mm/s. Every frame is a cross-section; the scans keep every second frame, so
slices are 0.16 to 0.17 mm apart, 286 to 478 labeled slices per finger. One pixel is 0.017 to 0.021 mm.

The model (R0, the recipe of the model inside the app): DINOv3 ViT-B/16 (86 M parameters, pretrained by Meta on
1.7 billion images without labels, `facebook/dinov3-vitb16-pretrain-lvd1689m`), fine-tuned with a 10 times
smaller learning rate than the new layers; a small convolutional decoder that fuses features from four depths of
the backbone with a quarter-resolution view of the input. Input: the slice plus the slices two before and two
after (0.33 mm away), as the three color channels. Output: one of six classes per pixel (background and the five
structures). Training: 12,000 steps, 4 crops of 640 x 512 per step from images resampled to 0.02 mm per pixel,
cross-entropy plus Dice loss, random scale, mirror, gain, contrast, blur and speckle noise, averaged weights.
Testing: 6 fingers train, 2 test, four such splits so every finger is tested once on a model that never saw it;
the mirrored image is predicted too and averaged; then the ordering rule.

Key results (all from `results/ladder/summary.md`; mean of two seeds, ordering rule applied, 8 held-out fingers):

| Run | Mean Dice | proximal | middle | distal | FDP | FDS | cut scans | 3D surface distance |
|---|---|---|---|---|---|---|---|---|
| R0, the app's recipe | 0.621 | 0.713 | 0.689 | 0.417 | 0.798 | 0.487 | 0.592 | 0.44 mm |
| R1, + sees far along the finger | 0.635 | 0.710 | 0.702 | 0.489 | 0.797 | 0.478 | 0.598 | 0.40 mm |
| R2, + predicts its place in each structure | 0.637 | 0.713 | 0.708 | 0.476 | 0.800 | 0.487 | 0.607 | 0.38 mm |
| R3, + told its mm and share of the scan | 0.645 | 0.713 | 0.707 | 0.508 | 0.800 | 0.495 | 0.613 | 0.37 mm |
| nnU-Net 2D (one seed) | 0.619 | 0.715 | 0.707 | 0.461 | 0.780 | 0.429 | | 0.39 mm |
| nnU-Net 3D full resolution (one seed) | 0.640 | 0.715 | 0.716 | 0.475 | 0.791 | 0.503 | | 0.35 mm |

Two trainings of the same recipe differ by up to 0.018 on the mean, so differences under 0.02 are noise.
Before the ordering rule R0 scores 0.616 (proximal 0.687, middle 0.671, distal 0.435); after it 0.621 (0.713,
0.689, 0.417). Per finger R0 runs from 0.50 to 0.76. FDP volume error is 6%, FDS 25% (R0).

`fill_deck.py` (section 4) puts these into `RESULTS`; **render numbers from `RESULTS`, do not type them**. Text in
the HTML may state a number in a sentence, but then check it against `RESULTS` and round the same way everywhere:
Dice to two decimals (0.62), mm to two decimals for surface distance (0.44 mm), mm³ to whole numbers above 100.

## 4. `RESULTS` (written by `demo/tendon/fill_deck.py`)

See the header comment of `demo/tendon/fill_deck.py` for the exact shape once it exists; the data agent writes
it into `demo/tendon/build/results.js`. Planned top-level keys: `fingers`, `runs`, `seedNoise`, `orderRule`,
`sam3`, `volumeCheck`, `paper`. If a number you need is missing, do not type it into your slide: tell the
orchestrator in your report (or compute it in your own script and keep the script in `demo/tendon/`).

## 5. The shared scene: one real finger, lengthwise

Several slides explain things **along the finger**. They all use the same picture so the audience learns it
once: the right ring finger (`2026-10-24_113640`), seen from the side, built from the real scan (a lengthwise cut
through the stack of slices) with the hand-made masks on it. `scene.js` provides it (see its header comment for
the exact API once it exists): `FINGER` (length in mm, positions, where each structure starts and ends) and
`drawFinger(svg, opts)`, which draws the lengthwise picture into a given box and returns a function that maps
mm along the finger to x. Slides add their own marks on top (a slice marker, context slices, slabs, a path).
Use it rather than drawing your own finger; if it cannot do what you need, say so in your report.

## 6. The slides

Titles (h2) are fixed. "Steps" counts the states. Text given here is the direction, not final copy: write it
in his voice, shorter if you can. Each agent owns the slides of one group.

### Group A: goal and data (`s-title`, `s-goal`, `s-scan`, `s-data`)

**s-title** (no h2; h1 "Measuring finger tendons from ultrasound"). Left: h1, a lede in first person, and the
byline at the bottom ("Ertugrul Senturk" bold, then "University of Rochester. Project report, December 2026.").
Lede direction: "I train a model to outline the flexor tendons and bones in a finger ultrasound scan, and I
built an app that turns those outlines into a 3D model and tendon volumes. This is where the project stands
with 8 labeled fingers." Right: one strong real picture: a real slice with its masks and under or beside it
the 3D model of the same finger (a still for now: group D may later provide a turning model; leave an element
with id `title-3d` sized for it and put a still image in it). Copy the layout bones of the Smart Teeth title.

**s-goal** "Why measure tendons from ultrasound". The reason the project exists, in one picture. After a flexor
tendon is cut and repaired, scar tissue grows around it and the finger can lose its motion. In 2019 the lab
showed in mice that the volume of that scar, measured from ultrasound, follows how well the toe bends, without
harming the animal. Every volume was outlined by hand, slice by slice. The goal of this project is the same
measurement in human fingers, made by a model. Picture: three crops from the paper's Fig. 1 in a row:
the ultrasound image (C), the hand-made segmentation with the scar in blue (D), the 3D scar with its volume (E').
Extract them from the embedded figure on PDF page 11 (1800 x 1405; crop panels, do not rescale down, look at
every crop). Captions under each, short. Say on the slide that we are not there yet: today's scans are healthy
fingers. Source line: Ackerman et al. 2019, Fig. 1. (Slide `s-paper` later shows the paper's results; do not
show its numbers here.)

**s-scan** "What one scan contains". 3 states. This slide teaches the anatomy and the data format, and
introduces the shared scene. Top: the lengthwise finger (`drawFinger`), labeled once with the anatomical names:
proximal, middle and distal phalanx (the three finger bones, from the palm to the tip), FDP (the tendon that
bends the fingertip; it runs to the last bone) and FDS (the tendon that bends the middle joint; it ends at the
middle bone), knuckle on one side, fingertip on the other, and the probe above it with an arrow for the sweep.
Bottom: the real cross-section slice at the marked position, raw on the left and with the hand-made masks on the
right, with the structures named next to it. State 1: a slice in the proximal bone (both tendons visible).
State 2: in the middle bone. State 3: in the distal bone (FDS has ended; only FDP). The marker on the finger
moves with the state. Text per state: one or two sentences (what a slice is; 0.17 mm apart; about 400 per
finger; ultrasound cannot see through bone, so a bone is only its bright surface line with a shadow under it).
Make the slice pictures yourself from `data/scans/2026-10-24_113640` (pick slices where all masks are clear;
same crop and size for all three).

**s-data** "Eight labeled fingers". The whole dataset in one picture: one row per finger, a strip along the
finger in mm showing where each structure was labeled (bones as one band in their three colors, FDP and FDS as
thinner lines under it: the look of the app's slice map), all eight on a shared mm axis, named by finger and
person ("Right ring, person C"), with the number of labeled slices at the end of the row. From `RESULTS.fingers`.
Text: 8 fingers from 3 people, 3,051 labeled slices, every mask drawn by hand in Amira by the orthopedics lab,
slice by slice. Five of the eight are from one person. One sentence that this is very little for a
segmentation model. Do not show subject numbers.

### Group B: method (`s-model`, `s-train`, `s-order`)

**s-model** "The model". One diagram, left to right, drawn in code: three neighboring slices (real thumbnails:
the slice, 0.33 mm before, 0.33 mm after) go in as the three color channels; **DINOv3 ViT-B/16 in blue** (given:
pretrained on 1.7 billion images without labels; 86 M parameters); a small decoder **in red** (mine); out comes
the mask (a real mask picture, structure colors). Under it two or three sentences: what DINOv3 is in one line
(they know ViT; say only that it was trained without labels and gives a feature per 16 x 16 patch), that I
fine-tune it gently and train the decoder from scratch, and why three slices (neighbors 0.33 mm away look
almost the same but steady the outline). Keep it to what he can say in 50 seconds. No tensor shapes.

**s-train** "Training and testing". 3 states; "the training process needs to be clear and self-explanatory".
State 1, one training step, as a row of real pictures: a slice, a random crop of it with the brightness and
noise changes, the model's mask, the hand-made mask, and the loss comparing the two; "12,000 such steps".
State 2, the test: the eight fingers as a 4 x 8 grid (four splits as rows, fingers as columns, named by finger):
six train (gray), two held out (dark ink); every finger is held out exactly once. Sentence: a finger is never
scored by a model that saw it. State 3, the score: what Dice is, with a real picture: the hand-made outline and
the model's mask on one slice, overlap shaded, and "Dice = 2 x overlap / (both areas)"; 1 is identical, 0 is no
overlap; show the Dice of that very example (compute it). The real pictures come from a held-out prediction
(`runs_ladder/R0/...`).

**s-order** "The ordering rule". 3 states, graphical; he asked for this one by name. The fact: along a finger
the three bones always come in one order and never come back, but the model names the bone in each slice on its
own. State 1, before: the lengthwise finger on top, and under it a strip with one thin column per slice colored
by the bone name the model gave that slice (real data, see below), with the wrong stretches visible (a few
slices of "distal" inside the proximal bone, flicker at a joint). State 2, the rule: the same strip as three
rows (one per bone) showing how strongly each slice votes for each name, and the best path through it that only
ever moves forward to the next bone (draw the path; say that both scan directions are tried). State 3, after:
the strip with three clean stretches, and the numbers: what it changes in Dice (proximal 0.69 to 0.71, middle
0.67 to 0.69, distal 0.44 to 0.42; mean 0.616 to 0.621) and what it guarantees (every bone appears once, in
order, so each bone gets a length). Be honest that the gain in Dice is small; the rule is there for a valid
anatomy. Data: the saved held-out predictions already have the rule applied, so the "before" names are not in
them. Get real before/after data by running the app's model (`app/models/tendon_seg.onnx`) on the processor on
an unlabeled scan that was never in training (`2026-10-24_115844` or `_115721`), through the app's own code
(`app/tendon_app/core/model/segmenter.py`, `bone_order.py`), and saving per slice: the bone evidence (three
values), the name before the rule (the name with the most evidence) and the name after it. Use only the slices
of the finger (the app crops the noise at the end of those scans). Pick the scan where the rule visibly changes
something; if it changes nothing on either, show the evidence rows and the path anyway and say so in the
report. **Run on the processor only (`--device cpu` / CPUExecutionProvider): the graphics card path crashes
this laptop.** A full scan takes about 10 minutes; run it once, in the background, and cache the result as JSON.
Then the lengthwise picture on this slide should be of that same scan (ask `drawFinger` for it or draw the
strip alone if the scene only has the ring finger).

### Group C: results (`s-acc`, `s-examples`, `s-ladder`, `s-ladder-res`, `s-sam`)

**s-acc** "Accuracy on fingers the model never saw". 2 states. State 1: Dice per structure for R0 as five
horizontal bars with the structure swatch and plain name, value at the end, and the mean (0.62) as a line or a
sixth row; red bars (my model). Two or three sentences: the FDP tendon and two of the bones are found well, the
distal bone and the FDS are found about half the time. State 2: the same result in physical units and per
finger: mean distance between the model's 3D surface and the hand-made one per structure (FDP 0.23 mm … distal
0.88 mm), and the eight fingers as dots or bars (0.50 to 0.76), named by finger and person, so it is visible
that the three fingers from the first scanning day score lowest. Do not crowd: if both do not fit cleanly, make
it 3 states.

**s-examples** "AI masks next to hand-made masks". 3 states, big sharp pictures, R0 held-out predictions against
the hand-made masks of the same slice, side by side (left "Hand-made", right "Model"), same crop. State 1: a
slice where it works (FDP and bone). State 2: a slice where the FDS is missed or wrong. State 3: a slice where
the distal bone is missed or misnamed. One sentence each saying what to look at. Choose the slices by computing
per-slice Dice per structure and then **looking** at the candidates; they must be typical, not the single worst
or best. Source line names the fingers and slices.

**s-ladder** "Four runs, each adding one thing". 4 states on the shared finger, **drawn to scale**, for one
slice at about 30 mm. R0: the slice and its two neighbors 0.33 mm away (three lines that almost coincide: that
is the point). R1: plus ten slices at 1.5, 4, 8, 16 and 32 mm before and after (they span most of the finger),
mixed by a small extra module after the backbone. R2: the model also predicts, for every structure, how far
along it this slice is (show a real-looking readout on the structures' strips, e.g. "62% along the FDS"; compute
it from the labels of this finger for the chosen slice). R3: the model is also told where the slice is in the
scan (mm from the start, mm to the end, share of the scan: show the three values for the chosen slice), and
training cuts random lengths off both ends so it cannot rely on where a scan starts. One or two sentences per
state on **why** this could help (a single slice cannot know which bone it is in or whether the FDS has ended).
Each state shows the run's name large (R0 … R3) and what it adds.

**s-ladder-res** "Results of the four runs". 3 states. State 1: mean Dice of R0 to R3 as four bars (R0 dark
ink as the reference recipe, R1 to R3 red), with the seed noise shown plainly (a bracket or band of 0.02 and the
words "two trainings of the same recipe differ by up to 0.02"); sentence: the full ladder adds 0.024, a small
gain, and only the first step stands on its own. State 2: where the gain is: R0 against R3 per structure (five
pairs of bars): distal bone 0.42 to 0.51, tendons unchanged (FDP 0.80, FDS 0.49). State 3: add nnU-Net 2D
(0.619) and 3D (0.640) in gray as the outside reference, trained from scratch: a standard 3D network ties my
best run; sentence: different methods land on the same score, which is what a data limit looks like. Axis from
0. Do not zoom the axis to make differences look large; if the bars look alike, that is the result (a small
inset or the printed values carry the detail).

**s-sam** "SAM 3 between labeled slices". One brief slide, no steps. What I tried: give SAM 3 (Meta's video
segmentation model) the hand-made masks on every 10th, 20th or 40th slice and let it track them through the
slices between, to save labeling work. Chart: mean Dice on the slices in between for the three gaps (0.83, 0.75,
0.62 from `RESULTS.sam3`), three bars, gray (not my model), with what a person still has to label under each
(about 40, 20 and 10 slices per finger). Two or three sentences: it holds only when a person labels every 10th
slice; at wider gaps it falls to what my model reaches with no labels on that finger at all; it takes 3 to 5
minutes per finger on a GPU and needs a person per scan, so I did not build on it. He said it "didn't work out
well": present it as tried and set aside, briefly.

### Group D: the app, 3D and volume (`s-app`, `s-3d`, `s-volume`, `s-demo`)

**s-app** "Why I built an app". With 8 fingers the model is limited by data, and labeling one finger by hand
takes a person hours in Amira (do not state a number of hours: nobody measured it; say "slice by slice"). So
the app turns the model into a labeling tool: it drafts every slice, a clinician corrects the draft, and the
corrected scan becomes training data. Picture: the loop as a small diagram drawn in code (scan → model's draft
→ clinician corrects → training data → better model → back), with the app's part in red, next to one clean
screenshot of the app's main window with a scan and masks. One fact line: runs on a lab PC without installing
or sending anything; reads the scanner's own files; writes back to Amira. See "App screenshots" below.

**s-3d** "From slices to a 3D model". 3 states; he asked how the 3D rendering works. No AI in this step.
State 1: the masks of the slices standing at their recorded positions along the finger (draw real mask
outlines of the ring finger in a perspective view, every Nth slice, in structure colors: real data).
State 2: how the surface is made between two slices: for each small volume element the share that a structure
fills is computed and changes linearly from one slice to the next; the surface is drawn where the share is one
half, which gives a smooth surface instead of stair-steps (a small 2D drawing of two neighboring outlines, the
in-between shares and the half line; next to it "stair-steps" crossed against "smooth"). State 3: the finished
model: a real 3D model of the finger, turning slowly, draggable, drawn on a canvas in code from the real
surfaces (like `s-store` in the NeRF deck: canvas 2D, no library). Get the surfaces from the app's own
reconstruction code (`scripts/reconstruct_3d.py` or `core/reconstruction.py`; it writes `.stl`/`.vtp` per
structure), reduce them to a few thousand triangles per structure, and embed them compactly (a binary or JSON
asset file is fine: it is fetched relative to the deck, so check it under `file://` too, or inline it as base64
if fetch fails there). It must look right as a still in the PDF. Facts: positions come from the scanner's
record of the probe, not from an assumed even spacing; a light smoothing moves no point more than 0.12 mm and
is for display only. If the turning model works, also offer it to the title slide (element `title-3d`): say so
in your report with the function to call.

**s-volume** "Volume in mm³". 3 states; he asked how the mm³ is calculated. State 1, the idea as a picture: one
slice's FDP mask = a number of pixels; times the area of one pixel = an area in mm²; times the thickness of the
slab of tissue the slice stands for (half the way to each neighbor) = a small volume; summed over all slices =
the tendon's volume. Draw it on the real finger (slabs along the lengthwise picture, one of them pulled out
with its real numbers: pixels, pixel size 0.0174 mm, slab 0.167 mm, mm³). State 2, where the two sizes come
from: the pixel size is measured from the depth ruler printed in every frame (a tick every 0.5 cm; show a real
crop of the ruler), the slice positions come from the scanner's record of where the probe was for every frame;
the values typed into Amira were off by up to 3%. State 3, the checks: three independent ways of computing the
volumes of one finger agree within 1% (table from `RESULTS.volumeCheck`: slices and positions, voxel count on
the 3D grid, inside the closed surface); and one sentence that bones get a length and no volume, because
ultrasound shows only the bone's surface. Keep the formula as words and a picture, not symbols.

**s-demo** "Tendon Segmenter, live demo". The hand-off to the live app: one large clean screenshot of the app
and one line with what he will show: open a scan, let the model draft it, correct a mask, look at the 3D
model, read the volumes. Nothing else.

App screenshots (for `s-app`, `s-demo`, and the 3D view if useful): they must be of the **current** app (dark
redesign, v0.7), clean, with no numbered help callouts. `app/assets/help/*.png` are current but carry yellow
numbered callouts: do not use those as they are. Make clean ones from the real window:
`app/tools/make_help.py` shows how the help pictures are taken (offscreen Qt, a real scan); reuse its approach
in your own script (in your scratch dir) to grab the main window and the 3D page without the callouts, at 2x.
Rules from the tendon project: **processor only** (`--device cpu`), never the graphics card; do not rebuild or
touch `app/dist*`; check `tasklist` for a running `TendonSegmenter.exe`/`python` app window first and do not
disturb it; the 3D page needs a hidden native window, not Qt's offscreen platform (see `app/tests/check_3d_view.py
--native`). Use scan `2026-10-24_115844` (the checks are written for it) or the ring finger `113640`. If a clean
grab is not possible in reasonable time, crop the callouts away from the help pictures is **not** acceptable;
report it instead and use `results/v06_pictures/` as a marked stand-in.

### Group E: where this goes (`s-paper`, `s-path`, `s-next`, `s-summary`, `s-refs`)

**s-paper** "Scar tissue volume in the 2019 paper". The results of Ackerman et al. 2019 (J Orthop Res), in blue
(given). Left: scar tissue volume on days 7, 14, 20 and 28 after surgery, redrawn in code as four bars with the
values (0.96, 1.29, 1.55, 0.91 mm³; the paper gives the standard errors: read them from the text and draw them).
Right: the paper's own scatter of scar volume against the bending angle of the toe (crop panel B of Fig. 3 from
the embedded image on PDF page 13; R² = 0.70). Two or three sentences: mice, a flexor tendon cut and repaired;
the scar grows until day 20 and then shrinks; more scar meant less bending; the ultrasound volume was within
10.8% of the volume from tissue sections; two readers differed by 15.6%; and each volume was segmented by hand,
which the authors name as the limit. Verify every number in the PDF text.

**s-path** "From healthy fingers to repaired tendons". What separates today's project from that measurement.
A plain three-part picture or table, left to right: **Today**: healthy volunteers, five structures, tendon
volume and bone length. **Still needed**: scans of repaired tendons; scar drawn as a sixth label by the lab;
the same finger scanned on several visits; a measure of motion to compare with. **Goal**: scar volume per visit,
measured by the model, to follow healing. Under it one or two sentences on what already carries over: the app
measures any labeled structure, so a scar label needs new training data and a retrained model, not a new tool;
and what differs from the paper: human fingers are scanned as cross-sections 0.17 mm apart over about 60 mm,
the mice lengthwise, 0.04 mm apart over 4 mm. Do not draw an invented scar on a real scan.

**s-next** "Next steps". The model side, as three or four rows in the `.rows4` pattern of the Smart Teeth
`s-next` (a serif name on the left, one or two sentences on the right; not bullets): more labeled scans (the
lab is labeling more; the app is how they get corrected faster); the same four runs again on the new data with
two seeds, and nnU-Net as the outside reference; the bones (they look alike in one slice, so train one "bone"
class and name them by their order: compute "any bone" against the three bones one by one from
`heldout_metrics.json`, key `any bone`, and state it if it supports the idea); the FDS (the weakest tendon;
nothing tried so far moved it). Each row says what and why in plain words.

**s-summary** "Summary". What is done and what is planned, as he asked: two columns or one table, "Done so
far" and "Planned", four or five rows each side at most, each one plain sentence with its key number: 8
labeled fingers, 3,051 slices; a model that scores 0.62 mean Dice on unseen fingers (FDP 0.80); four added
ideas and nnU-Net all within 0.03 of it; SAM 3 tried and set aside; an app that drafts, lets a clinician
correct, builds the 3D model and measures tendon volume. Planned: more labeled fingers through the app; the
runs again on the new data; scar as a new label on repaired tendons; scar volume over visits. No slogan.

**s-refs** "References". Exactly what the deck cites, grouped (the paper; models and methods; tools), in the
format of the Smart Teeth `s-refs`. Verify each reference on the web (authors, year, venue, arXiv id): Ackerman
et al. 2019 (J Orthop Res 37(11):2476-2485, doi 10.1002/jor.24397); DINOv3 (Siméoni et al. 2025); nnU-Net
(Isensee et al. 2021, Nature Methods); SAM 3 (Meta, 2025); Amira (Thermo Fisher); the cadaver tendon
cross-section reference if `s-volume` uses it (PubMed 8423323: check what it actually reports before citing).
Ask the other groups' part files which references they cite (read their `.html` at the end) and list only those.

## 7. Report back (keep it short)

- Your slide ids, titles and number of states.
- What each slide shows, one or two sentences.
- Where every number comes from; anything you could not verify.
- Files you created (scripts, assets) with sizes.
- Anything shared that you needed and did not have; anything you are unsure about.
- The paths of your final screenshots (every state).
