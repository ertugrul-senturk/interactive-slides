"""Slice pictures for the opening slides (s-title, s-scan): the right ring finger, raw and with the hand-made masks.

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 demo/tendon/intro_assets.py

Writes public/decks/2026-12-tendon/intro/slice-NNN-raw.jpg and slice-NNN-mask.jpg (one fixed crop for all three
slices) and prints the mm of each slice and the structures it shows."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import deckdata as dd  # noqa: E402
import numpy as np  # noqa: E402

OUT = HERE.parents[1] / "public" / "decks" / "2026-12-tendon" / "intro"
SCAN = "2026-10-24_113640"
SLICES = [100, 200, 329]          # proximal bone (both tendons), middle bone (FDS under FDP), distal bone (FDP ends)
BOX = (220, 0, 1080, 500)          # x0, y0, x1, y1 in the slice image: holds every mask of the three slices

OUT.mkdir(parents=True, exist_ok=True)
scan = dd.load_scan(SCAN, slices=SLICES)
for i in SLICES:
    im, lb = dd.crop(scan.image(i), BOX), dd.crop(scan.label(i), BOX)
    dd.save_jpg(OUT / f"slice-{i:03d}-raw.jpg", dd.gray(im), quality=90)
    dd.save_jpg(OUT / f"slice-{i:03d}-mask.jpg", dd.overlay(im, lb, fill=0.45, outline=2), quality=90)
    k = list(scan.index).index(i)
    names = [dd.STRUCT_KEYS[v - 1] for v in sorted(set(np.unique(lb)) - {0, 255})]
    print(i, f"{scan.mm[k]:.2f} mm", names)
print("pixel", scan.pixel_mm, "crop mm", (BOX[2] - BOX[0]) * scan.pixel_mm, (BOX[3] - BOX[1]) * scan.pixel_mm)
