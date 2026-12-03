"""Numbers for the drawing of s-recipes: what the base and the context recipe give the model for one slice of
the shared finger (right ring, person C, scan 2026-10-24_113640), computed the way scripts/train_ladder.py
computes them (prepare, far_slices without jitter, aux_targets with the round-2 label values, pos_values).

    PY=<python with numpy, OpenCV, PIL>
    $PY -X utf8 demo/tendon/r2_recipes.py

Rewrites the line between "// LAD start" and "// LAD end" in demo/tendon/build/parts/s-recipes.js.
The tendon project is read only.
"""
from __future__ import annotations

import csv
import json
import re
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = Path("C:/Users/ASUS/Repositories/TendonSegmentation")
TARGET = HERE / "build" / "parts" / "s-recipes.js"
SCAN, SLICE = "2026-10-24_113640", 200          # the slice s-scan shows in the middle (33.4 mm)
GAP, SPACING, MIN_PX = 2, 0.02, 30               # train_seg.py / train_ladder.aux_targets
FAR_MM = (2.0, 4.0, 8.0, 16.0, 32.0)             # next version; the trained model uses 1.5 (user, 2026-12-03)
KEYS = ["proximal", "middle", "distal", "fdp", "fds"]
LAB = {"proximal": [1], "middle": [2], "distal": [3], "fdp": [4, 6], "fds": [5, 7]}   # an unsure mark counts as the tendon


def main():
    d = REPO / "data" / "scans" / SCAN
    meta = json.loads((d / "meta.json").read_text())
    pos = np.array([float(r["position_mm"]) for r in csv.DictReader((d / "slices.csv").open())])
    t = np.maximum.accumulate(np.abs(pos - pos[0]))
    n, i = len(t), SLICE
    files = sorted((d / "images").glob("*.png"))
    assert len(files) == n
    near = [float(t[max(0, i - GAP)]), float(t[i]), float(t[min(n - 1, i + GAP)])]
    far = []
    for off in FAR_MM:
        for sg in (-1.0, 1.0):
            j = int(np.abs(t - (t[i] + sg * off)).argmin())
            far.append({"offMm": sg * off, "mm": round(float(t[j]), 2), "ok": bool(abs(t[j] - t[i] - sg * off) <= 0.5 * off)})
    scale = float(meta.get("pixel_mm") or 0.017) / SPACING
    aux = {}
    labs = []
    for f in files:
        p = d / "labels" / f.name
        labs.append(np.array(Image.open(p)) if p.exists() else None)
    H, W = next(x for x in labs if x is not None).shape
    size = (round(W * scale), round(H * scale))
    small = [None if x is None else cv2.resize(x, size, interpolation=cv2.INTER_NEAREST) for x in labs]
    for k in KEYS:
        has = np.array([x is not None and int(np.isin(x, LAB[k]).sum()) >= MIN_PX for x in small])
        a, b = float(t[has].min()), float(t[has].max())
        inside = a <= t[i] <= b
        aux[k] = {"fromMm": round(a, 2), "toMm": round(b, 2), "share": round(float((t[i] - a) / max(b - a, 1e-3)), 3) if inside else None}
    a, b = float(t[i] - t[0]), float(t[n - 1] - t[i])
    out = {"scan": SCAN, "slice": i, "mm": round(float(t[i]), 2), "scanEndMm": round(float(t[-1]), 2), "scanSlices": n,
           "near": [round(x, 2) for x in near], "far": far, "aux": aux,
           "pos": {"mmFromStart": round(a, 2), "mmToEnd": round(b, 2), "share": round(a / (a + b), 3)}}
    line = "  const LAD = " + json.dumps(out, separators=(",", ":")) + ";"
    js = TARGET.read_text(encoding="utf-8")
    js, k = re.subn(r"(// LAD start[^\n]*\n).*?(\n\s*// LAD end)", lambda m: m.group(1) + line + m.group(2), js, flags=re.S)
    assert k == 1, "markers not found"
    TARGET.write_text(js, encoding="utf-8", newline="\n")
    print(line)


if __name__ == "__main__":
    main()
