"""Pictures and numbers for s-train (one training step; what Dice and IoU are) from round 2.

    <python with numpy, OpenCV, PIL> -X utf8 demo/tendon/r2_train.py            the deck's pictures
    <python ...> -X utf8 demo/tendon/r2_train.py --pick                         per-slice FDP Dice, to choose

The right ring finger of person C (2026-10-24_113640), its current hand-made masks, and the held-out prediction
of the context recipe in the leave-one-person-out test that held out person C (runs_round2/dino_context/
loso-111): a model that never saw any finger of this person. The prediction is stored at 0.02 mm per pixel
(values 0, 1 to 5, 6 DIP plate, 7 PIP plate) and resized to the image with nearest neighbor.
Writes public/decks/2026-12-tendon/method/train-*.jpg and dice-slice.jpg, and the line `const TR_DATA = ...;`
in build/parts/s-train.js. The FDP Dice and IoU of the example: lower-confidence FDP pixels are not scored.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import deckdata as dd  # noqa: E402
from method_assets import augment_like_training, crop, gray3  # noqa: E402
from r2_intro import overlay  # noqa: E402

OUT = HERE.parents[1] / "public" / "decks" / "2026-12-tendon" / "method"
SCAN = "2026-10-24_113640"
PRED = dd.TENDON_REPO / "runs_round2" / "dino_context" / "loso-111" / f"pred_{SCAN}.npz"
SLICE = 52                     # the same slice as step 1 of s-scan; its FDP Dice is near this scan's median
PARTS = HERE / "build" / "parts"


def save(name, rgb, width):
    h, w = rgb.shape[:2]
    if w != width:
        rgb = cv2.resize(rgb, (width, round(h * width / w)), interpolation=cv2.INTER_AREA if w > width else cv2.INTER_CUBIC)
    dd.save_jpg(OUT / name, rgb, quality=90)
    print(name, rgb.shape, (OUT / name).stat().st_size // 1024, "KB")


def load_pred(hw):
    p = np.load(PRED)["pred"]
    lab = np.array([0, 1, 2, 3, 4, 5, 8, 9], np.uint8)[p]          # to the lab's values (plates 8, 9)
    return lambda i: cv2.resize(lab[i], (hw[1], hw[0]), interpolation=cv2.INTER_NEAREST)


def fdp_scores(hand, model):
    keep = hand != 6
    a, b = (hand == 4) & keep, (model == 4) & keep
    inter, sa, sb = int((a & b).sum()), int(a.sum()), int(b.sum())
    return a, b, inter, sa, sb


def pick(scan, pred):
    rows = []
    for i in scan.labeled:
        hand = scan.label(i)
        a, b, inter, sa, sb = fdp_scores(hand, pred(i))
        if sa and not (hand == 6).any():
            rows.append((i, 2 * inter / (sa + sb), sorted(set(np.unique(hand).tolist()) - {0})))
    d = np.array([r[1] for r in rows])
    print(f"FDP Dice per slice: median {np.median(d):.3f}, mean {d.mean():.3f}, {len(d)} slices")
    for i, v, vals in rows[::6]:
        print(i, f"{v:.3f}", vals)


def main():
    scan = dd.load_scan(SCAN)
    pred = load_pred(scan.images.shape[1:])
    if "--pick" in sys.argv:
        return pick(scan, pred)
    OUT.mkdir(parents=True, exist_ok=True)
    img, hand, model = scan.image(SLICE), scan.label(SLICE), pred(SLICE)
    # one training step
    save("train-slice.jpg", gray3(img), 480)
    x, (hand_c, model_c), params = augment_like_training(img, [hand, model], seed=7, pixel_mm=scan.pixel_mm)
    save("train-crop.jpg", gray3(x), 400)
    save("train-model.jpg", overlay(x, model_c), 400)
    save("train-hand.jpg", overlay(x, hand_c), 400)
    train = dict(slice=SLICE, imageSize=[img.shape[1], img.shape[0]], **params)
    # Dice and IoU of the FDP on the same slice
    a, b, inter, sa, sb = fdp_scores(hand, model)
    ys, xs = np.nonzero(a | b)
    pad = 70
    x0 = xs.min() - pad
    w = xs.max() + pad - x0
    h = round(w * 0.8)
    y0 = max(0, int((ys.min() + ys.max()) / 2 - h / 2))
    box = (int(x0), y0, int(w), h)
    save("dice-slice.jpg", gray3(crop(img, box)), 760)

    def outline(m):
        cs, _ = cv2.findContours(crop(m, box).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        c = cv2.approxPolyDP(max(cs, key=cv2.contourArea), 1.0, True)[:, 0]
        return [[round(float(px) / box[2], 4), round(float(py) / box[3], 4)] for px, py in c]

    dice = dict(slice=SLICE, structure="fdp", box=list(box), hand=sa, model=sb, overlap=inter,
                union=sa + sb - inter, dice=round(2 * inter / (sa + sb), 3), iou=round(inter / (sa + sb - inter), 3),
                check=round(dd.dice(np.where(hand == 6, 255, hand), model, "fdp"), 3),
                handOutline=outline(a), modelOutline=outline(b))
    data = {"train": train, "dice": dice}
    js = PARTS / "s-train.js"
    lines = js.read_text(encoding="utf-8").splitlines()
    lines = [("  const TR_DATA = " + json.dumps(data, separators=(",", ":")) + ";") if l.startswith("  const TR_DATA =") else l
             for l in lines]
    js.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps({k: {kk: vv for kk, vv in v.items() if "Outline" not in kk} for k, v in data.items()}))


if __name__ == "__main__":
    main()
