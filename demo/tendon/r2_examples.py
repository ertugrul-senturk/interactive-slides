"""Pictures for s-examples (round 2): hand-made masks next to the held-out `context` model, same slice, same crop.

    PY=<python with numpy, OpenCV, PIL>     (BRIEF2.md: the testenv Python)
    $PY -X utf8 demo/tendon/r2_examples.py score <out.csv>     per-slice Dice of every labeled slice of the 16 scans
    $PY -X utf8 demo/tendon/r2_examples.py make                the three example pairs and r2-examples.json
    $PY -X utf8 demo/tendon/r2_examples.py try <dir> kind:scan:slice ...    candidates, written to <dir>
    $PY -X utf8 demo/tendon/r2_examples.py plain               only the plain twins r2-ex-<n>-plain.jpg (same crop
                                                               and size, no masks; for the deck's mask switch)

Model: dino_context, leave one person out (the model that never saw that person), ordering rule applied, as
saved in runs_round2/dino_context/loso-<subject>/pred_<scan>.npz (0.02 mm per pixel, one row per slice).
Masks: the lab's label maps encoded as scripts/protocol.py does (0 background, 1 to 5 the five, 6 DIP plate,
7 PIP plate, 250 / 251 lower-confidence FDP / FDS, 255 not scored). Per-slice Dice is scored on the prediction
grid like scripts/error_breakdown.py: lower-confidence and unlabeled pixels are not scored.
The pictures are drawn at the image's own resolution: the prediction is resampled with nearest neighbor,
smooth outlines as in deckdata.overlay, lower-confidence stretches as a thin dashed outline in the tendon's color.

Writes public/decks/2026-12-tendon/results/r2-ex-<n>-hand.jpg, r2-ex-<n>-model.jpg, their shared plain twin
r2-ex-<n>-plain.jpg and r2-examples.json, and
rewrites the line between "// EX start" and "// EX end" in demo/tendon/build/parts/s-examples.js.
The tendon project is read only.
"""
from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import deckdata as dd  # noqa: E402

REPO = dd.TENDON_REPO
sys.path.insert(0, str(REPO / "scripts"))
import protocol  # noqa: E402

OUT = HERE.parents[1] / "public" / "decks" / "2026-12-tendon" / "results"
RUN = REPO / "runs_round2" / "dino_context"
SPACING = 0.02
MIN_PX = 150                      # as error_breakdown.py: fewer pixels and the structure is not in the slice
KEYS = ["proximal", "middle", "distal", "fdp", "fds", "dip", "pip"]
PERSON = {"110": "A", "109": "B", "111": "C", "113": "D", "114": "E", "115": "F"}
# shared.css --s-* : the five as in deckdata, the plates and the lower-confidence tendons from struct.js
HEX = dict(dd.HEX)
HEX.update({"dip": ("#aaff7f", "#63b83a"), "pip": ("#ffaa7f", "#d57a45")})

# chosen from the score table and by looking (see choose() and the report): kind, scan, slice
EXAMPLES = [
    ("works", "2026-11-18_120410", 83),     # right ring, person D: slice mean 0.83 (median over slices 0.73)
    ("fds", "2026-11-18_122807", 63),       # right little, person F: FDS 0.39 (this scan's FDS median 0.39)
    ("plate", "2026-10-24_115549", 366),    # left middle, person C: DIP plate 0.88 (median over slices 0.83)
]
WIN_MM = (12.6, 6.3)              # every picture shows the same 12.6 x 6.3 mm of tissue
OUT_W = 1080                      # px of the saved picture (shown at 540 px, so 2x)


def registry():
    return {r["scan_id"]: r for r in csv.DictReader((REPO / "data" / "registry.csv").open())}


def labeled_ids():
    return sorted(p.name[5:-4] for p in RUN.glob("loso-*/pred_*.npz"))


def pred_of(sid):
    f = next(RUN.glob(f"loso-*/pred_{sid}.npz"))
    return np.load(f)["pred"], f.parent.name


def label_files(sid):
    d = REPO / "data" / "scans" / sid
    return sorted((d / "images").glob("*.png")), d / "labels"


def gt_small(sid, i, shape):
    files, lab = label_files(sid)
    raw = np.array(Image.open(lab / files[i].name))
    h, w = shape
    return protocol.encode(cv2.resize(raw, (w, h), interpolation=cv2.INTER_NEAREST))


def score(out_csv):
    reg = registry()
    rows = []
    for sid in labeled_ids():
        pred, fold = pred_of(sid)
        files, lab = label_files(sid)
        assert len(pred) == len(files), (sid, len(pred), len(files))
        pos = np.array([float(r["position_mm"]) for r in csv.DictReader((REPO / "data" / "scans" / sid / "slices.csv").open())])
        r = reg[sid]
        on = [i for i, f in enumerate(files) if (lab / f.name).exists()]
        gts = {i: gt_small(sid, i, pred.shape[1:]) for i in on}
        has = [i for i in on if (gts[i][(gts[i] > 0)]).size]
        first = has[0]
        for i in has:
            g, p = gts[i], pred[i]
            sc = g < 8
            row = {"scan": sid, "person": PERSON[r["subject"]], "finger": r["hand"] + " " + r["finger"].split("-")[1],
                   "fold": fold, "slice": i, "mm": round(abs(pos[i] - pos[first]), 2)}
            for c, k in enumerate(KEYS, start=1):
                a, b = g == c, (p == c) & sc
                row[k + "_px"], row[k + "_pred"] = int(a.sum()), int(b.sum())
                row[k] = round(2 * (a & b).sum() / (a.sum() + b.sum()), 3) if a.sum() >= MIN_PX else ""
            row["unsure_px"] = int(((g == 250) | (g == 251)).sum())
            rows.append(row)
        print(sid, fold, len(has), flush=True)
    with open(out_csv, "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


# ---------------------------------------------------------------- pictures
def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def paint(img, lab, unsure=None, fill=0.45, width=2):
    """img: RGB float (already scaled), lab: classes 1..7 at the same size."""
    hw = img.shape[:2]
    out = img
    for c, k in enumerate(KEYS, start=1):
        m = lab == c
        if not m.any():
            continue
        shape = dd._shape(m, hw)
        out = dd._paint(out, fill * dd._down(shape, hw), rgb(HEX[k][0]))
        out = dd._paint(out, dd._down(dd._outline(shape, width), hw), rgb(HEX[k][0]))
    for code, k in ((250, "fdp"), (251, "fds")):
        if unsure is None:
            break
        m = unsure == code
        if m.sum() < 20:
            continue
        shape = dd._shape(m, hw)
        out = dd._paint(out, dd._down(dd._outline(shape, 1.5, dash=5), hw), rgb(HEX[k][0]))
    return out


def window(cx, cy, pmm, H, W, box):
    w, h = round(WIN_MM[0] / pmm), round(WIN_MM[1] / pmm)
    bx0, _, bx1, _ = box
    x0 = int(np.clip(cx - w / 2, bx0 + 12, bx1 - 12 - w))
    y0 = int(np.clip(cy - h / 2, 0, H - h))
    return x0, y0, x0 + w, y0 + h


def plate_ends(sid, pred, gs_slice):
    """Where the plate of this slice starts and ends along the finger, in the mask and in the model (slices)."""
    c = max((6, 7), key=lambda c: (gs_slice == c).sum())
    files, lab = label_files(sid)
    on = [i for i, f in enumerate(files) if (lab / f.name).exists()]
    g = [i for i in on if (gt_small(sid, i, pred.shape[1:]) == c).sum() >= MIN_PX]
    p = [i for i in range(len(pred)) if (pred[i] == c).sum() >= MIN_PX]
    pos = np.array([float(r["position_mm"]) for r in csv.DictReader((REPO / "data" / "scans" / sid / "slices.csv").open())])
    mm = lambda a, b: round(float(abs(pos[a] - pos[b])), 2)
    return {"plate": KEYS[c - 1], "mask": [g[0], g[-1]], "model": [p[0], p[-1]],
            "startEarlyMm": mm(p[0], g[0]) * (1 if p[0] < g[0] else -1), "endEarlyMm": mm(p[-1], g[-1]) * (1 if p[-1] < g[-1] else -1),
            "startEarly": g[0] - p[0], "endEarly": g[-1] - p[-1]}


def make(examples=EXAMPLES, folder=OUT, plain_only=False):
    reg = registry()
    out = []
    for n, (kind, sid, i) in enumerate(examples, start=1):
        files, lab_dir = label_files(sid)
        img = np.array(Image.open(files[i]))
        if img.ndim == 3:
            img = img[..., 0]
        H, W = img.shape
        g = protocol.encode(np.array(Image.open(lab_dir / files[i].name)))
        pred, fold = pred_of(sid)
        p = cv2.resize(pred[i], (W, H), interpolation=cv2.INTER_NEAREST)
        pmm = float(reg[sid]["pixel_mm"])
        m = ((g > 0) & (g < 8)) | (p > 0)
        ys, xs = np.nonzero(m)
        box = window((xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2 + 0.04 * WIN_MM[1] / pmm, pmm, H, W, dd.crop_box(sid))
        x0, y0, x1, y1 = box
        sc = OUT_W / (x1 - x0)
        base = dd.gray(img[y0:y1, x0:x1], sc).astype(np.float32)
        hw = base.shape[:2]
        up = lambda a: cv2.resize(a, (hw[1], hw[0]), interpolation=cv2.INTER_NEAREST)
        gc, pc = g[y0:y1, x0:x1], p[y0:y1, x0:x1]
        dd.save_jpg(folder / f"r2-ex-{n}-plain.jpg", np.clip(base + .5, 0, 255).astype(np.uint8), quality=90)
        if plain_only:
            continue
        hand = paint(base, np.where(gc < 8, gc, 0), unsure=np.where(gc >= 250, gc, 0))
        model = paint(base, pc)
        dd.save_jpg(folder / f"r2-ex-{n}-hand.jpg", np.clip(hand + .5, 0, 255).astype(np.uint8), quality=90)
        dd.save_jpg(folder / f"r2-ex-{n}-model.jpg", np.clip(model + .5, 0, 255).astype(np.uint8), quality=90)
        # per-slice Dice on the prediction grid (as scored), structures in the slice only
        gs = gt_small(sid, i, pred.shape[1:])
        d, iou = {}, {}
        for c, k in enumerate(KEYS, start=1):
            a, b = gs == c, (pred[i] == c) & (gs < 8)
            if a.sum() >= MIN_PX:
                d[k] = round(float(2 * (a & b).sum() / (a.sum() + b.sum())), 3)
                iou[k] = round(float((a & b).sum() / (a | b).sum()), 3)
        ends = plate_ends(sid, pred, gs) if kind == "plate" else None
        pos = np.array([float(r["position_mm"]) for r in csv.DictReader((REPO / "data" / "scans" / sid / "slices.csv").open())])
        first = next(j for j, f in enumerate(files) if (lab_dir / f.name).exists() and (np.array(Image.open(lab_dir / f.name)) > 0).any())
        out.append({"kind": kind, "ends": ends, "scan": sid, "fold": fold, "slice": i, "mm": round(float(abs(pos[i] - pos[first])), 1), "dice": d, "iou": iou,
                    "unsure": bool(((gc == 250) | (gc == 251)).sum() >= 20),
                    "box": [int(v) for v in box], "widthMm": WIN_MM[0], "heightMm": WIN_MM[1]})
        print(kind, sid, i, d, iou)
    if plain_only:
        return
    (folder / "r2-examples.json").write_text(json.dumps(out, indent=1))
    if folder == OUT:     # the slide embeds what it shows: the line between the markers in parts/s-examples.js
        js_path = HERE / "build" / "parts" / "s-examples.js"
        line = "  const EX = " + json.dumps([{k: e[k] for k in ("kind", "scan", "slice", "mm", "dice", "iou", "unsure", "ends")} for e in out],
                                            separators=(",", ":")) + ";"
        js = js_path.read_text(encoding="utf-8")
        js, k = re.subn(r"(// EX start[^\n]*\n).*?(\n\s*// EX end)", lambda m: m.group(1) + line + m.group(2), js, flags=re.S)
        assert k == 1, "markers not found"
        js_path.write_text(js, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    if sys.argv[1] == "score":
        score(sys.argv[2])
    elif sys.argv[1] == "plain":
        make(plain_only=True)
    elif sys.argv[1] == "try":      # try <folder> kind:scan:slice ...   candidates, to look at
        make([(a.split(":")[0], a.split(":")[1], int(a.split(":")[2])) for a in sys.argv[3:]], Path(sys.argv[2]))
    else:
        make()
