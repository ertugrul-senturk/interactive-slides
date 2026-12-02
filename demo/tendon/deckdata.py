"""Real pictures for the tendon deck: scans, hand-made masks, held-out predictions and mask overlays.

Run with the tendon project's Python (numpy, OpenCV, PIL):

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 my_script.py

    import sys; sys.path.insert(0, "C:/Users/ASUS/Desktop/slides-site/demo/tendon")
    import deckdata as dd
    scan = dd.load_scan("2026-10-24_113640")            # all slices; load_scan(id, slices=[120, 250]) for a few
    i = 120
    pred = dd.load_pred("R0", scan.id, slices=[i])      # held-out prediction, resized to the image's own size
    box = dd.crop_box(scan.id)
    pic = dd.overlay(dd.crop(scan.image(i), box), dd.crop(scan.label(i), box), scale=1)
    dd.save_jpg("out.jpg", pic)
    dd.dice(scan.label(i), pred.label(i), "fdp")        # per-slice Dice of one structure

The tendon project is read only. Its path: TENDON_REPO below, or the environment variable TENDON_REPO.

Functions
- load_scan(scan_id, slices=None) -> Scan with
    .id, .images [n, H, W] uint8 (grayscale as stored), .labels [n, H, W] uint8 or None (0 background,
    1 proximal, 2 middle, 3 distal, 4 FDP, 5 FDS, 255 = ignore), .index (the slice numbers loaded),
    .mm (mm of every loaded slice from the knuckle end of the labeled stretch, from slices.csv; for an
    unlabeled scan from the first slice), .labeled (slice numbers of the labeled stretch: first to last slice
    with any mask), .pixel_mm, .slice_mm, .n (slices in the scan), .positions (raw probe positions, all slices)
    and .image(i) / .label(i) for one slice number i.
- load_pred(run, scan_id, slices=None, seed=0) -> Pred with .labels [n, H, W], .index, .label(i): the
    held-out prediction of run 'R0'..'R3' (ordering rule applied; only seed 0 was saved), stored at 0.02 mm
    per pixel and resampled here with nearest neighbor to the image's own size. The scan must be one of the 8
    labeled fingers (each run tested each finger once, in runs_ladder/<run>/<fold>/pred_<scan>.npz).
- overlay(image, labels, fill=0.45, outline=2, only=None, scale=1, colors="fill", ignore=False) -> RGB uint8:
    structure colors (the exact --s-* hex values of shared.css), translucent fill plus a crisp anti-aliased
    outline drawn on a 4x supersampled grid; outline and fill are in output pixels (after `scale`, which
    upsamples the picture bicubically first, so outlines stay crisp on a larger slide picture).
    only: structure keys or ids to draw, e.g. ["fdp", "fds"]. colors="line" uses the darker --s-*-line set
    (for drawing on paper). fill=0 gives outlines only. ignore=True hatches the 255 areas in gray.
- outline_only(image, labels, width=2, color=None, only=None, scale=1, dash=0) -> RGB: outlines only, in the
    structure colors or one color (e.g. (255, 255, 255) for the hand-made reference); dash>0 = dashed (px).
- compare(image, ref, pred, scale=1, only=None) -> RGB: the model's mask as translucent fill with outline in
    the structure colors, the hand-made mask as a thin white outline on top. For "hand-made vs model" pictures.
- dice(a, b, structure) -> float (nan when both are empty): per slice, 255 in `a` (the reference) ignored.
    structure is a key ('fdp') or an id (4).
- crop_box(scan_id) -> (x0, y0, x1, y1): one fixed box for every slice of a scan that drops the black side
    bars and the bottom 6% of the frame (bone shadow and the scanner's "1.4 cm" depth box), and always contains
    every hand-made mask of the scan. The top keeps the probe line and the scanner's small logo at top left.
    crop(img, box) applies it (works on 2D and RGB arrays).
- gray(image) -> RGB of a raw slice (for the "raw" half of a pair); save_jpg(path, rgb, quality=90),
    save_png(path, rgb).
- STRUCT_KEYS, COLORS (key -> fill RGB), LINE_COLORS (key -> line RGB), HEX.
"""
from __future__ import annotations

import csv
import json
import os
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

TENDON_REPO = Path(os.environ.get("TENDON_REPO", "C:/Users/ASUS/Repositories/TendonSegmentation"))
SCANS = TENDON_REPO / "data" / "scans"
RUNS = TENDON_REPO / "runs_ladder"
PRED_MM = 0.02   # the saved predictions are at 0.02 mm per pixel (SPACING in scripts/train_seg.py)

STRUCT_KEYS = ["proximal", "middle", "distal", "fdp", "fds"]
ID = {k: i for i, k in enumerate(STRUCT_KEYS, start=1)}
# shared.css --s-* (fill) and --s-*-line: the lab's agreed colors
HEX = {"proximal": ("#4d95dd", "#2f6fb0"), "middle": ("#32a12b", "#23771f"), "distal": ("#ffaab9", "#d9788c"),
       "fdp": ("#399e92", "#26756b"), "fds": ("#ffe42d", "#b89f00")}


def _rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


COLORS = {k: _rgb(v[0]) for k, v in HEX.items()}
LINE_COLORS = {k: _rgb(v[1]) for k, v in HEX.items()}
SS = 4   # supersampling for anti-aliased edges


# ---------------------------------------------------------------- loading
@dataclass
class Scan:
    id: str
    images: np.ndarray
    labels: np.ndarray | None
    index: np.ndarray
    mm: np.ndarray
    labeled: np.ndarray
    pixel_mm: float
    slice_mm: float
    n: int
    positions: np.ndarray = field(repr=False)

    def _at(self, i):
        hit = np.flatnonzero(self.index == i)
        if not len(hit):
            raise KeyError(f"slice {i} was not loaded")
        return hit[0]

    def image(self, i):
        return self.images[self._at(i)]

    def label(self, i):
        return None if self.labels is None else self.labels[self._at(i)]

    def mm_of(self, i):
        return float(self._mm_all[i])


@dataclass
class Pred:
    labels: np.ndarray
    index: np.ndarray

    def label(self, i):
        hit = np.flatnonzero(self.index == i)
        if not len(hit):
            raise KeyError(f"slice {i} was not loaded")
        return self.labels[hit[0]]


def _read(path):
    return np.array(Image.open(path))


def load_scan(scan_id: str, slices=None) -> Scan:
    d = SCANS / scan_id
    meta = json.loads((d / "meta.json").read_text())
    files = sorted((d / "images").glob("*.png"))
    n = len(files)
    index = np.arange(n) if slices is None else np.asarray(sorted(set(int(i) for i in slices)))
    images = np.stack([_read(files[i]) for i in index])
    lab_dir = d / "labels"
    labels, labeled = None, np.zeros(0, int)
    if lab_dir.exists() and any(lab_dir.iterdir()):
        all_names = [f.name for f in files]
        has = np.array([_has_label(lab_dir / nm) for nm in all_names])
        idx = np.flatnonzero(has)
        if len(idx):
            labeled = np.arange(idx[0], idx[-1] + 1)
            labels = np.stack([_read(lab_dir / all_names[i]) for i in index])
    rows = list(csv.DictReader((d / "slices.csv").open()))
    pos = np.array([float(q["position_mm"]) if q["position_mm"] else np.nan for q in rows])
    start = labeled[0] if len(labeled) else 0
    mm_all = np.abs(pos - pos[start])
    scan = Scan(scan_id, images, labels, index, mm_all[index], labeled, float(meta["pixel_mm"]),
                float(meta.get("slice_mm") or np.nanmean(np.abs(np.diff(pos)))), n, pos)
    scan._mm_all = mm_all
    return scan


_HAS_CACHE: dict = {}


def _has_label(path):
    key = str(path)
    if key not in _HAS_CACHE:
        _HAS_CACHE[key] = bool((_read(path) > 0).any()) if path.exists() else False
    return _HAS_CACHE[key]


def load_pred(run: str, scan_id: str, slices=None, seed: int = 0) -> Pred:
    folder = run if seed == 0 else f"{run}s{seed}"
    hits = sorted((RUNS / folder).glob(f"*/pred_{scan_id}.npz"))
    if not hits:
        raise FileNotFoundError(f"no held-out prediction of {scan_id} in {RUNS / folder} (only seed 0 was saved)")
    pred = np.load(hits[0])["pred"]
    im0 = _read(sorted((SCANS / scan_id / "images").glob("*.png"))[0])
    H, W = im0.shape[:2]
    index = np.arange(len(pred)) if slices is None else np.asarray(sorted(set(int(i) for i in slices)))
    out = np.stack([cv2.resize(pred[i], (W, H), interpolation=cv2.INTER_NEAREST) for i in index])
    return Pred(out, index)


# ---------------------------------------------------------------- crop
_BOX_CACHE: dict = {}


def crop_box(scan_id: str):
    """Columns whose median brightness (rows 100..600) is above 1, over every 10th slice; rows from the top
    to 94% of the height (the scanner's depth box sits below); widened to hold every hand-made mask."""
    if scan_id in _BOX_CACHE:
        return _BOX_CACHE[scan_id]
    d = SCANS / scan_id
    files = sorted((d / "images").glob("*.png"))
    stack = np.stack([_read(f).astype(np.float32) for f in files[::10]])
    mean = stack.mean(0)
    H, W = mean.shape
    cols = np.flatnonzero(np.median(mean[min(100, H // 4):min(600, 3 * H // 4)], 0) > 1.0)
    rows = np.flatnonzero(np.median(mean[:, cols[0]:cols[-1] + 1], 1) > 1.0)
    # the bottom ~6% holds only bone shadow and the scanner's depth box ("1.4 cm"): left out
    x0, x1, y0, y1 = int(cols[0]), int(cols[-1]) + 1, 0, min(int(rows[-1]) + 1, int(H * 0.94))
    lab_dir = d / "labels"
    if lab_dir.exists():
        union = None
        for f in sorted(lab_dir.glob("*.png")):
            m = _read(f) > 0
            union = m if union is None else union | m
        if union is not None and union.any():
            ys, xs = np.nonzero(union)
            x0, x1 = min(x0, int(xs.min())), max(x1, int(xs.max()) + 1)
            y1 = max(y1, int(ys.max()) + 1)
    _BOX_CACHE[scan_id] = (x0, y0, x1, y1)
    return _BOX_CACHE[scan_id]


def crop(img, box):
    x0, y0, x1, y1 = box
    return img[y0:y1, x0:x1]


# ---------------------------------------------------------------- drawing
def gray(image, scale=1):
    g = np.asarray(image)
    if g.ndim == 3:
        g = g[..., 0]
    if scale != 1:
        g = cv2.resize(g, (round(g.shape[1] * scale), round(g.shape[0] * scale)), interpolation=cv2.INTER_CUBIC)
    return np.repeat(g[..., None], 3, 2).astype(np.uint8)


def _keys(only):
    if only is None:
        return STRUCT_KEYS
    return [k if isinstance(k, str) else STRUCT_KEYS[k - 1] for k in ([only] if isinstance(only, (str, int)) else only)]


def _shape(mask, out_hw):
    """The structure's smooth shape on the supersampled grid: blur the pixel mask a little, upsample, cut at 1/2."""
    soft = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 0.7)
    big = cv2.resize(soft, (out_hw[1] * SS, out_hw[0] * SS), interpolation=cv2.INTER_LINEAR)
    return (big > 0.5).astype(np.uint8)


def _down(a, out_hw):
    return cv2.resize(a.astype(np.float32), (out_hw[1], out_hw[0]), interpolation=cv2.INTER_AREA)


def _outline(shape, width_px, dash=0):
    contours, _ = cv2.findContours(shape, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    canvas = np.zeros_like(shape)
    t = max(1, int(round(width_px * SS)))
    for c in contours:
        if len(c) < 3:
            continue
        if not dash:
            cv2.polylines(canvas, [c], True, 1, t, cv2.LINE_8)
            continue
        pts = c[:, 0, :]
        seg = np.r_[0, np.cumsum(np.hypot(*np.diff(np.vstack([pts, pts[:1]]), axis=0).T))]
        on = (seg[:-1] // (dash * SS)) % 2 == 0
        for j in np.flatnonzero(on):
            cv2.line(canvas, tuple(pts[j]), tuple(pts[(j + 1) % len(pts)]), 1, t)
    return canvas


def _paint(base, alpha, rgb):
    a = np.clip(alpha, 0, 1)[..., None]
    return base * (1 - a) + np.array(rgb, np.float32) * a


def overlay(image, labels, fill=0.45, outline=2, only=None, scale=1, colors="fill", ignore=False):
    out = gray(image, scale).astype(np.float32)
    hw = out.shape[:2]
    lab = np.asarray(labels)
    table = COLORS if colors == "fill" else LINE_COLORS
    if ignore and (lab == 255).any():
        shape = _shape(lab == 255, hw)
        yy, xx = np.mgrid[0:shape.shape[0], 0:shape.shape[1]]
        hatch = shape * (((xx + yy) // (3 * SS)) % 3 == 0)
        out = _paint(out, 0.6 * _down(hatch, hw), (160, 160, 160))
    for k in _keys(only):
        m = lab == ID[k]
        if not m.any():
            continue
        shape = _shape(m, hw)
        if fill > 0:
            out = _paint(out, fill * _down(shape, hw), table[k])
        if outline > 0:
            out = _paint(out, _down(_outline(shape, outline), hw), table[k])
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


def outline_only(image, labels, width=2, color=None, only=None, scale=1, dash=0, base=None):
    out = (gray(image, scale) if base is None else np.asarray(base)).astype(np.float32)
    hw = out.shape[:2]
    lab = np.asarray(labels)
    for k in _keys(only):
        m = lab == ID[k]
        if not m.any():
            continue
        shape = _shape(m, hw)
        out = _paint(out, _down(_outline(shape, width, dash), hw), color or COLORS[k])
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


def compare(image, ref, pred, scale=1, only=None, fill=0.4, width=2, ref_color=(255, 255, 255)):
    base = overlay(image, pred, fill=fill, outline=width, only=only, scale=scale)
    return outline_only(None, ref, width=max(1, width * 0.75), color=ref_color, only=only, base=base)


# ---------------------------------------------------------------- scores and files
def dice(a, b, structure):
    k = ID[structure] if isinstance(structure, str) else int(structure)
    a, b = np.asarray(a), np.asarray(b)
    keep = a != 255
    x, y = (a == k) & keep, (b == k) & keep
    s = x.sum() + y.sum()
    return float("nan") if s == 0 else float(2 * (x & y).sum() / s)


def save_jpg(path, rgb, quality=90):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.asarray(rgb)).save(path, quality=quality, subsampling=0, optimize=True)


def save_png(path, rgb):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.asarray(rgb)).save(path, optimize=True)
