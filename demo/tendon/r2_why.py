"""The slice-100 pictures of s-why2d and s-nets: the whole slice with its masks, and the round-2 3D block
(nnU-Net ResEnc-L plan, used by nnunet_resenc and nnfound_cnn) cut out of it, each with a plain twin for the
deck's mask switch.

    python demo/tendon/r2_why.py                                   crop the block out of the whole-slice pictures
    <python with numpy, OpenCV, PIL> -X utf8 demo/tendon/r2_why.py --remake
                                                                   first remake the whole-slice pictures, then crop

--remake draws slice 100 of the right ring finger (person C, 2026-10-24_113640) again with the lab's current masks
(round 2, label values 1 to 10) the way r2_intro.py draws them (the lower-confidence FDP and FDS as a faint fill
with a dashed outline), on the same crop as before (deckdata.crop_box: the whole width, the top 94%; 1100 x 767
pixels, 19.1 x 13.32 mm), so the block frames the slides draw still fit. It writes slice-100-whole.jpg, its plain
twin slice-100-whole-plain.jpg, and the widths of the bone and of all the masks in this slice (boneMm, allMm,
allDepthMm) to why.json. The block's place ("block", from round 1) is kept.

Block across one slice: patch [112, 160, 224] voxels at [0.1632, 0.04, 0.04] mm (slices, depth, width), from the
plans printed at the top of the BlueHive training logs of Dataset502_TendonRound2 (nnUNetPlannerResEncL):
6.4 mm deep, 8.96 mm wide. It is centered where the round-1 block was centered (why.json: the center of the
hand-made masks on slice 100 of the right ring finger), and clipped to the slice.
Writes public/decks/2026-12-tendon/why/block-100-resenc.jpg (and -plain.jpg) and adds "blockResenc" to why.json.
"""
import json
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WHY = ROOT / "public" / "decks" / "2026-12-tendon" / "why"
DEPTH_MM, WIDTH_MM = 160 * 0.04, 224 * 0.04
SCAN, SLICE = "2026-10-24_113640", 100

meta = json.loads((WHY / "why.json").read_text())


def remake():
    import numpy as np
    sys.path.insert(0, str(HERE))
    import deckdata as dd
    from r2_intro import overlay
    scan = dd.load_scan(SCAN, slices=[SLICE])
    box = dd.crop_box(SCAN)
    im, lb = dd.crop(scan.image(SLICE), box), dd.crop(scan.label(SLICE), box)
    size_mm = [round(im.shape[1] * scan.pixel_mm, 2), round(im.shape[0] * scan.pixel_mm, 2)]
    assert size_mm == meta["sliceMm"], (size_mm, meta["sliceMm"])      # the geometry the slides draw on
    dd.save_jpg(WHY / "slice-100-whole.jpg", overlay(im, lb), quality=90)
    dd.save_jpg(WHY / "slice-100-whole-plain.jpg", dd.gray(im), quality=90)

    def extent(values):
        ys, xs = np.nonzero(np.isin(lb, values))
        return (xs.max() - xs.min() + 1) * scan.pixel_mm, (ys.max() - ys.min() + 1) * scan.pixel_mm

    old = {k: meta.get(k) for k in ("boneMm", "allMm", "allDepthMm")}
    meta["boneMm"] = round(float(extent([1, 2, 3])[0]), 2)
    meta["allMm"], meta["allDepthMm"] = (round(float(v), 2) for v in extent([1, 2, 3, 4, 5, 6, 7, 8, 9]))
    print("values in the slice", sorted(set(np.unique(lb).tolist()) - {0}), "widths before", old,
          "now", {k: meta[k] for k in old})


if "--remake" in sys.argv:
    remake()

sw, sd = meta["sliceMm"]
bx, by, bw, bd = meta["block"]
cx, cy = bx + bw / 2, by + bd / 2
x0 = min(max(cx - WIDTH_MM / 2, 0), sw - WIDTH_MM)
y0 = min(max(cy - DEPTH_MM / 2, 0), sd - DEPTH_MM)

for name in ("", "-plain"):
    src = WHY / f"slice-100-whole{name}.jpg"
    if not src.exists():
        continue
    im = Image.open(src).convert("RGB")
    k = im.width / sw
    box = (round(x0 * k), round(y0 * k), round((x0 + WIDTH_MM) * k), round((y0 + DEPTH_MM) * k))
    im.crop(box).save(WHY / f"block-100-resenc{name}.jpg", quality=90)
meta["blockResenc"] = [round(x0, 3), round(y0, 3), round(WIDTH_MM, 3), round(DEPTH_MM, 3)]
(WHY / "why.json").write_text(json.dumps(meta, indent=1))
print(box, meta["blockResenc"])
