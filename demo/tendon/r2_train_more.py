"""More pictures for s-train (round 3 of the deck): the window cut in three stages, and one slice with
lower-confidence tendon marks.

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 demo/tendon/r2_train_more.py
    ... r2_train_more.py --find      slices of the scan that hold both lower-confidence marks

Writes public/decks/2026-12-tendon/method/
  window-cut.jpg     the window as it is cut (resized, mirrored), before any change of brightness
  window-light.jpg   after the contrast, brightness and gamma change
  window-noise.jpg   after blur and noise (the same picture as train-crop.jpg)
  unsure-NNN.jpg / unsure-NNN-plain.jpg   a slice with the sure masks and the dashed lower-confidence marks
The draws repeat method_assets.augment_like_training with seed 7, so the three windows end where train-crop.jpg
ends. Training (scripts/train_seg.augment) blurs 3 windows in 10 and adds noise to 3 in 10; the picture shows
both so the step can be seen.
"""
from __future__ import annotations

import math
import random
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import deckdata as dd  # noqa: E402
from method_assets import crop, gray3  # noqa: E402
from r2_intro import overlay  # noqa: E402

OUT = HERE.parents[1] / "public" / "decks" / "2026-12-tendon" / "method"
SCAN = "2026-10-24_113640"
SLICE = 52
UNSURE_SLICE = 84


def save(name, rgb, width):
    h, w = rgb.shape[:2]
    if w != width:
        rgb = cv2.resize(rgb, (width, round(h * width / w)), interpolation=cv2.INTER_AREA if w > width else cv2.INTER_CUBIC)
    dd.save_jpg(OUT / name, rgb, quality=90)
    print(name, rgb.shape, (OUT / name).stat().st_size // 1024, "KB")


def window_stages(img, mask, seed=7, crop_px=(640, 512), spacing_mm=0.02, pixel_mm=0.01736):
    rng = random.Random(seed)
    f = pixel_mm / spacing_mm
    x = cv2.resize(img, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
    m = cv2.resize(mask, (x.shape[1], x.shape[0]), interpolation=cv2.INTER_NEAREST)
    s = math.exp(rng.uniform(math.log(0.8), math.log(1.25)))
    x = cv2.resize(x, None, fx=s, fy=s, interpolation=cv2.INTER_LINEAR)
    m = cv2.resize(m, (x.shape[1], x.shape[0]), interpolation=cv2.INTER_NEAREST)
    if rng.random() < 0.5:
        x, m = x[:, ::-1], m[:, ::-1]
    cw, ch = crop_px
    H, W = m.shape
    fg = np.argwhere(m[::8, ::8] > 0) * 8
    cy, cx = fg[rng.randrange(len(fg))]
    y0 = int(np.clip(cy - ch // 2 + rng.randint(-ch // 4, ch // 4), 0, H - ch))
    x0 = int(np.clip(cx - cw // 2 + rng.randint(-cw // 4, cw // 4), 0, W - cw))
    x = x[y0:y0 + ch, x0:x0 + cw].astype(np.float32) / 255
    cut = x.copy()
    contrast, gain, gamma = rng.uniform(0.75, 1.3), rng.uniform(0.8, 1.2), rng.uniform(0.7, 1.4)
    x = np.clip((x - x.mean()) * contrast + x.mean() * gain, 0, 1) ** gamma
    light = x.copy()
    x = cv2.GaussianBlur(x, (0, 0), rng.uniform(0.5, 1.2))
    nrng = np.random.default_rng(seed)
    x = np.clip(x * (1 + nrng.normal(0, 0.08, x.shape).astype(np.float32)), 0, 1)
    u8 = lambda a: (a * 255).astype(np.uint8)
    return u8(cut), u8(light), u8(x)


def main():
    if "--find" in sys.argv:
        scan = dd.load_scan(SCAN)
        for i in scan.labeled:
            v = set(np.unique(scan.label(i)).tolist())
            if {6, 7} <= v:
                print(i, f"{scan.mm_of(i):.2f} mm", sorted(v), int((scan.label(i) == 6).sum()), int((scan.label(i) == 7).sum()))
        return
    scan = dd.load_scan(SCAN, slices=[SLICE, UNSURE_SLICE])
    OUT.mkdir(parents=True, exist_ok=True)
    img, hand = scan.image(SLICE), scan.label(SLICE)
    for name, a in zip(("window-cut", "window-light", "window-noise"), window_stages(img, hand, pixel_mm=scan.pixel_mm)):
        save(name + ".jpg", gray3(a), 400)
    # one slice with the lower-confidence marks: a box around every tendon pixel, ratio 1.25
    im, lb = scan.image(UNSURE_SLICE), scan.label(UNSURE_SLICE)
    ys, xs = np.nonzero(np.isin(lb, [4, 5, 6, 7]))
    pad = 90
    x0, x1 = xs.min() - pad, xs.max() + pad
    w = x1 - x0
    h = round(w / 1.25)
    y0 = int(np.clip((ys.min() + ys.max()) / 2 - h / 2, 0, im.shape[0] - h))
    box = (int(x0), y0, int(w), h)
    print("unsure box", box, f"{scan.mm_of(UNSURE_SLICE):.2f} mm")
    save(f"unsure-{UNSURE_SLICE:03d}.jpg", overlay(crop(im, box), crop(lb, box)), 520)
    save(f"unsure-{UNSURE_SLICE:03d}-plain.jpg", gray3(dd.gray(crop(im, box))) if dd.gray(crop(im, box)).ndim == 2
         else dd.gray(crop(im, box)), 520)


if __name__ == "__main__":
    main()
