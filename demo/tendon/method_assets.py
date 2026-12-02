"""Pictures for the method slides (s-model, s-train) of the tendon deck.

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 demo/tendon/method_assets.py

Writes public/decks/2026-12-tendon/method/*.jpg and method/train.json (numbers the slides show).
Everything comes from the right ring finger (2026-10-24_113640): its images, its hand-made masks, and the
held-out prediction of R0 fold 1 (the run that never saw this finger), runs_ladder/R0/1/pred_<scan>.npz.
Masks are drawn with deckdata.overlay so every slide renders masks the same way.

    ... method_assets.py --plain     only the plain twin of the s-model output picture (model-out-100-plain.jpg:
                                     the same crop and size without the masks, for the deck's mask switch);
                                     touches nothing else. Run this, not the full script: the s-train pictures
                                     are now made by r2_train.py and the full run would overwrite them.
"""
from __future__ import annotations

import json
import math
import random
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import deckdata  # noqa: E402  (shared helpers: load_scan, load_pred, overlay, dice, crop_box)

OUT = HERE.parents[1] / "public" / "decks" / "2026-12-tendon" / "method"
SCAN = "2026-10-24_113640"          # right ring finger, held out in fold 1
MODEL_SLICE = 100                   # s-model: this slice and its neighbors two slices away (0.33 mm)
MODEL_CROP = (400, 20, 700, 560)    # x, y, w, h in the image (ratio 1.25)
TRAIN_SLICE = 100                   # s-train: the same slice as s-model
DICE_SLICE = 100                    # its FDP Dice (0.85) is near the median slice of this finger (0.83)
FDP = 4
PARTS = HERE / "build" / "parts"


def save(name: str, rgb: np.ndarray, width: int) -> None:
    h, w = rgb.shape[:2]
    if w != width:
        rgb = cv2.resize(rgb, (width, round(h * width / w)), interpolation=cv2.INTER_AREA if w > width else cv2.INTER_CUBIC)
    deckdata.save_jpg(OUT / name, rgb, quality=90)
    print(name, rgb.shape, (OUT / name).stat().st_size // 1024, "KB")


def crop(a: np.ndarray, box) -> np.ndarray:
    x, y, w, h = box
    return a[y:y + h, x:x + w]


def gray3(g: np.ndarray) -> np.ndarray:
    return np.repeat(g[..., None], 3, 2)


def model_pictures(scan, pred) -> None:
    for i in (MODEL_SLICE - 2, MODEL_SLICE, MODEL_SLICE + 2):
        save(f"model-in-{i:03d}.jpg", gray3(crop(scan.image(i), MODEL_CROP)), 280)
    out = deckdata.overlay(crop(scan.image(MODEL_SLICE), MODEL_CROP), crop(pred.label(MODEL_SLICE), MODEL_CROP))
    save(f"model-out-{MODEL_SLICE:03d}.jpg", out, 376)


def augment_like_training(img: np.ndarray, masks: list[np.ndarray], seed: int, crop_px=(640, 512),
                          spacing_mm=0.02, pixel_mm=0.01736):
    """The changes augment() in scripts/train_seg.py makes, with fixed draws so the picture is reproducible.
    Done at 0.02 mm per pixel, as in training; masks go through the same geometric changes."""
    rng = random.Random(seed)
    f = pixel_mm / spacing_mm
    x = cv2.resize(img, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
    ms = [cv2.resize(m, (x.shape[1], x.shape[0]), interpolation=cv2.INTER_NEAREST) for m in masks]
    s = math.exp(rng.uniform(math.log(0.8), math.log(1.25)))
    x = cv2.resize(x, None, fx=s, fy=s, interpolation=cv2.INTER_LINEAR)
    ms = [cv2.resize(m, (x.shape[1], x.shape[0]), interpolation=cv2.INTER_NEAREST) for m in ms]
    flip = rng.random() < 0.5
    if flip:
        x, ms = x[:, ::-1], [m[:, ::-1] for m in ms]
    cw, ch = crop_px
    H, W = ms[0].shape
    fg = np.argwhere(ms[0][::8, ::8] > 0) * 8
    cy, cx = fg[rng.randrange(len(fg))]
    y0 = int(np.clip(cy - ch // 2 + rng.randint(-ch // 4, ch // 4), 0, H - ch))
    x0 = int(np.clip(cx - cw // 2 + rng.randint(-cw // 4, cw // 4), 0, W - cw))
    x = x[y0:y0 + ch, x0:x0 + cw].astype(np.float32) / 255
    ms = [m[y0:y0 + ch, x0:x0 + cw] for m in ms]
    contrast, gain, gamma = rng.uniform(0.75, 1.3), rng.uniform(0.8, 1.2), rng.uniform(0.7, 1.4)
    x = np.clip((x - x.mean()) * contrast + x.mean() * gain, 0, 1) ** gamma
    blur = rng.uniform(0.5, 1.2)
    x = cv2.GaussianBlur(x, (0, 0), blur)
    nrng = np.random.default_rng(seed)
    x = np.clip(x * (1 + nrng.normal(0, 0.08, x.shape).astype(np.float32)), 0, 1)
    # where the crop sits in the original image, in its own pixels (for the dashed box on the slide)
    k = 1 / (f * s)
    box = [x0 * k, y0 * k, cw * k, ch * k]
    if flip:
        box[0] = img.shape[1] - box[0] - box[2]
    params = dict(scale=round(s, 3), mirrored=flip, contrast=round(contrast, 3), gain=round(gain, 3),
                  gamma=round(gamma, 3), blur_sigma_px=round(blur, 2), noise_sd=0.08, box=[round(v) for v in box])
    return (x * 255).astype(np.uint8), ms, params


def train_pictures(scan, pred) -> dict:
    img, hand, model = scan.image(TRAIN_SLICE), scan.label(TRAIN_SLICE), pred.label(TRAIN_SLICE)
    save("train-slice.jpg", gray3(img), 480)
    x, (hand_c, model_c), params = augment_like_training(img, [hand, model], seed=7)
    save("train-crop.jpg", gray3(x), 400)
    save("train-model.jpg", deckdata.overlay(x, model_c), 400)
    save("train-hand.jpg", deckdata.overlay(x, hand_c), 400)
    return dict(slice=TRAIN_SLICE, imageSize=[img.shape[1], img.shape[0]], **params)


def dice_picture(scan, pred) -> dict:
    img, hand, model = scan.image(DICE_SLICE), scan.label(DICE_SLICE), pred.label(DICE_SLICE)
    a, b = hand == FDP, model == FDP
    ys, xs = np.nonzero(a | b)
    pad = 70
    x0, y0 = xs.min() - pad, ys.min() - pad
    w = xs.max() + pad - x0
    h = round(w * 0.8)
    y0 = max(0, int((ys.min() + ys.max()) / 2 - h / 2))
    box = (int(x0), y0, int(w), h)
    save("dice-slice.jpg", gray3(crop(img, box)), 760)

    def outline(m):
        cs, _ = cv2.findContours(crop(m, box).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        c = max(cs, key=cv2.contourArea)
        c = cv2.approxPolyDP(c, 1.0, True)[:, 0]
        return [[round(float(px) / box[2], 4), round(float(py) / box[3], 4)] for px, py in c]

    inter, sa, sb = int((a & b).sum()), int(a.sum()), int(b.sum())
    return dict(slice=DICE_SLICE, structure="fdp", box=list(box), hand=sa, model=sb, overlap=inter,
                dice=round(2 * inter / (sa + sb), 3), check=round(deckdata.dice(hand, model, "fdp"), 3),
                handOutline=outline(a), modelOutline=outline(b))


def plain_pictures() -> None:
    scan = deckdata.load_scan(SCAN, slices=[MODEL_SLICE])
    save(f"model-out-{MODEL_SLICE:03d}-plain.jpg", deckdata.gray(crop(scan.image(MODEL_SLICE), MODEL_CROP)), 376)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    if "--plain" in sys.argv:
        return plain_pictures()
    wanted = [MODEL_SLICE - 2, MODEL_SLICE, MODEL_SLICE + 2, TRAIN_SLICE, DICE_SLICE]
    scan = deckdata.load_scan(SCAN, slices=wanted)
    pred = deckdata.load_pred("R0", SCAN, slices=wanted)
    model_pictures(scan, pred)
    data = {"train": train_pictures(scan, pred), "dice": dice_picture(scan, pred)}
    (OUT / "method.json").write_text(json.dumps(data))
    js = PARTS / "s-train.js"
    lines = js.read_text(encoding="utf-8").splitlines()
    lines = [("  const TR_DATA = " + json.dumps(data, separators=(",", ":")) + ";") if l.startswith("  const TR_DATA =") else l
             for l in lines]
    js.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(json.dumps({k: {kk: vv for kk, vv in v.items() if "Outline" not in kk} for k, v in data.items()}))


if __name__ == "__main__":
    main()
