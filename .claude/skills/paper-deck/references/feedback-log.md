# Feedback log: what Ertugrul rejected and what he accepted

These are concrete verdicts from reviewing the VPT deck (October 2026), grouped by theme. Each entry gives what was there, what he said, and what replaced it and was accepted. Use it to predict his reaction before he sees a slide.

## Chrome and "AI-looking" UI
- **Eyebrow line.** "Parameter-efficient fine-tuning, reading 1 of 2 · next: LoRA" over the title was "too AI generated". Removed from every slide.
- **Viewer bar.** The Next viewer's "← all slides | title | open file | [teal fullscreen pill]" read as AI. It became a quiet print-like bar: serif title, plain text links, thin rule, no pill.
- **Tags and mini-headers.** "Meaning 1 · still text", "1 · Cut and embed" and emoji in an SVG were removed. Plain typography only.
- **Section restyling.** A cool-tinted background, a dark top rule and an italic "My experiments" running foot for his part of the talk were "hell nah, it looks cheap". Replaced by a plain divider slide in the normal style.
- **Demo config.** A visible "browser" input plus a Load button on the live demo was "too AI". Removed; the fallback server is chosen with `?demo=<url>` instead.
- **Page numbers.** He wants them, but small, plain and automatic, bottom-right, with none on the title slide. Never "7 / 32" and never progress bars.

## Titles
- **Too long.** "Main result: VPT-deep beats full fine-tuning on 20 of the 24 tasks while storing 1.18 models instead of 24" became "VPT-deep beats full fine-tuning on 20 of 24 tasks".
- **Prefixes.** "Design choice 1: the prompt must be …" became "Where to put the prompt". "Before the method: a Vision Transformer turns an image into 197 vectors …" became "How a Vision Transformer reads an image".
- **Hooks.** "How much is actually trained and stored? Try the numbers" ("try the numbers meeh") became "How much VPT trains and stores per task".
- **Generic or slogan titles.** "What to remember" ("bad title") and then "A few learned inputs can replace fine-tuning, within limits" ("doesn't make sense") both failed. He chose "Summary" himself. For a summary or recap, plain beats clever.
- **Generated-sounding labels.** "Four things worth discussing" "says I am the AI". The questions slide was dropped altogether.

## Text
- **Too much text.** Long right-hand columns ("What full fine-tuning does." / "What it costs." …) were "good but too long and doesn't align with the page design". They were cut to two or three sentences placed where the layout needs them.
- **Bullets.** "When I say shorten I don't mean bullet points. I need full sentences like this but clearer."
- **Bold run-ins.** "How to read it.", "Why this matters." and "What the chart shows." read as templates. Write plain sentences instead.
- **Redundancy.** "Nothing is selected: every patch, read row by row, …" was "kind of redundant". He also asked what [CLS] does, so the sentence now says what it is for.
- **Wording of his own work.** "Your own task" was "looking so odd". Use "Medical images, my own experiments, shown later" and "I tested VPT on three medical datasets".

## Visuals
- **Cropped images.** Slices of the composite Fig. 10 strips with `object-position` were "cropped and not clear at all". The fix was single sharp examples taken from the PDF's embedded images, one per dataset and all the same size, labelled with the dataset name.
- **Too complicated for the audience.** These were all replaced by one simple bar chart or a one-idea picture:
  - seven columns of striped layer stacks for the cheaper methods;
  - the attention-matrix hover;
  - the 768-number vector strip;
  - the patch-index hover ("they are not machines, they can't identify this information");
  - the self-supervised dot plot with overlapping labels.
- **Paper figures.** He liked the figures themselves ("images are great from the paper"), but wanted them redrawn in code "similar but better UI", one graph per arrow-key step, each explained in plain words. Done for Fig. 3 to Fig. 7 from the PDF's vector point coordinates.
- **Misleading lines.** A slope chart joining the 1,000-image result to the full-data result implied linear behaviour between them. It is now two separate bar groups, a 0–100 axis, and "there are no points in between" in the source line.
- **Meaningless numbers.** A big red "38,400" ("no value or meaning for me") was replaced by a percentage of the model.
- **Summary row for storage.** It should show "space efficiency as a percentage per task" (99.4% less storage than a fine-tuned copy), not MB.
- **Summary row for his results.** It should give the exact average for VPT and full fine-tuning (87.6% vs 88.8%, with the linear probe at 83.3%), worded so both numbers are named.

## Structure
- **Too many slides on one topic.** Five slides on where "prompt" comes from became at most two: (1) text prompt to learned vectors in language; (2) the same idea on image patches, saying what the red vectors are (random at first, trained for the task, the same for every input, not taken from the image).
- **Wrong order.** The visual-prompt slide used patches before the ViT slide explained them. The two were swapped.
- **Redundant slides.** Two live demo slides ("second slide is redundant") were merged into one. The questions slide and the backup "all my numbers" table were removed.
- **Live demo.** He wanted the 1,000-image models next to the full-data models. A toggle switches all three methods. Switching swaps a 1.8 MB prompt file for VPT but needs another 172 MB model for full fine-tuning, which is a talking point.

- **Layout jumping between steps.** On the LoRA low-rank slide, the per-rank note was one line on some steps and two on others, so the B × A drawing under it moved up and down: "not good". Text that changes per step gets a fixed height for its longest version (`min-height` in em), so nothing below it moves.
- **Same picture twice.** Once the low-rank slide had its photo = B × A drawing, the next slide (ΔW = B A drawn to scale, with its own rank toggle) "explains the same thing". It was deleted; its unique points moved to the low-rank slide's notes and source line and to the method slide. Before adding a visual, check that no neighbouring slide already draws the same shape.
- **Matrix shapes.** The rank-r cat photos alone did not show "the matrix representation". A small to-scale drawing (photo = tall B × wide A) that follows the rank tabs was added under the text.

## NeRF deck, round 1 (November 2026)
- **Spelling.** US English only: color, gray, center, optimize, neighboring. "Colour is not ok." Convert a whole deck with one pass before any other work.
- **Statement titles.** "The network sees the direction only at the very end", "NeRF has the highest PSNR on all three test sets", "Five minutes of training beat hours of NeRF" were "bold statements like a business presentation". The deck is educational: "Inside the network", "Main results", "Instant-NGP against NeRF". A title names what the slide is about; the claim goes in a sentence on the slide.
- **Title-slide lede.** "Fit one small network to the photos of one scene, then render that scene from viewpoints no camera took. Then two papers that made it fast." was "too AI". Accepted replacement is first person and plain: "NeRF learns one scene from a set of photos and can then draw it from any new viewpoint. I also cover the two papers that made this fast, …, and end with my own capture."
- **Primitive illustration.** A 2D slice of a toy scene drawn as a pixel grid plus two memory squares was "too primitive and not understandable". What he asked for instead: "something more professional, unique but not too fancy, to impress the audience". The accepted replacement draws the same toy scene in perspective on three canvases (triangle mesh, voxel cubes, point cloud), turning slowly and draggable, with one shared detail slider that changes all three counts. Lesson: when a concept is 3D, draw it in 3D, in code, from one shared scene that the later slides reuse.
- **Empty-looking step 0.** The rendering slide's right panel was three empty gray lanes at step 0, filled on later steps: "broken". Every step must look complete on its own; reveal by replacing one finished chart with the next, never by filling in blanks.
- **Define before use.** "What is viewing direction and what is positional encoding? The audience probably doesn't know that either." A concept gets its own plain definition on the slide that first needs it, even when a later slide explains it in depth.
- **Training needed more room.** One slide with the paper's pipeline figure was not understood ("I am not even fully understanding the training here"). It became two stepped slides drawn on the toy scene: one training step (photo pixel, ray, render, compare, repeat), then why the 3D shape appears (a wrong density satisfies one camera but not the other).
- **Missing layout.** A slide's text column ending at 60% height with empty paper below reads as bad layout to him; size the drawing to the column.

## Static exports (PDF and PowerPoint)
- **Leftover controls.** The storage slider and model-size buttons survived into the PDF/PowerPoint frozen at one value: "these are not interactive, so use some static value or create separate slides based on the logic". The slide now becomes three pages following the talk, each with a plain "Shown for …" line. The demo shows two recorded runs (all images, then 1,000) with a plain line instead of tabs and thumbnails.

## Accepted and praised
- The interactive storage slider ("tasks" and "model size" changing copies against one shared model).
- The source-line style.
- The VPT method slide with the paper figure, a shallow/deep toggle and equations. It was very good, though the wording needed simplifying.
- The round-2 charts on slides 12–18 ("it's going great, you have learned my style kinda"). Copy those patterns for new charts.

## NeRF deck, round 2: his experiments part (November 2026)
- **Name all the work.** He trained NeRF, Instant-NGP and Gaussian splatting, but the divider ("My own capture") and the training slide talked about NeRF only. The divider became "My experiments", and the training slide shows all three (tabs, one held-out photo plus three snapshots per model, steps and time in the captions).
- **A curve of one photo's PSNR over steps** was "weird, it's just a picture". Show the pictures at a few points of training instead.
- **Say what a recording is.** "New views of my globe" didn't say it was NeRF's output or why it was a video. Title "New views rendered by NeRF", and the text says I rendered 120 images and joined them because NeRF is too slow to show live.
- **Start text with what I did.** "A 2 min 54 s video at 30 frames per second." is not an opening sentence; "I filmed the globe for almost three minutes …" is. Exact capture specs go in the source line.
- **Captions must be true for every method.** "What NeRF is trained on" was wrong once three models used the masked photos; COLMAP gets the full photo. Mask slide moved before the points slide.
- **A step's paragraph must describe what that step shows.** The points slide's step 1 zooms out to the cameras, so its text starts with the cameras, then says who uses the points.
- **Thought-process slides are not results.** "Capturing a whole room from inside" is a what-next question, now "Outside an object, or inside a room", after the summary.
- **Summary of a multi-method talk = one comparison table**: method, what it stores, what its paper showed, and the measured columns, with the best value per column in red and one sentence under it.
- **Viewer:** with the slide list open, up/down change slides (PowerPoint habit). **Live 3D viewers** need panning too (right-drag, Shift-drag, two fingers), not only turn and zoom.

## NeRF deck, round 3: Instant-NGP and Gaussian splatting (November 2026)
- **He did not understand the papers from the slides.** The old part opened each paper with its results figure (Fig. 2, Fig. 1) and used paper notation (Fig. 3 with L, b, N, F, ξ) before any idea was explained. What worked for him was an interactive explanation built on the NeRF toy scene, step by step. The rebuilt part explains first and shows the paper's figure afterwards as evidence ("Six encodings of the same scene", "Speed and quality on one test view").
- **Reuse the toy scene for follow-up papers.** Grid corners on the same glass and ball, the same pixel 22, and the image row compared with NeRF's row. The audience already knows the picture, so only the new idea needs explaining.
- **"Interactive is fine but some were too interactive; keep them simple enough to present."** Every explanatory slide is now driven only by arrow-key steps: no sliders, clicks or pickers needed during the talk.
- **Storage must be explained, not just shown.** Say why a method stores more (Instant-NGP: table slots are local, while NeRF's weights are shared everywhere; Gaussians: nothing shared, 59 numbers each). Then a second step zooms out to older methods (LLFF 15 GB, a dense grid of 34 GB, Plenoxels 2.1 GB), "so it is still way more optimal than traditional methods".
- **Title he chose for the live slide:** "My globe as Gaussian splatting, live demo".

## Tendon project report (November 2026)
- **A picture stuck over other slides.** The 3D slide un-hid its canvas with `style.visibility = 'visible'`. A slide is hidden with `visibility:hidden`, and a child set to visible overrides that, so the model showed on every other slide: "there is a major bug here". Un-hide with `''` (or toggle `display` or a class), never with `'visible'`. `scripts/walk.mjs <deck.html> <out dir>` now walks every state with the arrow key, saves each one, and reports anything of a hidden slide that is visible, anything outside the slide, page errors, and whether stepping back lands on each slide's last step. Run it before showing him a deck.
- **A side trial that did not work gets no slide.** He first asked for one brief slide on SAM 3 (tried for carrying masks between labeled slices). When he saw it he cut it: "don't mention SAM 3". What he wanted in its place was the comparison with the standard baseline: the 3D segmentation trials with nnU-Net against the DINOv3 model, and the plans that follow, "a few more slides about that". A comparison with a known reference earns room; a dead end does not.
- **A project report is honest about where it stands.** Accepted framing: 8 labeled fingers, what the model reaches, what did not move, and a goal that is not reached yet, said on the slide ("We are not there yet"). Small gains are called small and set next to the noise between two trainings.
- **One real picture reused across slides.** The lengthwise cut of one real finger (image, masks, strips, mm ruler) carried the anatomy, the ordering rule, what each run sees, the nnU-Net block and the volume slabs, all to scale. Same lesson as the NeRF toy scene, with real data.
- **Round a measured value once.** Scores stored at three decimals and shown at two rounded twice (0.43496 became 0.435, then 0.44) and two slides disagreed. Store more decimals than any slide shows and format with plain `toFixed`.
- **Building a new deck with several agents.** Each slide was written as its own three part files (`.html`, `.css`, `.js`) and a small script assembled the deck, so no two agents edited one file. A data agent first wrote the measured numbers and the shared picture; the slide agents followed. Fold the parts into the single HTML and delete the build folder when he is done reviewing.
- **"Unprofessional and sloppy" (the first full build).** Content was approved, the look was not. Next to his NeRF and VPT slides the differences were plain, and the redesign that followed is the standard for any new deck:
  - every code-drawn diagram on a white framed plate; ultrasound pictures and screenshots in one row at one height;
  - a fixed content box (x 80 to 1200, y 112 to 596) that every slide fills down to the source line; no slide ending at 60% of the height;
  - four layouts only (figure and text, wide figure then text, bars with a band of definitions, ruled rows), **one layout per slide across all its steps**, and the step marker always first in the text column, so nothing moves while he steps;
  - text columns of 50 to 65 characters with a key or small table beside them, never a paragraph across the full width;
  - one drawing style: one stroke, one arrow, boxes of one size on one axis, right-angled paths that never cross, labels in a gutter or their own row and never hanging off line ends;
  - one bar-chart component for every chart;
  - source lines of one plain line, no file or function names (those go into the notes).
  Build the shared pieces and a few example slides first, check them against his reference slides, then convert the rest by copying the examples. Agents that each invent their own layout are what made the first build look sloppy.
- **Say why before how.** He asked for a slide before the model that gives the reason for the main design choice (slice by slice instead of 3D, with nnU-Net as the example of the alternative), with reasons from this task's own data: 3,051 labeled slices against 8 volumes, a pretrained start, what each sees at once, where it runs, and what the choice gives up. A method slide needs its "why this and not the obvious alternative" slide first.
- **A demo slide gets a recording he can step through.** For the app he asked for a demo video, "each step properly, just the happy path": a real scripted recording of the app window in chapters, one chapter per arrow press, stopping on its last frame, with the chapter names beside it and a still per chapter for the PDF. Say on the slide that it is a recording and what is sped up.
