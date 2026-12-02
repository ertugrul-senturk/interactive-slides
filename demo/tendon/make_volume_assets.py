"""Pictures and numbers for s-volume (Volume in mm³), all from the real data of the right ring finger.

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 demo/tendon/make_volume_assets.py

Writes to public/decks/2026-12-tendon/app/:
  vol-slice.jpg    the pulled-out slice with its hand-made FDP mask (deckdata.overlay, FDP only)
  vol-slice-plain.jpg  the same crop without the mask (the deck's mask switch); with --plain only this file
                   is written, at the slice and crop that volume-data.js records (the lab has revised the masks
                   since, so they are not recomputed), and nothing else changes
  ruler.jpg        a crop of the scanner's depth ruler from one video frame of the same scan
  volume-data.js   window.TENDON_VOLUME = {...}: the pulled-out slab's numbers (the app's own arithmetic,
                   app/tendon_app/core/measure.py), the FDP total, the bone lengths, the ruler ticks, the
                   distance between neighboring slices, and how far the pixel sizes typed into Amira were off.
"""
import csv
import json
import sys
import zipfile
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import deckdata as dd  # noqa: E402

PROJECT = dd.TENDON_REPO
sys.path.insert(0, str(PROJECT / "app"))
sys.path.insert(0, str(PROJECT / "scripts"))
from tendon_app.core.measure import measure_structures, slab_thickness  # noqa: E402
from scan_geometry import Video, ruler_pixel_mm  # noqa: E402

OUT = HERE.parents[1] / "public" / "decks" / "2026-12-tendon" / "app"
SCAN = "2026-10-24_113640"
FDP = 4
PICK_MM = 16.0          # the pulled-out slab: the slice nearest this mm from the knuckle end

if "--plain" in sys.argv:
    shown = json.loads((OUT / "volume-data.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))
    one = dd.load_scan(SCAN, slices=[shown["slice"]])
    dd.save_jpg(OUT / "vol-slice-plain.jpg", dd.gray(dd.crop(one.image(shown["slice"]), shown["crop"])), quality=90)
    print("vol-slice-plain.jpg, slice", shown["slice"], "box", shown["crop"])
    sys.exit()
scan = dd.load_scan(SCAN)
lab = scan.labels
px = scan.pixel_mm
pos = scan.positions
valid = np.isfinite(pos)
area = np.stack([(lab == k).sum((1, 2)) for k in range(6)], 1).astype(float)   # [slice, structure] pixels
thick = slab_thickness(pos, valid, scan.slice_mm)
names = {1: "proximal", 2: "middle", 3: "distal", 4: "fdp", 5: "fds"}
measures = {m.name: m for m in measure_structures(area, pos, valid, np.ones(len(area), bool), px, scan.slice_mm, names)}
fdp_total = measures["fdp"].volume_mm3
fdp_slices = int((area[:, FDP] > 0).sum())
print("FDP", fdp_total, "mm3 over", fdp_slices, "slices; FDS", measures["fds"].volume_mm3)

# the pulled-out slab
i = int(np.argmin(np.abs(scan._mm_all - PICK_MM)))
n_px = int(area[i, FDP])
a_mm2 = n_px * px * px
t = float(thick[i])
v = a_mm2 * t
gap_before_, gap_after_ = float(abs(pos[i] - pos[i - 1])), float(abs(pos[i + 1] - pos[i]))
# the numbers as shown on the slide must multiply out at the shown precision
a_show, t_show, v_show = round(a_mm2, 2), round(t, 4), round(v, 2)
assert abs(round(n_px * round(px, 5) ** 2, 2) - a_show) < 0.006, (n_px, px, a_show)
assert abs(round(a_show * t_show, 2) - v_show) < 0.001, (a_show, t_show, v_show)
assert abs((round(gap_before_, 4) + round(gap_after_, 4)) / 2 - t_show) < 0.00006
gap_before, gap_after = float(abs(pos[i] - pos[i - 1])), float(abs(pos[i + 1] - pos[i]))
print(f"slice {i} at {scan._mm_all[i]:.2f} mm: {n_px} px, {a_mm2:.4f} mm2, slab {t:.4f} mm "
      f"(neighbors {gap_before:.4f}, {gap_after:.4f}), {v:.4f} mm3")

ys, xs = np.nonzero(lab[i] == FDP)
cx, cy, W, H = int(xs.mean()), int(ys.mean()), 600, 400
bx0 = max(0, min(lab.shape[2] - W, cx - W // 2)); by0 = max(0, min(lab.shape[1] - H, cy - H // 2 - 30))
box = (bx0, by0, bx0 + W, by0 + H)
pic = dd.overlay(dd.crop(scan.image(i), box), dd.crop(scan.label(i), box), only=["fdp"], fill=0.5, outline=2, scale=1)
dd.save_jpg(OUT / "vol-slice.jpg", pic, quality=90)
print("vol-slice.jpg", pic.shape)

# the depth ruler, from the scanner's video of the same scan
z = zipfile.ZipFile(PROJECT / "2026 works" / f"{SCAN}_UltrasoundScanData_complete.zip")
video = Video(z, next(n for n in z.namelist() if n.endswith(".mp4")))
frames = np.stack([f for f in (video.frame(k) for k in range(0, video.n, 40)) if f is not None])
video.close()
ruler_mm = ruler_pixel_mm(frames)
mn = frames.min(0)
# tick rows: bright short dashes in the strip right of the ultrasound field (static, so they survive the minimum)
x0, x1, y0, y1 = 1300, 1500, 96, 720
strip = mn[:, 1470:1490] > 150
rows = np.flatnonzero(strip.sum(1) >= 8)
ticks = []
for r in rows:
    if not ticks or r - ticks[-1][-1] > 3:
        ticks.append([r])
    else:
        ticks[-1].append(r)
ticks = [float(np.mean(t)) for t in ticks if y0 < np.mean(t) < y1]
print("ticks at rows", ticks, "ruler mm/px", ruler_mm)
frame = frames[10][y0:y1, x0:x1]
dd.save_jpg(OUT / "ruler.jpg", np.stack([frame] * 3, -1), quality=92)

# distance between neighboring slices over the labeled stretch, from the scanner's probe positions
lab_idx = scan.labeled
steps = np.abs(np.diff(pos[lab_idx]))
along = scan._mm_all[lab_idx][1:]

# pixel size typed into Amira against the ruler, every scan that has both
off = []
for meta_file in sorted((PROJECT / "data" / "scans").glob("*/meta.json")):
    m = json.loads(meta_file.read_text())
    if m.get("pixel_mm_amira"):
        off.append((m["scan_id"], (float(m["pixel_mm_amira"]) - m["pixel_mm"]) / m["pixel_mm"]))
worst = max(off, key=lambda q: abs(q[1]))
print("Amira pixel size off by", [(s, f"{100 * d:+.1f}%") for s, d in off])

data = dict(
    scan=SCAN, slice=i, sliceMm=round(float(scan._mm_all[i]), 2), pixels=n_px, pixelMm=round(px, 5),
    areaMm2=a_show, slabMm=t_show, gapBefore=round(gap_before, 4), gapAfter=round(gap_after, 4), slabMm3=v_show,
    fdpMm3=round(fdp_total, 2), fdpSlices=fdp_slices, fdsMm3=round(measures["fds"].volume_mm3, 2),
    boneLengthMm={k: round(measures[k].length_mm, 1) for k in ("proximal", "middle", "distal")},
    ruler=dict(file="ruler.jpg", x0=x0, y0=y0, w=x1 - x0, h=y1 - y0, ticks=[round(t - y0, 1) for t in ticks],
               tickCm=0.5, pixelMm=round(ruler_mm, 5), labels=["0", "", "1"]),
    steps=dict(along=[round(float(a), 2) for a in along], mm=[round(float(s), 3) for s in steps],
               mean=round(float(steps.mean()), 4), min=round(float(steps.min()), 3), max=round(float(steps.max()), 3)),
    amiraOff=dict(scans=len(off), worst=round(abs(worst[1]), 4), worstScan=worst[0]),
    crop=[int(v) for v in box],
)
(OUT / "volume-data.js").write_text("/* generated by demo/tendon/make_volume_assets.py */\nwindow.TENDON_VOLUME = "
                                    + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8")
print(json.dumps({k: v for k, v in data.items() if k != "steps"}, indent=1))
