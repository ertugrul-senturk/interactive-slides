"""Slice pictures for s-title and s-scan from the lab's current masks (round 2, label values 1 to 10).

    <python with numpy, OpenCV, PIL> -X utf8 demo/tendon/r2_intro.py                 the deck's pictures
    <python ...> -X utf8 demo/tendon/r2_intro.py --sheet <dir> 40 100 165 200 305     a contact sheet to choose

Writes public/decks/2026-12-tendon/intro/slice-NNN-raw.jpg and slice-NNN-mask.jpg for the right ring finger
(person C), one fixed crop for all slices. The masks: the five structures and the two volar plates in the lab's
colors (translucent fill, crisp outline); the lower-confidence stretches of the FDP and FDS (values 6, 7) in the
tendon's color, lighter (a faint fill and a dashed outline). Value 10 (metacarpal) and 255 are not drawn.
Prints the mm of each slice and what it shows.
"""
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import deckdata as dd  # noqa: E402

OUT = HERE.parents[1] / "public" / "decks" / "2026-12-tendon" / "intro"
SCAN = "2026-10-24_113640"
SLICES = [52, 200, 306]           # proximal bone (both tendons), middle bone (FDS under FDP), DIP joint (plate)
BOX = (220, 0, 1080, 500)         # x0, y0, x1, y1 in the slice image: holds every mask of the slices shown

COLORS = dict(dd.COLORS, dip=(0xaa, 0xff, 0x7f), pip=(0xff, 0xaa, 0x7f))
VALUE = {"proximal": 1, "middle": 2, "distal": 3, "fdp": 4, "fds": 5, "dip": 8, "pip": 9}
UNSURE = {"fdp": 6, "fds": 7}


def lighter(rgb, t=0.55):
    return tuple(int(c + (255 - c) * t) for c in rgb)


def overlay(image, lab, fill=0.45, outline=2):
    out = dd.gray(image).astype(np.float32)
    hw = out.shape[:2]
    for k, v in VALUE.items():
        m = lab == v
        if m.any():
            shape = dd._shape(m, hw)
            out = dd._paint(out, fill * dd._down(shape, hw), COLORS[k])
            out = dd._paint(out, dd._down(dd._outline(shape, outline), hw), COLORS[k])
    for k, v in UNSURE.items():
        m = lab == v
        if m.any():
            shape = dd._shape(m, hw)
            c = lighter(COLORS[k])
            out = dd._paint(out, 0.18 * dd._down(shape, hw), c)
            out = dd._paint(out, dd._down(dd._outline(shape, 1.5, dash=4), hw), c)
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


def names(lab):
    inv = {v: k for k, v in VALUE.items()} | {v: "unsure " + k for k, v in UNSURE.items()}
    return [inv.get(int(v), str(v)) for v in sorted(set(np.unique(lab)) - {0, 255})]


def main():
    sheet = "--sheet" in sys.argv
    slices = [int(a) for a in sys.argv[3:]] if sheet else SLICES
    scan = dd.load_scan(SCAN, slices=slices)
    pics = []
    for i in slices:
        im, lb = dd.crop(scan.image(i), BOX), dd.crop(scan.label(i), BOX)
        k = list(scan.index).index(i)
        print(i, f"{scan.mm[k]:.2f} mm", names(lb))
        if sheet:
            pics.append(np.hstack([dd.gray(im), overlay(im, lb)]))
            continue
        OUT.mkdir(parents=True, exist_ok=True)
        dd.save_jpg(OUT / f"slice-{i:03d}-raw.jpg", dd.gray(im), quality=90)
        dd.save_jpg(OUT / f"slice-{i:03d}-mask.jpg", overlay(im, lb), quality=90)
    if sheet:
        dd.save_jpg(Path(sys.argv[2]) / "intro-sheet.jpg", np.vstack(pics), quality=85)
    print("pixel", scan.pixel_mm, "crop mm", (BOX[2] - BOX[0]) * scan.pixel_mm, (BOX[3] - BOX[1]) * scan.pixel_mm)


if __name__ == "__main__":
    main()
