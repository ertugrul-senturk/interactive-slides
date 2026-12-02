# Design pass 2: converting the remaining slides (the common part of every agent's task)

The presenter said of the finished deck: "the drawings, layout and everything looks unprofessional and sloppy".
A design system was then built and five slides were redone as examples. **You convert your slides to that
system so they look like the examples and like his own best slides.** Craft is the whole job: alignment,
spacing, one structure, clean drawings, a page that is full but calm.

Work in `C:/Users/ASUS/Desktop/slides-site`. The deck `public/decks/2026-12-tendon-segmentation.html` is
assembled from parts by `python demo/tendon/build/assemble.py` (run from the repo root). You edit only the
part files of your own slides in `demo/tendon/build/parts/` (`<id>.html`, `<id>.css`, `<id>.js`) and your own
assets. The data is in `C:/Users/ASUS/Repositories/TendonSegmentation` (read-only; never touch `app/dist*`).

## Read first, in this order

1. `demo/tendon/build/DESIGN.md`: what was wrong and the rules. Your specification.
2. `demo/tendon/build/STYLE.md`: the toolkit (layout classes, plate, key, facts, runs, band, `barChart`, drawing
   helpers `arrow`/`box`/`picture`/`label`/`sliceMark`, `drawFinger`, the 3D model) with skeletons. Then the
   code of the example slide for your layout: `parts/s-scan.*`, `s-model.*`, `s-3d.*` (L-wide), `s-acc.*`
   (L-chart), `s-title.*`, and `draw.js`, `scene.js` (header comments), the new part of `shared.css`.
3. Look at the pictures:
   - the five examples after the redesign: `C:/Users/ASUS/AppData/Local/Temp/claude/9d5e70dd98a1cd9e/81bfe381-36f9-4c64-af09-651f0b0133c0/scratchpad/design/final/` (`s-scan-0..2`, `s-model-0`, `s-acc-0..2`, `s-3d-0..2`, `s-title-0`);
   - his own best slides, the bar to reach: `…/scratchpad/ref/` (`16-s-main.png`, `03-s-store.png`, `06-s-train.png`, `08-s-method.png`, `39-s-three.png`, `46-s-gres.png`, `20-s-cost.png`);
   - your slides before this pass: `…/scratchpad/walk1/NN-<id>-<step>.png`.
4. `.claude/skills/paper-deck/SKILL.md` sections 2 to 4 and `references/feedback-log.md` (his taste), and
   `demo/tendon/build/BRIEF.md` sections 1 to 3 only where you need the contract or a fact (it still mentions
   a SAM 3 slide that was removed: SAM 3 must not appear anywhere).

## Rules of this pass

- **Content is approved.** Keep every fact, number, step, h2 title and the meaning of every sentence. You may
  shorten text, and you should move words into a key, a caption or a small table where that reads faster.
  Numbers still come from `RESULTS` (or the slide's own data constants), never typed anew.
- **One layout per slide**, the same in all its states, so the step marker and the text never move while he
  steps. The element whose id ends in `-text` comes first in the text column (the engine puts the step marker
  before it). Text that changes per step keeps a fixed height.
- **Fill the content box** (x 80 to 1200, y 112 to 596): the last element ends between y = 580 and 596. Size the
  figure to the page.
- **Use the shared classes and helpers; do not redefine them.** Slide-specific sizes go in your `#<id> …` rules.
  Do not edit `shared.css`, `draw.js`, `scene.js`, `struct.js`, `results.js`, `shared-top.js`, `assemble.py`,
  `order.txt` or other slides' parts. If a shared piece cannot do what you need, work around it in your own
  part and say so in your report.
- **Source line: one line**, at most about 140 characters, plain facts, no file, function or script names.
  What you cut from it goes into the speaker notes if it matters.
- Speaker notes stay (first person, plain); adjust them only where what a state shows has changed.
- Never set `style.visibility = 'visible'` (use `''`). US English. No bullets, no bold run-in labels, no icons.
- Mask pictures are made with `demo/tendon/deckdata.py` (`overlay`, `compare`, `crop_box`) so they match.
  Python: `C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8`. Bash heredocs eat
  backslashes on this machine: write files with the editor tools, scripts to files.

## Checking your work

- Build: `python demo/tendon/build/assemble.py`. Screenshot your slides:
  `node .claude/skills/paper-deck/scripts/shot.mjs 2026-12-tendon-segmentation.html "<your scratch>/shots" <ids>`
  and later states with `--eval "for(let i=0;i<K;i++)dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))"`.
- **Read every screenshot and put it next to the examples and the references.** Then measure instead of
  trusting your eye: with `--eval` (or a small puppeteer script) read `getBoundingClientRect()` of your main
  blocks and check the edges: left edges on 80 or the column edge, plates and pictures of a row equal in
  height, the bottom of the content between 580 and 596, nothing closer than 16 px to something else. Fix and
  repeat. Expect several rounds per slide.
- At the end run the whole deck: `node .claude/skills/paper-deck/scripts/walk.mjs 2026-12-tendon-segmentation.html "<your scratch>/walk"`:
  your slides must show no leak, no overflow, the right number of states, and no page error. Other agents are
  converting other slides at the same time and run the same assembler; an error or an odd look on a slide that
  is not yours is their work in progress: re-run later, do not touch it.
- Do not start a dev server (one runs on port 3210 and serves the built file), do not commit, push or upload.

## Report back (short)

Per slide: the layout used, what changed, and anything dropped or moved into the notes. The paths of final
screenshots of every state. Anything shared you needed and did not have. Anything not at the standard, said
plainly.
