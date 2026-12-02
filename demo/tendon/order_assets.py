"""Data and pictures for the ordering-rule slide (s-order) from the cached run of demo/tendon/order_run.py.

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 demo/tendon/order_assets.py [scan id] [--scene]

Reads demo/tendon/order_data/order_<scan>.json and labels_<scan>.npz (the app's model on a scan it never saw,
on the processor), keeps the slices of the finger (the app's own crop), and writes the line
`const OR_DATA = {...};` in demo/tendon/build/parts/s-order.js. With --scene it also writes the final label maps
(bones named after the rule, finger slices only) to order_data/final_<scan>.npz and runs make_scene.py on them,
so the slide can draw this scan lengthwise.
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
DATA = HERE / "order_data"
JS = HERE / "build" / "parts" / "s-order.js"
SCAN = next((a for a in sys.argv[1:] if not a.startswith("--")), "2026-10-24_115844")
NAMES = {"2026-10-24_115844": ("little", "Left little, person C"), "2026-10-24_115721": ("ring-l", "Left ring, person C")}


def stretches(flags: np.ndarray, join_gap: int = 3) -> list[list[int]]:
    """Runs of True (indices), joining runs separated by at most join_gap False."""
    idx = np.flatnonzero(flags)
    if not len(idx):
        return []
    runs, start, last = [], idx[0], idx[0]
    for i in idx[1:]:
        if i - last > join_gap + 1:
            runs.append([int(start), int(last)])
            start = i
        last = i
    runs.append([int(start), int(last)])
    return runs


def main() -> None:
    run = json.loads((DATA / f"order_{SCAN}.json").read_text())
    first, last = run["finger_first"], run["finger_last"]
    sl = run["slices"][first:last + 1]
    pos = np.array([s["mm"] for s in sl])
    mm = np.abs(pos - pos[0])
    has = np.array([s["has_bone"] for s in sl])
    before = np.array([s["before"] for s in sl])
    after = np.array([s["after"] for s in sl])
    share = np.exp(np.array([s["evidence"] for s in sl]))
    share = share / share.sum(1, keepdims=True)
    changed = has & (before != after)
    # the app names the bone pixels of every slice by the path, also where a slice has too little bone to vote
    sys.path.insert(0, "C:/Users/ASUS/Repositories/TendonSegmentation/app")
    from tendon_app.core.model.bone_order import order_bones
    ev_all = np.array([s["evidence"] for s in run["slices"]])
    hb_all = np.array([s["has_bone"] for s in run["slices"]])
    path_all = np.array(order_bones(ev_all, hb_all))
    voted = np.array([s["after"] for s in run["slices"]])
    assert (path_all[hb_all] == voted[hb_all]).all(), "recomputed path differs from the run"
    bounds = {}
    for b in (1, 2, 3):
        on = np.flatnonzero(has & (after == b))
        if len(on):
            bounds[b] = [round(float(mm[on[0]]), 2), round(float(mm[on[-1]]), 2)]
    key, name = NAMES.get(SCAN, (SCAN, SCAN))
    out = {
        "scan": SCAN, "key": key, "name": name,
        "slicesInFinger": len(sl), "firstSlice": first, "lastSlice": last, "slicesInScan": run["slices_total"],
        "lengthMm": round(float(mm[-1]), 2),
        "mm": [round(float(v), 2) for v in mm],
        "share": [[round(float(v), 3) for v in row] if h else None for row, h in zip(share, has)],
        "before": before.tolist(), "after": after.tolist(),
        "path": path_all[first:last + 1].tolist(),
        "withBone": int(has.sum()),
        "renamed": int(changed.sum()),
        "renamedBy": {f"{b}->{a}": int(((before == b) & (after == a) & changed).sum())
                      for b in (1, 2, 3) for a in (1, 2, 3) if a != b},
        "renamedStretches": [[round(float(mm[a]), 2), round(float(mm[b]), 2), int(changed[a:b + 1].sum())]
                             for a, b in stretches(changed)],
        "afterBounds": bounds,
        "seconds": run["seconds"], "device": run["device"],
    }
    lines = JS.read_text(encoding="utf-8").splitlines()
    lines = [("  const OR_DATA = " + json.dumps(out, separators=(",", ":")) + ";") if l.startswith("  const OR_DATA =")
             else l for l in lines]
    JS.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print({k: v for k, v in out.items() if k not in ("mm", "share", "before", "after")})

    if "--scene" in sys.argv:
        names = path_all
        raw = np.load(DATA / f"labels_{SCAN}.npz")["raw"]
        final = np.zeros_like(raw)
        for i in range(first, last + 1):
            lab = raw[i].copy()
            if names[i]:
                lab[np.isin(lab, (1, 2, 3))] = names[i]
            lab[lab > 5] = 0
            final[i] = lab
        target = DATA / f"final_{SCAN}.npz"
        np.savez_compressed(target, labels=final)
        subprocess.run([sys.executable, "-X", "utf8", str(HERE / "make_scene.py"), "--scan", SCAN, "--key", key,
                        "--name", name, "--labels", str(target)], check=True)


if __name__ == "__main__":
    main()
