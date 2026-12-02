"""Builds the shared lengthwise finger scene of the tendon deck (see build/scene.js for how slides draw it).

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 demo/tendon/make_scene.py
    ... make_scene.py --scan 2026-10-24_115844 --key little --labels <folder of NNNN.png or .npz> [--name "..."]
    ... make_scene.py --compare <dir>      also writes the straight cut next to the chosen one, for judging

For one scan it writes
  public/decks/2026-12-tendon/scene/<key>-lengthwise.jpg   the lengthwise picture (about 2200 px wide)
and replaces the line `sceneRegister('<key>', ...);` in demo/tendon/build/scene.js (adds it before the
marker line `// scenes end` when the key is new) and, when it exists, in the assembled deck
public/decks/2026-12-tendon-segmentation.html.

The lengthwise picture is a cut through the stack of slices: x = mm along the finger from the knuckle end of
the labeled stretch (positions from slices.csv), y = depth below the probe face. The cut follows the FDP: per
slice, the column at the FDP mask's center (the distal bone's center where the FDP has ended), smoothed along
the finger (Gaussian, sigma 6 slices), averaged over 11 neighboring columns (0.19 mm). A straight cut leaves
the tendon: on the ring finger the FDP moves 3.8 mm sideways from the knuckle to the fingertip. Along x the
~400 slices are interpolated linearly to the output width; in depth the image is reduced with area averaging,
so the picture keeps its true aspect (1 mm = the same number of pixels both ways).

The masks are cut the same way (share of the 11 columns that show a structure, interpolated like the image,
outline at one half), traced and simplified to polygons in mm. On a cut through the FDP the FDS shows only
where it lies on top of the FDP (its two slips run beside the FDP toward the middle bone); the strips carry
each structure's full extent, from the cross-section areas of the whole slices.

Labels of an unlabeled scan (--labels): a folder of label PNGs named like the images (NNNN.png), or an .npz
with an array 'labels' or 'pred' of shape [slices, h, w] (resized to the image size with nearest neighbor).
Ids 1..5 as in the deck (proximal, middle, distal, FDP, FDS). The stretch shown is first to last labeled slice.

The lab's current masks (round 2) use values 1 to 10: 6 / 7 lower-confidence FDP / FDS, 8 / 9 the DIP / PIP
volar plate, 10 metacarpal (not drawn). For the cut path, the tracks (`s`) and `poly` a lower-confidence
stretch counts as the tendon (so every slide that draws the scene still sees the whole tendon). Extra keys
for slides that show the difference: `s.dip`, `s.pip`, `poly.dip`, `poly.pip` (the plates), `unsure`
{fdp, fds: runs in mm}, `polySure` {fdp, fds} (outlines of the sure pixels only) and `polyUnsure` {fdp, fds}.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import deckdata as dd  # noqa: E402

OUT_DIR = ROOT / "public" / "decks" / "2026-12-tendon" / "scene"
SCENE_JS = HERE / "build" / "scene.js"
DECK = ROOT / "public" / "decks" / "2026-12-tendon-segmentation.html"
WIDTH = 2200          # px of the picture along the finger
BAND = 5              # the cut averages 2 * BAND + 1 columns
SMOOTH_SLICES = 6     # sigma of the smoothing of the cut path, slices
DEPTH_MM = (0.45, 10.0)   # depth shown: below the bright probe face to under the deepest bone line
PROFILE_STEP_MM = 0.5


def load_label_stack(path, scan):
    """Label maps for every slice of `scan` from a folder of PNGs or an .npz ([slices, h, w])."""
    path = Path(path)
    H, W = scan.images.shape[1:]
    if path.is_dir():
        files = sorted((dd.SCANS / scan.id / "images").glob("*.png"))
        out = []
        for f in files:
            p = path / f.name
            out.append(np.array(Image.open(p)) if p.exists() else np.zeros((H, W), np.uint8))
        stack = np.stack(out)
    else:
        z = np.load(path)
        stack = z["labels"] if "labels" in z.files else z["pred"]
    if stack.shape[1:] != (H, W):
        stack = np.stack([cv2.resize(s, (W, H), interpolation=cv2.INTER_NEAREST) for s in stack])
    assert len(stack) == scan.n, f"{len(stack)} label maps for {scan.n} slices"
    return stack.astype(np.uint8)


def smooth(v, sigma):
    k = np.exp(-0.5 * (np.arange(-3 * sigma, 3 * sigma + 1) / sigma) ** 2)
    k /= k.sum()
    return np.convolve(np.pad(v, 3 * sigma, mode="edge"), k, "valid")


def centers(lab, k):
    c = np.full(len(lab), np.nan)
    for j, m in enumerate(lab):
        xs = np.nonzero(m == k)[1]
        if len(xs):
            c[j] = xs.mean()
    return c


def cut_path(lab):
    """Column of the cut per slice: the FDP's center, else the distal / middle / proximal bone's, smoothed."""
    path = centers(lab, 4)
    for k in (3, 2, 1):
        path = np.where(np.isnan(path), centers(lab, k), path)
    good = ~np.isnan(path)
    path = np.interp(np.arange(len(lab)), np.flatnonzero(good), path[good])
    return smooth(path, SMOOTH_SLICES)


def resample(prof, mm, xs, out_h):
    """prof [rows, slices] at positions mm -> [out_h, len(xs)]: linear along x, area-averaged in depth."""
    order = np.argsort(mm)
    mm, prof = mm[order], prof[:, order]
    wide = np.stack([np.interp(xs, mm, row) for row in prof])
    return cv2.resize(wide.astype(np.float32), (len(xs), out_h), interpolation=cv2.INTER_AREA)


def band_mean(stack, cols, r0, r1):
    W = stack.shape[2]
    out = []
    for j, c in enumerate(cols):
        a, b = max(0, int(round(c)) - BAND), min(W, int(round(c)) + BAND + 1)
        out.append(stack[j, r0:r1, a:b].astype(np.float32).mean(1))
    return np.stack(out, 1)


def tone(img):
    """Calm, readable gray: light speckle smoothing, percentile stretch, a little gamma, a light unsharp mask."""
    img = cv2.GaussianBlur(img, (0, 0), sigmaX=1.6, sigmaY=0.7)
    lo, hi = np.percentile(img, 1.0), np.percentile(img, 99.7)
    v = np.clip((img - lo) / (hi - lo), 0, 1) ** 0.9
    blur = cv2.GaussianBlur(v, (0, 0), 2.0)
    v = np.clip(v + 0.25 * (v - blur), 0, 1)
    return (v * 255 + 0.5).astype(np.uint8)


def polygons(frac, length, d0, d1, eps_px=0.9):
    """Outline at one half of the share map [h, w] -> list of polygons [[x_mm, y_mm], ...]."""
    h, w = frac.shape
    # the masks change by whole pixels from one slice to the next: smooth over about one slice spacing along
    # the finger (and a little in depth) so the outline reads as the shape, not as stair-steps
    sx = w / length * 0.17
    frac = cv2.GaussianBlur(frac, (0, 0), sigmaX=sx, sigmaY=1.2)
    big = cv2.resize(frac, (w * 2, h * 2), interpolation=cv2.INTER_LINEAR)
    m = (big > 0.5).astype(np.uint8)
    contours, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in contours:
        if cv2.contourArea(c) < 12:
            continue
        c = c[:, 0, :].astype(np.float32)
        if len(c) > 12:   # round off the steps left between slices: circular moving average along the outline
            n = 9
            pad = np.vstack([c[-n:], c, c[:n]])
            kernel = np.ones(2 * n + 1, np.float32) / (2 * n + 1)
            c = np.stack([np.convolve(pad[:, q], kernel, "valid") for q in (0, 1)], 1).astype(np.float32)
        c = cv2.approxPolyDP(c.reshape(-1, 1, 2), eps_px * 2, True)[:, 0, :].astype(float) / 2
        xs = c[:, 0] / w * length
        ys = d0 + c[:, 1] / h * (d1 - d0)
        out.append([[round(float(x), 2), round(float(y), 2)] for x, y in zip(xs, ys)])
    return out


def strips(lab, mm, px, ids=None):
    length = float(mm[-1])
    samples = np.arange(int(np.floor(length / PROFILE_STEP_MM)) + 1) * PROFILE_STEP_MM
    s = {}
    for key, k in (ids or {key: k for k, key in enumerate(dd.STRUCT_KEYS, start=1)}).items():
        area = (lab == k).reshape(len(lab), -1).sum(1) * px * px
        on = np.flatnonzero(area > 0)
        if not len(on):
            continue
        runs, start = [], on[0]
        for a, b in zip(on[:-1], on[1:]):
            if b != a + 1:
                runs.append([round(float(mm[start]), 2), round(float(mm[a]), 2)])
                start = b
        runs.append([round(float(mm[start]), 2), round(float(mm[on[-1]]), 2)])
        prof = []
        for c in samples:
            near = np.flatnonzero((mm >= c - PROFILE_STEP_MM / 2) & (mm < c + PROFILE_STEP_MM / 2))
            prof.append(float(area[near].mean()) if len(near) else np.nan)
        prof = np.array(prof)
        good = ~np.isnan(prof)
        prof = np.interp(np.arange(len(prof)), np.flatnonzero(good), prof[good])
        s[key] = {"from": round(float(mm[on[0]]), 2), "to": round(float(mm[on[-1]]), 2), "runs": runs,
                  "profile": [round(float(v), 2) for v in prof]}
    return s


def build(scan_id, key, name, labels_path=None, compare_dir=None):
    scan = dd.load_scan(scan_id)
    lab_all = load_label_stack(labels_path, scan) if labels_path else scan.labels
    if lab_all is None:
        sys.exit(f"{scan_id} has no hand-made masks: pass --labels")
    raw_all = lab_all                                   # the lab's values, for the plates and the unsure stretches
    lab_all = np.where(raw_all == 6, 4, np.where(raw_all == 7, 5, raw_all))
    lab_all = np.where((lab_all >= 8) & (lab_all <= 10), 0, lab_all).astype(np.uint8)
    has =(lab_all.reshape(scan.n, -1) > 0).any(1)
    idx = np.flatnonzero(has)
    L = np.arange(idx[0], idx[-1] + 1)
    pos = scan.positions[L]
    mm = np.abs(pos - pos[0])
    # knuckle end left: if the distal bone comes before the proximal one, flip the scan
    first = {k: np.flatnonzero((lab_all[L] == k).reshape(len(L), -1).any(1)) for k in (1, 3)}
    if len(first[1]) and len(first[3]) and first[3][0] < first[1][0]:
        L = L[::-1]
        mm = np.abs(scan.positions[L] - scan.positions[L][0])
    imgs, lab = scan.images[L], lab_all[L]
    px = scan.pixel_mm
    length = float(mm[-1])
    r0, r1 = int(round(DEPTH_MM[0] / px)), min(imgs.shape[1], int(round(DEPTH_MM[1] / px)))
    d0, d1 = r0 * px, r1 * px
    out_h = int(round(WIDTH * (d1 - d0) / length))
    xs = np.linspace(0, length, WIDTH)
    path = cut_path(lab)
    picture = tone(resample(band_mean(imgs, path, r0, r1), mm, xs, out_h))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    jpg = OUT_DIR / f"{key}-lengthwise.jpg"
    Image.fromarray(picture).save(jpg, quality=90, subsampling=0, optimize=True)
    if compare_dir:
        straight = tone(resample(band_mean(imgs, np.full(len(L), np.median(path)), r0, r1), mm, xs, out_h))
        Path(compare_dir).mkdir(parents=True, exist_ok=True)
        Image.fromarray(np.vstack([picture, np.full((12, WIDTH), 255, np.uint8), straight])).save(
            Path(compare_dir) / f"{key}-follow-vs-straight.png")
    polys = {}
    for k, skey in enumerate(dd.STRUCT_KEYS, start=1):
        frac = resample(band_mean((lab == k).astype(np.uint8), path, r0, r1), mm, xs, out_h)
        p = polygons(frac, length, d0, d1)
        if p:
            polys[skey] = p
    raw = raw_all[L]
    cut = lambda m: polygons(resample(band_mean(m.astype(np.uint8), path, r0, r1), mm, xs, out_h), length, d0, d1)
    extra = {}
    if ((raw >= 6) & (raw <= 9)).any():
        for skey, v in (("dip", 8), ("pip", 9)):
            p = cut(raw == v)
            if p:
                polys[skey] = p
        extra["polySure"] = {"fdp": cut(raw == 4), "fds": cut(raw == 5)}
        extra["polyUnsure"] = {"fdp": cut(raw == 6), "fds": cut(raw == 7)}
        extra["unsure"] = {k: v["runs"] for k, v in strips(raw, mm, px, {"fdp": 6, "fds": 7}).items()}
    data = {
        "key": key, "id": scan_id, "name": name, "lengthMm": round(length, 2),
        "depthMm": [round(d0, 2), round(d1, 2)],
        "image": f"2026-12-tendon/scene/{jpg.name}", "imageW": WIDTH, "imageH": out_h,
        "pixelMm": px, "sliceMm": round(length / (len(L) - 1), 4), "slices": int(len(L)), "firstSlice": int(L[0]),
        "sliceAt": [round(float(v), 2) for v in mm],
        "cutCol": [int(round(v)) for v in path],
        "profileStepMm": PROFILE_STEP_MM,
        "s": strips(lab, mm, px) | (strips(raw, mm, px, {"dip": 8, "pip": 9}) if extra else {}),
        "poly": polys, **extra,
    }
    line = f"sceneRegister('{key}', " + json.dumps(data, separators=(",", ":")) + ");"
    for target in (SCENE_JS, DECK):
        if not target.exists():
            continue
        text = target.read_text(encoding="utf-8")
        pat = re.compile(rf"^sceneRegister\('{re.escape(key)}', .*\);$", re.M)
        if pat.search(text):
            text = pat.sub(lambda _: line, text)
        elif "// scenes end" in text:
            text = text.replace("// scenes end", line + "\n// scenes end", 1)
        else:
            print(f"{target.name}: no scene line or '// scenes end' marker, left as it is")
            continue
        target.write_text(text, encoding="utf-8", newline="\n")
        print(f"{target.name}: scene '{key}' written ({len(line) / 1024:.1f} KB)")
    npts = {k: sum(len(q) for q in v) for k, v in polys.items()}
    print(f"{jpg.name}: {WIDTH} x {out_h} px, {jpg.stat().st_size // 1024} KB; length {length:.2f} mm, "
          f"depth {d0:.2f} to {d1:.2f} mm; polygon points {npts}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--scan", default="2026-10-24_113640")
    ap.add_argument("--key", default="ring")
    ap.add_argument("--name", default="Right ring, person C")
    ap.add_argument("--labels", help="label stack for a scan without hand-made masks")
    ap.add_argument("--compare", help="folder for a picture of the chosen cut against a straight one")
    a = ap.parse_args()
    build(a.scan, a.key, a.name, a.labels, a.compare)


if __name__ == "__main__":
    main()
