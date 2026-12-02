"""Two cheap fixes tried on the saved held-out masks of `dino_context` (person folds), with Dice and IoU:
growing every outline, and a vote over neighboring slices. Writes demo/tendon/build/tried.json for fill_round2.py.

    <a Python with numpy, OpenCV and PIL> -X utf8 demo/tendon/tried_check.py

Reads the tendon project only. Scoring is the project's own (scripts/protocol.py: overlap per structure over
the labeled slices of a scan, mean of the five old structures, mean over the 16 scans). The first line it
prints is the unchanged masks: it must equal the run's own score.
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import cv2
import numpy as np

TENDON_REPO = Path(os.environ.get("TENDON_REPO", "C:/Users/ASUS/Repositories/TendonSegmentation"))
sys.path.insert(0, str(TENDON_REPO / "scripts"))
import protocol  # noqa: E402
from error_breakdown import SPACING, masks  # noqa: E402

RUN = TENDON_REPO / "runs_round2" / "dino_context"
OUT = Path(__file__).resolve().parent / "build" / "tried.json"
GROW_PX = (2, 4, 6)                    # 0.04, 0.08, 0.12 mm
VOTES = (3, 5, 9)


def grow(pred: np.ndarray, px: int) -> np.ndarray:
    """Every structure grown by px pixels into the background; no structure takes another's pixels."""
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * px + 1, 2 * px + 1))
    out = pred.copy()
    for i, sl in enumerate(pred):
        free = sl == 0
        for c in range(1, protocol.N_CLS):
            m = (sl == c).astype(np.uint8)
            if m.any():
                out[i][free & (cv2.dilate(m, kernel) > 0) & (out[i] == 0)] = c
    return out


def vote(pred: np.ndarray, width: int) -> np.ndarray:
    """Each pixel takes the name most of the `width` neighboring slices give it; a tie keeps its own."""
    half, n = width // 2, len(pred)
    best = np.zeros_like(pred)
    best_count = np.full(pred.shape, -1, np.int16)
    for c in range(protocol.N_CLS):
        is_c = (pred == c).astype(np.int16)
        count = np.zeros(pred.shape, np.int16)
        for d in range(-half, half + 1):
            lo, hi = max(0, d), min(n, n + d)
            count[lo - d:hi - d] += is_c[lo:hi]
        count = count * 2 + is_c
        better = count > best_count
        best[better], best_count[better] = c, count[better]
    return best


def five(pred, gt, metric):
    o = protocol.overlap(pred, gt)
    v = [o[n][metric] for n in protocol.FIVE if n in o]
    return sum(v) / len(v)


def main():
    scores = {}
    files = sorted(RUN.glob("loso-*/pred_*.npz"))
    assert len(files) == 16, len(files)
    for f in files:
        sid = f.stem[5:]
        z = np.load(f)
        pred, labeled = z["pred"], z["labeled"]
        gt, _ = masks(sid)
        gt = gt[labeled]
        if len(pred) != len(gt):
            pred = pred[labeled]
        assert pred.shape == gt.shape, (sid, pred.shape, gt.shape)
        variants = {"none": pred, **{f"grow{p}": grow(pred, p) for p in GROW_PX}, **{f"vote{w}": vote(pred, w) for w in VOTES}}
        for name, v in variants.items():
            scores.setdefault(name, []).append((five(v, gt, "dice"), five(v, gt, "iou")))
        print(sid, " ".join(f"{k} {s[-1][0]:.3f}" for k, s in scores.items()), flush=True)
    mean = {k: (sum(a for a, _ in v) / len(v), sum(b for _, b in v) / len(v)) for k, v in scores.items()}
    for k, (d, i) in mean.items():
        print(f"{k:7s} Dice {d:.4f}  IoU {i:.4f}")
    g = max((k for k in mean if k.startswith("grow")), key=lambda k: mean[k][0])
    v = max((k for k in mean if k.startswith("vote")), key=lambda k: mean[k][0])
    rows = [{"key": "grow", "what": f"Every outline grown by {int(g[4:]) * SPACING:.2f} mm (the best of 0.04, 0.08 and 0.12 mm)",
             "kind": "on the saved masks", "dice": round(mean[g][0], 5), "iou": round(mean[g][1], 5)},
            {"key": "vote", "what": f"Each pixel named by a vote over {v[4:]} neighboring slices (the best of 3, 5 and 9)",
             "kind": "on the saved masks", "dice": round(mean[v][0], 5), "iou": round(mean[v][1], 5)}]
    OUT.write_text(json.dumps({"unchanged": {"dice": round(mean["none"][0], 5), "iou": round(mean["none"][1], 5)},
                               "rows": rows, "all": {k: [round(d, 5), round(i, 5)] for k, (d, i) in mean.items()}},
                              indent=1), encoding="utf-8")
    print("written", OUT)


if __name__ == "__main__":
    main()
