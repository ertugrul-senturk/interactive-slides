"""Pictures and numbers for the results slides (s-examples, s-ladder) of the tendon deck.

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 demo/tendon/results_assets.py

Writes public/decks/2026-12-tendon/results/ex-<n>-hand.jpg and ex-<n>-model.jpg (the hand-made mask and the
R0 held-out prediction of the same slice, same crop, drawn with deckdata.overlay) and results.json (what the
slides embed: the example slices with their per-slice Dice, and the s-ladder numbers for one slice of the
right ring finger, computed the way scripts/train_ladder.py computes them). It also prints how typical the
examples are (the share of slices with the same kind of mistake over all 8 held-out fingers).
"""
from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import deckdata as dd  # noqa: E402

OUT = HERE.parents[1] / "public" / "decks" / "2026-12-tendon" / "results"
IDS = ["2026-10-07_120546", "2026-10-07_122950", "2026-10-07_123845", "2026-10-24_113047",
       "2026-10-24_113423", "2026-10-24_113640", "2026-10-24_113806", "2026-10-24_115549"]
# chosen after computing per-slice Dice on all 8 fingers and looking at the candidates (see the report)
EXAMPLES = [("works", "2026-10-24_115549", 53), ("fds", "2026-10-24_113423", 255), ("distal", "2026-10-07_120546", 296)]
WIN_MM = (11.4, 7.6)          # every example shows the same 11.4 x 7.6 mm of tissue
OUT_W = 1060                  # px of the saved picture (shown at 530 px on the slide, so 2x)

# scripts/train_ladder.py and train_seg.py
FAR_MM = (1.5, 4.0, 8.0, 16.0, 32.0)
GAP, SPACING, MIN_PX = 2, 0.02, 30
LADDER_SCAN, LADDER_AT_MM = "2026-10-24_113640", 33.5   # the shared finger; all ten far slices exist here


def window(scan, i, pred_lab):
    """A fixed-size box (WIN_MM) centered on the union of both masks, kept inside the image."""
    g, p = scan.label(i), pred_lab
    m = ((g > 0) & (g != 255)) | (p > 0)
    ys, xs = np.nonzero(m)
    cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2
    w, h = round(WIN_MM[0] / scan.pixel_mm), round(WIN_MM[1] / scan.pixel_mm)
    bx0, _, bx1, _ = dd.crop_box(scan.id)          # inside the picture, clear of the scanner's depth ticks
    bx0, bx1 = bx0 + 12, bx1 - 12
    H, W = g.shape
    x0 = int(np.clip(cx - w / 2, bx0, bx1 - w)); y0 = int(np.clip(cy - h / 2 + 0.06 * h, 0, H - h))
    return x0, y0, x0 + w, y0 + h


def examples():
    out = []
    for n, (kind, sid, i) in enumerate(EXAMPLES, start=1):
        s = dd.load_scan(sid, [i]); p = dd.load_pred("R0", sid, [i])
        box = window(s, i, p.label(i))
        img, g, q = dd.crop(s.image(i), box), dd.crop(s.label(i), box), dd.crop(p.label(i), box)
        sc = OUT_W / img.shape[1]
        dd.save_jpg(OUT / f"ex-{n}-hand.jpg", dd.overlay(img, g, scale=sc), quality=90)
        dd.save_jpg(OUT / f"ex-{n}-model.jpg", dd.overlay(img, q, scale=sc), quality=90)
        d = {k: round(dd.dice(s.label(i), p.label(i), k), 2) for k in dd.STRUCT_KEYS}
        out.append({"kind": kind, "scan": sid, "slice": int(i), "mm": round(s.mm_of(i), 1),
                    "dice": {k: v for k, v in d.items() if v == v}, "box": list(map(int, box)),
                    "widthMm": WIN_MM[0], "heightMm": WIN_MM[1]})
        print(kind, sid, i, out[-1]["dice"])
    return out


def typical():
    """How common each kind of mistake is over the 8 held-out fingers (slices where the structure has > 300 px)."""
    n_d = n_d_bad = n_d_mid = n_f = n_f_bad = n_f_place = 0
    for sid in IDS:
        s = dd.load_scan(sid); p = dd.load_pred("R0", sid)
        for i in s.labeled:
            g, q = s.label(i), p.label(i)
            if (g == 3).sum() > 300:
                n_d += 1
                if dd.dice(g, q, "distal") < 0.2:
                    n_d_bad += 1
                    n_d_mid += int((q == 2).sum() > 0.5 * (g == 3).sum())
            if (g == 5).sum() > 300:
                n_f += 1
                if dd.dice(g, q, "fds") < 0.3:
                    n_f_bad += 1
                    n_f_place += int((q == 5).sum() >= 100)
    r = {"distalSlices": n_d, "distalBelow02": n_d_bad, "distalNamedMiddle": n_d_mid,
         "fdsSlices": n_f, "fdsBelow03": n_f_bad, "fdsDrawnElsewhere": n_f_place}
    print("typical:", r)
    return r


def ladder():
    """The slice of the shared finger nearest LADDER_AT_MM, and what R0..R3 give the model for it."""
    sid = LADDER_SCAN
    d = dd.SCANS / sid
    meta = json.loads((d / "meta.json").read_text())
    rows = list(csv.DictReader((d / "slices.csv").open()))
    pos = np.array([float(r["position_mm"]) for r in rows])
    t = np.maximum.accumulate(np.abs(pos - pos[0]))           # train_ladder.prepare
    s = dd.load_scan(sid)
    n = s.n
    i = int(np.abs(t - LADDER_AT_MM).argmin())
    # R0: the slice and the slices GAP before and after (train_seg context 'idx')
    near = [float(t[max(0, i - GAP)]), float(t[i]), float(t[min(n - 1, i + GAP)])]
    # R1: far_slices without jitter, over the whole scan
    far = []
    for off in FAR_MM:
        for sg in (-1.0, 1.0):
            j = int(np.abs(t - (t[i] + sg * off)).argmin())
            dist = float(t[j] - t[i])
            far.append({"offMm": sg * off, "slice": j, "mm": round(float(t[j]), 2), "distMm": round(dist, 2),
                        "ok": bool(abs(dist - sg * off) <= 0.5 * off)})
    # R2: aux_targets, on labels resampled to 0.02 mm per pixel as in train_seg.Scan
    scale = float(meta.get("pixel_mm") or 0.017) / SPACING
    H, W = s.labels.shape[1:]
    size = (round(W * scale), round(H * scale))
    aux = {}
    for c, k in enumerate(dd.STRUCT_KEYS, start=1):
        has = np.array([int((cv2.resize(s.labels[j], size, interpolation=cv2.INTER_NEAREST) == c).sum()) >= MIN_PX
                        for j in range(n)])
        a, b = float(t[has].min()), float(t[has].max())
        inside = a <= t[i] <= b
        aux[k] = {"fromMm": round(a, 2), "toMm": round(b, 2), "inside": bool(inside),
                  "share": round((t[i] - a) / max(b - a, 1e-3), 3) if inside else None,
                  "mmFromStart": round(t[i] - a, 2) if inside else None, "mmToEnd": round(b - t[i], 2) if inside else None}
    # R3: pos_values over the whole scan
    a, b = float(t[i] - t[0]), float(t[n - 1] - t[i])
    out = {"scan": sid, "slice": i, "mm": round(float(t[i]), 2), "scanEndMm": round(float(t[n - 1]), 2),
           "scanSlices": n, "labeledEndMm": round(float(t[s.labeled[-1]]), 2),
           "near": [round(x, 2) for x in near], "far": far, "aux": aux,
           "pos": {"mmFromStart": round(a, 2), "mmToEnd": round(b, 2), "share": round(a / (a + b), 3)},
           "cutTrain": {"startMm": [0, 15], "endMm": [0, 8], "share": 0.7},
           "farJitter": [0.75, 1.25]}
    print("ladder:", json.dumps(out)[:600])
    return out


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    data = {"examples": examples(), "ladder": ladder(), "typical": typical()}
    (OUT / "results.json").write_text(json.dumps(data, indent=1))
    print("wrote", OUT)
