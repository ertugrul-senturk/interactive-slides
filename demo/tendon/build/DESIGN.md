# Tendon deck, design pass 2: why it looked sloppy and the rules that fix it

The presenter looked at the finished deck and said: "the drawings, layout and everything looks unprofessional
and sloppy". The content, the numbers, the titles and the order of the slides are approved. **This pass changes
how the slides look, not what they say.** Keep every fact, every number and every step; you may shorten text.

Compare our slides with his best ones. Reference screenshots of his own decks (study them first, they are the
bar): `C:/Users/ASUS/AppData/Local/Temp/claude/9d5e70dd98a1cd9e/81bfe381-36f9-4c64-af09-651f0b0133c0/scratchpad/ref/`
(`03-s-store.png`, `06-s-train.png`, `05-s-render.png`, `16-s-main.png`, `39-s-three.png`, `46-s-gres.png` from
the NeRF deck; `08-s-method.png`, `13-s-main.png`, `20-s-cost.png` from the VPT deck; `03-s-system.png`,
`07-s-number.png`, `15-s-flow.png`, `25-s-relabel.png` from Smart Teeth). Our deck before this pass, every state:
`…/scratchpad/walk1/NN-<id>-<step>.png`, and as contact sheets `…/scratchpad/sheets/sheet1.jpg` … `sheet5.jpg`.

## What is wrong, deck-wide

1. **Drawings float on the paper.** His good slides put every drawing on a white framed plate. Ours (the model
   diagram, the training step, the loop, the cubes, the 3D model) sit loose on the background.
2. **Pages are not filled.** Many slides end at 55 to 65% of the height with empty paper below (training, the
   charts, volume steps 2 and 3, the path, the demo). His slides use the whole page down to the source line.
3. **No fixed structure.** The step marker and the text are somewhere else on every slide: right column, under
   the figure, beside a big run name. On his slides they are always in the same place.
4. **The lengthwise finger picture looks amateur**, and it is on six slides: a low gray band, ragged translucent
   masks on it, blobby strips under it with labels floating at line ends.
5. **Diagrams are crude:** boxes of different sizes, pictures of different sizes in one row, arrows of three
   kinds, lines crossing each other, tinted rounded boxes.
6. **Text under wide figures runs the full 1,100 px**, about 110 characters per line. Too long to read.
7. **Source lines are two lines of file names and function names.** His are one short factual line.
8. **The 3D model is blobby and floats** with no ground, in visible facets.
9. **Paper figures are pasted as they are**, with their panel letters and at mismatched sizes.

## The rules

### Page grid (1280 x 720)

- h2 at the top as now (padding 52 px, 35 px serif). **Content box: x 80 to 1200, y 112 to 596.** The content of
  every slide starts at y = 112 and **reaches y = 580 to 596**. If it does not, the figure is too small: size
  the figure to the page, do not leave paper.
- Source line: **one line**, at most about 140 characters, plain facts (who, which finger, which run). No file
  names, no function names, no script names, no "in the tendon project". Detail that mattered goes into the
  speaker notes. Bottom right stays free for the page number.
- Spacing comes from an 8 px unit: 8, 16, 24, 32, 48. Gaps between columns 40 px. No odd one-off gaps.
- Everything aligns to something: left edges at x = 80, column edges shared between the figure row and the text
  row, baselines of captions in one row equal, pictures in one row the same height.

### Four layouts, nothing else

- **L-split** (figure and text): a plate on the left, 680 px wide (x 80 to 760), text column on the right,
  400 px (x 800 to 1200). Both start at y = 112. The plate is as tall as the page allows (up to 484). In the
  right column, top to bottom: the step marker, the paragraph, and, pinned to the bottom of the column under a
  thin rule, an optional short fact block (a key, a 3-row table, one number). See VPT `08-s-method.png`.
- **L-wide** (a wide figure, then text): a full-width plate (1120 px) from y = 112, then a row under it with
  the same two columns turned around: **text on the left, 660 px wide at most** (step marker, then paragraph),
  and a **companion on the right, 400 px**: a key, a small table, the numbers of this step. Never a paragraph
  running the full width. Bottom of the row at 596.
- **L-chart** (bars): the chart on the left (720 to 760 px) on the paper with a header rule, as in NeRF
  `16-s-main.png`; the text column on the right, 400 px, starting level with the chart's header; and, when the
  chart is short, a ruled band across the bottom with two or three short columns of definitions (what Dice is,
  what a held-out finger is), as on that slide. The band is where definitions live.
- **L-rows**: the `.rows4` pattern (next steps, plan) and the two-column summary. Already right; only tune.

The step marker ("Step 2 of 3") is added by the engine before the element whose id ends in `-text`. Put that
element first in the text column, so the marker is **always the first thing in the text column**.

### Plates and pictures

- `.plate`: white (`--white`), 1 px `--rule`, radius 3. Every code-drawn diagram and every chart-like drawing
  along the finger sits on one, with 20 to 24 px of inner margin. Bar charts do not (they sit on the paper with
  a header rule, as his do).
- Ultrasound pictures and app screenshots: class `us` (black, 1 px rule, radius 3). In one row they have one
  height. A caption is one line, 15.5 px, `--ink-3`, 8 px under the picture, left aligned with it.
- Figures cut from the 2019 paper go on a white plate too, with the panel letter painted out and all panels of
  a row the same height.

### Drawing style (all SVG diagrams)

- One stroke weight for structure: 1.5 px. One arrow: a 1.5 px line in `--ink-3` with a small solid triangle
  head (8 x 6). Arrows are straight and horizontal or vertical; a path bends at right angles, never diagonally,
  and never crosses another line or a label.
- Boxes: white fill, 1.5 px stroke in the color of their meaning (red mine, blue given, ink neutral), radius 3,
  no tinted fills except `--tuned-wash` / `--frozen-wash` for the one box a slide is about. Boxes of one row are
  one size. Title inside a box: serif 600, 20 to 22 px, in the stroke color; second line sans 15.5 px `--ink-2`.
- Labels: sans 15.5 to 17 px, `--ink-2`; never smaller than 15 px; never rotated; never on top of a picture.
- Everything in a row is centered on one horizontal axis, with equal gaps.
- Numbers use tabular figures (`.num`). Ranges with an en dash and no spaces only inside tables (0.16–0.17 mm);
  in sentences write "0.16 to 0.17 mm". A real minus sign for negative numbers.

### The finger chart (replaces the old finger picture everywhere)

`drawFinger` becomes a tidy track chart on a plate:

- A **left gutter** (about 120 px) holds the row labels, right aligned, 15.5 px: the same gutter on every
  slide that shows the finger, so the pictures line up from slide to slide.
- Row 1, the lengthwise ultrasound picture, true aspect, thin frame. "knuckle" and "fingertip" in small text
  above its two ends. **No translucent ragged masks on it.** Where the masks must show on it (`s-scan`), draw
  them as smooth thin outlines (1.25 px, the structure colors lightened for the dark picture) with a faint fill.
- Under it, three **tracks** with hairline guides: Bones, FDP, FDS. Each structure is a clean bar of constant
  height (bones 14 px, tendons 8 px) from where it starts to where it ends, square ends with radius 2, in the
  structure color with its `-line` outline. The bone names sit inside or directly above their bars, centered.
  No organic "thickness follows area" blobs.
- The mm ruler at the bottom: a tick every 5 mm, a label every 10 mm, the unit said once in the gutter
  ("mm from the knuckle").
- Marks a slide adds (a slice marker, the far slices, a block, slabs, a path) go through the returned `x(mm)`
  and use one red (`--tuned`) for mine, gray for outside; a mark's label sits in its own row, not on the ruler.

### The 3D model

Smooth shading with no visible facets, a floor grid in mm under it with a soft shadow, on a white plate, turning
slowly, draggable, right as a still. Either improve the canvas renderer or play frames rendered beforehand by
the app's own 3D view on a light background; choose by which looks better. It is on the title slide and on `s-3d`.

### Charts

One bar-chart component for all charts, so every chart has the same label column, bar height, value size and
header rule. Red = my model or my runs, dark ink = the reference recipe, gray = outside baselines, as now.
Structure colors only as the swatch before a name.

### Words

Unchanged, with two tightenings: paragraphs of two or three sentences, lines of 50 to 65 characters; and a
caption or key instead of a sentence wherever a sentence only names what is in the picture.

## What "done" looks like for a slide

Put the new screenshot next to `ref/16-s-main.png` and `ref/03-s-store.png`. It must look like the same person
made all three: same margins, same density, a page that is full but calm, lines that meet, nothing floating.
