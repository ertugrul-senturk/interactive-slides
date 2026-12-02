# Round 3 of the tendon deck: the user's slide-by-slide feedback (2026-12-02)

Deck: `public/decks/2026-12-tendon-segmentation.html`, built by `python demo/tendon/build/assemble.py` from
`demo/tendon/build/parts/<id>.{html,css,js}` in the order of `build/order.txt`. Backup of every part before this
round: `build/parts.bak-2026-12-02/`. Slide numbers below are positions in order.txt (1 = s-title).

## Read first
- `.claude/skills/paper-deck/SKILL.md` (section 3 "Words: like he wrote it") and
  `.claude/skills/paper-deck/references/feedback-log.md` (his real verdicts).
- `demo/tendon/build/DESIGN.md` and `STYLE.md` (layouts, classes, helpers). Look at a neighbouring part to copy patterns.
- Numbers: `demo/tendon/build/round2.js` (`const R2`, filled by `demo/tendon/fill_round2.py` from
  `C:\Users\ASUS\Repositories\TendonSegmentation\results\round2\summary.md`). Do not rerun `fill_deck.py`.

## Rules for every agent
- Edit ONLY the part files of your own slides (`parts/<id>.html/.css/.js`) and new asset files you make for
  them. Do not edit shared files (shared.css, draw.js, shared-top.js, scene.js, struct.js, round2.js,
  order.txt, head.html). If you truly need a shared change, say so in your report instead. Other agents work
  on other slides at the same time.
- After editing, run `python demo/tendon/build/assemble.py` (safe to run any time) and screenshot your slides
  with `node .claude/skills/paper-deck/scripts/shot.mjs 2026-12-tendon-segmentation.html <your scratch dir> s-<id>`
  (add `--eval "dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))"` to see later steps). LOOK at
  the PNGs. Do NOT use the in-app browser pane (shared by several agents). Nothing may overflow or overlap.
- The `<aside class="notes">` speaker notes must match the new slide and follow the same writing rules.
- Masks drawn over ultrasound keep the hide-mask button (`maskImg`/`maskSvg`/`maskLayer`) and a `-plain.jpg` twin.
- Every number you write must come from round2.js / results/round2/summary.md / the repo. Never invent one.
- Do not commit anything.

## How the user wants the words (their verdict on round 2: "too many AI buzzwords everywhere")
- Plain and clear for an audience who never saw the data. Short sentences. Two or three per slide or step.
- Titles short and plain, not descriptive mini-sentences.
- Avoid AI tells: "not X but Y" / "X, not Y" contrasts, colon-led reveals ("The price: ..."), "honest",
  "steady", "story", "the key", "crucially", em-dash asides, triplets for rhythm, cute metaphors, rhetorical
  questions, "My reading is that", "So I do not call it a gain". Bottom footnotes ("src" lines) are a dry source
  line only, never a second explanation.
- Voice: "we" for the project's work (the lab and him); "I" only for a personal choice. Do not open with "I train".
- People are "person A to F" (A=110, B=109, C=111, D=113, E=114, F=115). Scans named by finger.

## Facts checked for this round
- Ackerman et al. 2019 (J Orthop Res, PDF in TendonSegmentation/docs/references): MICE ONLY (flexor digitorum
  longus, hind paw, cut and repaired, days 7-28). No human data. The paper says scaling to clinical ultrasound
  "has yet to be determined". Scar Tissue Volume (STV) was outlined by hand in Amira and followed gliding
  function (R2 0.70-0.82). The paper says up to 40% of flexor tendon injuries heal with functional limits.
  It does NOT talk about a second surgery; that is clinical background from the user (scar that stops the
  finger bending can need another operation), so do not credit it to the paper.
- Round-2 Dice, leave one person out, mean of five (bones x3, FDP, FDS): DINOv3 base 0.668, DINOv3 context
  0.680 (the app's model), nnU-Net ResEnc 3D 0.684, nnFoundation CNN 3D 0.694. IoU: 0.518 / 0.531 / 0.539 /
  0.550. 3D is marginally better.
- User's own reasons for staying 2D: 3D training takes far longer and running it takes about 5 times longer on
  a GPU; with this little data the gain is small, so 2D now, maybe 3D later.
- Learning curve: `dino_base_n4` and `dino_base_n8` were trained (4 and 8 training scans, same test scans),
  third point is dino_base on all training scans (11 to 14, NOT 16). Mean of five: 0.642 / 0.628 / 0.668.
