"""Writes the round-2 numbers of the tendon project (16 labeled scans) into the deck as one line, `const R2 = {...};`.

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 demo/tendon/fill_round2.py

It reads the tendon project (read only; TENDON_REPO overrides its path) and writes demo/tendon/build/round2.js,
which assemble.py puts into the deck after results.js. `RESULTS` (fill_deck.py) stays as it is: the 8-finger
round, kept for the "before" column. A run that is not scored yet is left out, so the script can run again later.
It checks itself: the leave-one-person-out tables must equal results/round2/summary.md at its printed precision
(run `python scripts/compare_runs.py` in the tendon project first); a mismatch stops the script.

Shape of R2. Structure keys: proximal, middle, distal, fdp, fds, dip, pip (dip, pip = the DIP and PIP volar plate).
Scores have 5 decimals so a slide rounds the real value once.

R2 = {
  made: 'YYYY-MM-DD',
  structs: [7 keys], five: [5 keys],
  people: {'110': 'A', '109': 'B', '111': 'C', '113': 'D', '114': 'E', '115': 'F'},
  totals: { scans: 16, fingers: 14, people: 6, labeledSlices, slicesPerScan: [min, max], lengthMm: [min, max],
            pixelMm: [min, max], sliceMm: [min, max], days: ['October 7', 'October 24', 'November 18'],
            scansPerDay: {day: n}, repeatFingers: 2, withStruct: {dip: 11, pip: 14, unsureFdp: 10, unsureFds: 10},
            slicesWith: {proximal: n, ..., unsureFdp: n, unsureFds: n} },
  scans: [ {                               the 16 labeled scans; order: person A..F, then index, middle, ring,
                                           little, then right before left, then scan time
    id, finger, hand, person, day, name: 'Right ring, person C',
    repeat: 0 | 1 | 2,                     1 and 2 = first and second scan of a finger scanned twice
    slices, firstSlice, lengthMm, pixelMm, sliceMm, forward, profileStepMm,       as RESULTS.fingers
    s: { proximal: {from, to, runs, slices, profile}, ..., dip: {...} or null, pip: {...} or null },
    unsure: { fdp: {runs, slices} or null, fds: {...} or null },    lower-confidence stretches of a tendon
    fdpMm3, fdsMm3,                        tendon volume of the hand-made masks (sure pixels only)
    testFold: {person: 'A', balanced: 1},  the fold that holds this scan out in each test
    dice: {base: 0.xxx, context: 0.xxx}    mean Dice of the five structures when held out (person folds)
  }, ... ],
  folds: { person: [{name: 'A', test: [ids]} x 6], balanced: [{name: 1, test: [ids]} x 4] },
  runOrder: ['base', 'context', 'resenc', 'nnf'],
  runs: { base: {
      label, what, folder,
      person: {                            leave one person out; null when not scored
        scans: 16,
        dice, iou, precision, recall, unordered, cut:   {7 keys, mean5, mean7}  (cut: null for the 3D networks)
        surfaceMm, volumeError: {7 keys, mean5},
        anyBone, anyTendon,
        perScan: {id: mean of five}, perPerson: {'A': ...}, perScanFds: {id: FDS Dice},
        se5: standard error of the mean of five over the scans
      },
      balanced: {... same; scans may be under 16 while a network is still training}
    }, context, resenc, nnf, n4, n8, fingers, fine },
  pairs: { '<run>-<other>': { person: {scans, change, se, better, iou}, balanced: {...} } },
           mean of five of <run> minus <other> on the scans both have; iou = the same for the IoU
  curve: { person: [{scans: '4', dice: {...}, iou: {...}}, {'8'}, {'11 to 14'}], balanced: [... '12'], pooled: [...] },
  recall: { base: {rows: [{shift, dice, iou, precision, recall}], picked: {...}}, context: {...},
            groups: {context: {bones: {zero: [dice, iou], picked: [dice, iou]}, FDP, FDS, ...}} },
  tried: [ {key, what, dice, iou, changeDice, note} ],     what was tried on top of `context` (person folds)
  plateRule: { context: {...}, nnf: {...}, base: {...}, resenc: {...} }: the post-processing that uses the plates
      (scripts/plate_rules_trial2.py in the tendon project; person folds, 16 scans), per run:
      before, plates, after: {7 keys, mean5, mean7: [Dice, IoU]}   the saved masks (bone-ordering rule only);
                                           + plates kept once and named by order; + bone switches held to the plates
      better, worse, same: scans whose mean of five rises, falls, stays;  largestGain, largestLoss
      scans: [{id, before, after (mean of five Dice), plateEnds: {pip, dip} mm, switchBefore: [pip, dip] mm or null,
               switchAfter: {pip, dip} mm, slices: {mm: [...], boneBefore: [...], boneAfter: [...], plateBefore: [...],
               plateAfter: [...]}}]       per slice: 0 none, bones 1 2 3, plates 'dip' / 'pip'; mm from the scan's start
                                           (slices: only for context and nnf, and only for scans the rule changes; else null)
  review: the first review that came back from the lab (scripts/review_analysis.py in the tendon project), or {}:
      { file, listed: slices in the review set, groups, decided, approved, notSure,
        startedFromAi, startedFromMask: approved slices by the side the reviewer picked,
        untouched, lightlyCorrected, clearlyCorrected, mostlyRedrawn: approved slices by how much she changed the
            mask she picked (match of the approved mask with it: 1.00, 0.90 to 1.00, 0.60 to 0.90, under 0.60),
        aiCorrected: approved slices that started from the AI's mask and were clearly corrected or mostly redrawn,
        approvedVsMask, approvedVsAi, maskVsAi: mean match level over the approved slices }
  errors: { base: {...}, context: {
      says: {proximal: {background: 32, proximal: 68, ...}},       % of a mask's pixels by the model's name
      wrong: {proximal: {missedBackground, missedOtherName, extraBackground, extraOtherStructure}},   % of wrong pixels
      bothShow: {proximal: 0.75, ...},     Dice in slices where mask and model both show the structure
      byFinger: {index: {scans, mean5, fds, ...}}, byDay: {...},
      volumeBias: {proximal: -13, ...}     mean signed volume error, %
  } }
}
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import os
import re
import sys
from pathlib import Path
from statistics import mean as _mean, pstdev

import numpy as np
from PIL import Image

TENDON_REPO = Path(os.environ.get("TENDON_REPO", "C:/Users/ASUS/Repositories/TendonSegmentation"))
HERE = Path(__file__).resolve().parent
TARGET = HERE / "build" / "round2.js"
RUNS_DIR = TENDON_REPO / "runs_round2"

KEYS = ["proximal", "middle", "distal", "fdp", "fds", "dip", "pip"]
NAMES = ["proximal phalanx", "middle phalanx", "distal phalanx", "FDP", "FDS", "DIP volar plate", "PIP volar plate"]
LAB_ID = {"proximal": 1, "middle": 2, "distal": 3, "fdp": 4, "fds": 5, "dip": 8, "pip": 9}   # configs/label_schema.json
UNSURE_ID = {"fdp": 6, "fds": 7}
PERSON = {"110": "A", "109": "B", "111": "C", "113": "D", "114": "E", "115": "F"}
FINGER_ORDER = ["index", "middle", "ring", "little"]
PROFILE_STEP_MM = 0.5
ND = 5
RUNS = {  # key: (folder in runs_round2, label, what it is)
    "base": ("dino_base", "Base", "DINOv3, one slice with its two neighbors"),
    "context": ("dino_context", "Context", "DINOv3 that also sees far along the finger and knows where the slice is"),
    "resenc": ("nnunet_resenc", "nnU-Net ResEnc-L", "a 3D network trained from scratch"),
    "nnf": ("nnfound_cnn", "nnFoundation CNN", "the same 3D network, started from pretrained weights"),
    "n4": ("dino_base_n4", "Base, 4 scans", "Base trained on 4 scans"),
    "n8": ("dino_base_n8", "Base, 8 scans", "Base trained on 8 scans"),
    "fingers": ("dino_context_fingers", "Context, fingers drawn equally", "every kind of finger drawn equally often"),
    "fine": ("dino_context_fine", "Context, finer head", "outlines decided at half the picture's size"),
}
TESTS = {"person": "loso-", "balanced": "bal4-"}
SUMMARY_TITLE = "Leave one person out"


def r(x, nd=ND):
    if x is None:
        return None
    v = round(float(x), nd)
    return int(v) if v == int(v) else v


def mean(v):
    v = [x for x in v if x is not None]
    return _mean(v) if v else None


def day_name(scan_id):
    d = dt.date.fromisoformat(scan_id[:10])
    return f"{d.strftime('%B')} {d.day}"


def slab_thickness(positions_mm, is_used, slice_mm):
    sys.path.insert(0, str(TENDON_REPO / "app"))
    from tendon_app.core.measure import slab_thickness as app_slab
    return app_slab(positions_mm, is_used, slice_mm, 2.5)


# ---------------------------------------------------------------- scans
def runs_of(on, travel):
    out, start = [], on[0]
    for a, b in zip(on[:-1], on[1:]):
        if b != a + 1:
            out.append((start, a))
            start = b
    out.append((start, on[-1]))
    return sorted([sorted([r(travel[p], 2), r(travel[q], 2)]) for p, q in out])


def scan_record(row):
    sid = row["scan_id"]
    d = TENDON_REPO / "data" / "scans" / sid
    meta = json.loads((d / "meta.json").read_text())
    labs = [np.array(Image.open(f)) for f in sorted((d / "labels").glob("*.png"))]
    area = np.array([np.bincount(lab.ravel(), minlength=256)[:11] for lab in labs])        # [slice, lab id]
    has = (area[:, 1:10] > 0).any(1)
    idx = np.flatnonzero(has)
    lo, hi = idx[0], idx[-1]
    rows = list(csv.DictReader((d / "slices.csv").open()))
    pos = np.array([float(q["position_mm"]) for q in rows])
    valid = np.array([q["position_valid"] == "True" for q in rows])
    assert len(pos) == len(labs), sid
    px, slice_mm = float(meta["pixel_mm"]), float(meta["slice_mm"])
    forward = np.flatnonzero(area[:, 1])[0] < np.flatnonzero(area[:, 3])[0]
    travel = np.abs(pos - pos[lo]) if forward else np.abs(pos - pos[hi])
    length = abs(pos[hi] - pos[lo])
    finger, hand = meta["finger"].split("-", 1)[1], meta["hand"]
    person = PERSON[str(meta["subject"])]
    rec = {"id": sid, "finger": finger, "hand": hand, "person": person, "day": day_name(sid),
           "name": f"{hand.capitalize()} {finger}, person {person}", "repeat": 0, "slices": int(hi - lo + 1),
           "firstSlice": int(lo), "lengthMm": r(length, 2), "pixelMm": px, "sliceMm": r(length / (hi - lo), 4),
           "forward": bool(forward), "profileStepMm": PROFILE_STEP_MM}
    samples = np.arange(int(np.floor(length / PROFILE_STEP_MM)) + 1) * PROFILE_STEP_MM
    inside = (np.arange(len(pos)) >= lo) & (np.arange(len(pos)) <= hi)
    s = {}
    for key in KEYS:
        col = area[:, LAB_ID[key]]
        on = np.flatnonzero(col > 0)
        if not len(on):
            s[key] = None
            continue
        mm2, prof = col * px * px, []
        for c in samples:
            near = np.flatnonzero((travel >= c - PROFILE_STEP_MM / 2) & (travel < c + PROFILE_STEP_MM / 2) & inside)
            prof.append(float(mm2[near].mean()) if len(near) else np.nan)
        v = np.array(prof)
        if np.isnan(v).any():
            good = np.flatnonzero(~np.isnan(v))
            v = np.interp(np.arange(len(v)), good, v[good])
        a, b = sorted((travel[on[0]], travel[on[-1]]))
        s[key] = {"from": r(a, 2), "to": r(b, 2), "runs": runs_of(on, travel), "slices": int(len(on)),
                  "profile": [r(q, 2) for q in v]}
    rec["s"] = s
    rec["unsure"] = {}
    for key, lab_id in UNSURE_ID.items():
        on = np.flatnonzero(area[:, lab_id] > 0)
        rec["unsure"][key] = {"runs": runs_of(on, travel), "slices": int(len(on))} if len(on) else None
    thickness = slab_thickness(pos, valid, slice_mm)
    rec["fdpMm3"] = r((area[:, 4] * thickness).sum() * px * px, 2)
    rec["fdsMm3"] = r((area[:, 5] * thickness).sum() * px * px, 2)
    rec["_subject"], rec["_slicesWith"] = str(meta["subject"]), {k: int((area[:, i] > 0).sum()) for k, i in
                                                              {**LAB_ID, "unsureFdp": 6, "unsureFds": 7}.items()}
    return rec


# ---------------------------------------------------------------- runs
def load(folder, prefix):
    """scan -> record of heldout_metrics.json with '3d' from metrics3d.json, from the folds named prefix*."""
    scans = {}
    d = RUNS_DIR / folder
    if not d.is_dir():
        return scans
    for fold in sorted(p for p in d.iterdir() if p.is_dir() and p.name.startswith(prefix)):
        f = fold / "heldout_metrics.json"
        if not f.exists():
            continue
        m3 = {}
        if (fold / "metrics3d.json").exists():
            m3 = {q["scan_id"]: q for q in json.loads((fold / "metrics3d.json").read_text())}
        for q in json.loads(f.read_text()):
            scans[q["scan_id"]] = {**q, "3d": m3.get(q["scan_id"], {})}
    return scans


def get(rec, *path):
    for p in path:
        if not isinstance(rec, dict) or p not in rec:
            return None
        rec = rec[p]
    return rec


def five(rec, metric="dice", part="ordered"):
    return mean([get(rec, part, n, metric) for n in NAMES[:5]])


def test_record(scans):
    if not scans:
        return None
    ids = sorted(scans)

    def table(*path, metric, absolute=False, seven=True):
        out = {}
        for k, name in zip(KEYS, NAMES):
            v = [get(scans[s], *path, name, metric) for s in ids]
            out[k] = mean([abs(x) if absolute and x is not None else x for x in v])
        if all(x is None for x in out.values()):
            return None
        res = {k: r(x) for k, x in out.items()}
        res["mean5"] = r(mean([out[k] for k in KEYS[:5]]))
        if seven:
            res["mean7"] = r(mean(out.values()))
        return res

    per_scan = {s: five(scans[s]) for s in ids}
    people = sorted({scans[s]["subject"] for s in ids}, key=lambda p: PERSON[p])
    vals = list(per_scan.values())
    return {"scans": len(ids),
            "dice": table("ordered", metric="dice"), "iou": table("ordered", metric="iou"),
            "precision": table("ordered", metric="precision"), "recall": table("ordered", metric="recall"),
            "unordered": table("unordered", metric="dice"), "unorderedIou": table("unordered", metric="iou"),
            "cut": table("cut", "ordered", metric="dice"),
            "surfaceMm": table("3d", "whole", metric="surface_mm", seven=False),
            "volumeError": table("3d", "whole", metric="volume_error", absolute=True, seven=False),
            "anyBone": r(mean([get(scans[s], "ordered", "any bone", "dice") for s in ids])),
            "anyTendon": r(mean([get(scans[s], "ordered", "any tendon", "dice") for s in ids])),
            "perScan": {s: r(v) for s, v in per_scan.items()},
            "perScanIou": {s: r(five(scans[s], "iou")) for s in ids},
            "perScanFds": {s: r(get(scans[s], "ordered", "FDS", "dice")) for s in ids},
            "perPerson": {PERSON[p]: r(mean([per_scan[s] for s in ids if scans[s]["subject"] == p])) for p in people},
            "se5": r(pstdev(vals) * (len(vals) / (len(vals) - 1)) ** 0.5 / len(vals) ** 0.5, 4) if len(vals) > 1 else None}


def pair(a, b):
    """mean of five of a minus b on the scans both have."""
    both = sorted(set(a) & set(b))
    if not both:
        return None
    d = [five(a[s]) - five(b[s]) for s in both]
    di = [five(a[s], "iou") - five(b[s], "iou") for s in both]
    n = len(d)
    se = (sum((x - _mean(d)) ** 2 for x in d) / (n - 1)) ** 0.5 / n ** 0.5 if n > 1 else None
    return {"scans": n, "change": r(_mean(d), 4), "se": r(se, 4), "better": sum(x > 0 for x in d), "iou": r(_mean(di), 4)}


# ---------------------------------------------------------------- the tendon project's own tables
def md_tables(path):
    """[(headings from # to ###, header cells, rows)] of every table in a markdown file."""
    heads, out, cur = {}, [], None
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r"(#+) (.*)", line)
        if m:
            heads = {k: v for k, v in heads.items() if k < len(m.group(1))}
            heads[len(m.group(1))] = m.group(2).strip()
            cur = None
        elif line.startswith("|"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if set(line) <= set("|-: "):
                continue
            if cur is None:
                cur = (tuple(heads[k] for k in sorted(heads)), cells, [])
                out.append(cur)
            else:
                cur[2].append(cells)
        elif not line.strip():
            cur = None if cur is not None and cur[2] else cur
    return out


def num(cell):
    m = re.search(r"[-+]?[0-9.]+", cell)
    return float(m.group()) if m else None


def check_against_summary(runs):
    path = TENDON_REPO / "results" / "round2" / "summary.md"
    section = path.read_text(encoding="utf-8").split(f"# {SUMMARY_TITLE}", 1)[1].split("\n# ", 1)[0]
    over = int(re.search(r"Means are over the (\d+) scans", section).group(1))
    if over != 16:                       # its means are over the scans every run has: not comparable until all have 16
        return 0, [], [f"everything: summary.md averages over {over} scans"]
    tables = [t for t in md_tables(path) if t[0][0] == SUMMARY_TITLE]
    title = {"Dice per structure, whole scans, ordering rule applied": "dice",
             "IoU per structure, whole scans, ordering rule applied": "iou",
             "Precision: the share of the model's pixels that are right": "precision",
             "Recall: the share of the mask's pixels the model finds": "recall",
             "Before the ordering rule": "unordered",
             "Cut scans, 10 mm off the start and 4 mm off the end (DINOv3 runs only)": "cut",
             "3D: mean distance between predicted and hand-made surface, mm": "surfaceMm",
             "3D: volume error as a share of the true volume, sign dropped": "volumeError"}
    by_folder = {v[0]: k for k, v in RUNS.items()}
    checked, problems, skipped = 0, [], set()
    for heads, header, rows in tables:
        part = title.get(heads[-1])
        if not part:
            continue
        for row in rows:
            key = by_folder.get(row[0])
            rec = runs.get(key, {}).get("person") if key else None
            if not rec or rec["scans"] != 16:
                skipped.add(row[0])
                continue
            cols = KEYS + (["mean5", "mean7"] if "mean of seven" in header else ["mean5"])
            for col, cell in zip(cols, row[1:]):
                mine = rec[part][col] if rec[part] else None
                if cell == "-" and mine is None:
                    continue
                checked += 1
                if mine is None or abs(mine - float(cell)) > 0.000501:
                    problems.append(f"{heads[-1]} / {row[0]} / {col}: printed {cell}, mine {mine}")
    return checked, problems, sorted(skipped)


def recall_tables():
    path = TENDON_REPO / "results" / "recall_test" / "loso.md"
    out, groups = {}, {}
    for heads, header, rows in md_tables(path):
        run = next((k for k, v in RUNS.items() if any(h.startswith(v[0] + ":") for h in heads)), None)
        if run is None:
            continue
        if header[0] == "Shift":
            rs = [{"shift": num(q[0]), "dice": num(q[1]), "iou": num(q[2]), "precision": num(q[3]), "recall": num(q[4])}
                  for q in rows if not q[0].startswith("picked")]
            p = next(q for q in rows if q[0].startswith("picked"))
            out[run] = {"rows": rs, "picked": {"dice": num(p[1]), "iou": num(p[2]), "precision": num(p[3]), "recall": num(p[4])}}
        elif header[0] == "Group":
            zero, picked = header.index("+0.00"), len(header) - 1
            pairs = lambda cell: [float(x) for x in cell.split("/")]
            groups[run] = {q[0]: {"zero": pairs(q[zero]), "picked": pairs(q[picked]),
                                  "best": max((pairs(c) for c in q[1:picked]), key=lambda v: v[0])} for q in rows}
    out["groups"] = groups
    return out


def error_tables():
    path = TENDON_REPO / "results" / "error_breakdown" / "loso.md"
    key_of = dict(zip(NAMES, KEYS))
    out = {}
    for heads, header, rows in md_tables(path):
        run = next((k for k, v in RUNS.items() if any(h.startswith(v[0] + " (") for h in heads)), None)
        if run is None:
            continue
        e = out.setdefault(run, {})
        if header[0].startswith("Mask"):
            cols = ["background"] + KEYS
            e["says"] = {key_of[q[0]]: {c: num(x) for c, x in zip(cols, q[1:])} for q in rows}
        elif header[:2] == ["Structure", "Dice"] and "Missed, called background" in header:
            e["wrong"] = {key_of[q[0]]: {"missedBackground": num(q[2]), "missedOtherName": num(q[3]),
                                         "extraBackground": num(q[4]), "extraOtherStructure": num(q[5])} for q in rows}
        elif header[0] == "Structure" and "Dice, only slices where both show it" in header:
            e["bothShow"] = {key_of[q[0]]: num(q[2]) for q in rows}
            e["allSlices"] = {key_of[q[0]]: num(q[1]) for q in rows}      # pooled over the scans, as bothShow
            e["wrongWhere"] = {key_of[q[0]]: {"both": num(q[4]), "onlyMask": num(q[5]), "onlyModel": num(q[6])} for q in rows}
        elif header[0] in ("Finger", "Scan day"):
            name = "byFinger" if header[0] == "Finger" else "byDay"
            fix = (lambda x: x.split("-", 1)[1]) if header[0] == "Finger" else (lambda x: day_name(x))
            e[name] = {fix(q[0]): {"scans": int(q[1]), "mean5": num(q[2]),
                                   **{k: num(x) for k, x in zip(KEYS, q[3:])}} for q in rows}
        elif header[0] == "Structure" and "Volume error, mean" in header:
            i = header.index("Volume error, mean")
            e["volumeBias"] = {key_of[q[0]]: num(q[i]) for q in rows}
            e["thicknessMm"] = {key_of[q[0]]: num(q[1]) for q in rows}
    return out


def plate_rule():
    """The trial's json (build/plate_rule.json, copied from the tendon project) in the deck's keys."""
    f = HERE / "build" / "plate_rule.json"
    if not f.exists():
        return {}
    src = json.loads(f.read_text(encoding="utf-8"))
    key = dict(zip(NAMES, KEYS))
    plate = {6: "dip", 7: "pip", 0: 0}
    out = {}
    for k, (folder, _, _) in RUNS.items():
        if folder not in src:
            continue
        table = src[folder]["table"]
        part = lambda name: {**{key[n]: table[name][n] for n in NAMES}, "mean5": table[name]["mean5"], "mean7": table[name]["mean7"]}
        scans = []
        for s in src[folder]["per_scan"]:
            b, a = s["before"], s["after"]
            scans.append({"id": s["scan"], "before": s["mean5"]["none"], "after": s["mean5"]["plates+joints"],
                          "beforeIou": s["iou5"]["none"], "afterIou": s["iou5"]["plates+joints"],
                          "plateEnds": {key[n]: v for n, v in s["plate_ends"].items()}, "switchBefore": s["bone_joints"],
                          "switchAfter": {key[n]: v for n, v in s["joints_after"].items()},
                          "slices": {"mm": b["mm"], "boneBefore": b["bone"], "boneAfter": a["bone"],
                                     "plateBefore": [plate[x] for x in b["plate"]], "plateAfter": [plate[x] for x in a["plate"]]}
                          if k in ("context", "nnf") and b != a else None})      # per slice only where the rule acts
        d = [s["after"] - s["before"] for s in scans]
        out[k] = {"before": part("none"), "plates": part("plates"), "after": part("plates+joints"),
                  "better": sum(x > 5e-4 for x in d), "worse": sum(x < -5e-4 for x in d),
                  "same": sum(abs(x) <= 5e-4 for x in d), "largestGain": r(max(d), 4), "largestLoss": r(min(d), 4), "scans": scans}
    return out


REVIEW_EXPORT = "tendon_review_2026-12-01"


def first_review():
    folder = TENDON_REPO / "results" / "label_review" / "analysis" / REVIEW_EXPORT
    if not (folder / "slices.csv").exists():
        return {}
    rows = list(csv.DictReader((folder / "slices.csv").open(encoding="utf-8")))
    review = json.loads((TENDON_REPO / "results" / "label_review" / "set_3_per_group" / "review.json").read_text(encoding="utf-8"))
    approved = [q for q in rows if q["state"] == "approved" and q["chosen"]]
    change = [float(q["approved_vs_chosen"]) for q in approved]
    from_ai = [q for q in approved if q["chosen"] == "ai"]
    avg = lambda key: r(mean([float(q[key]) for q in approved]), 3)
    return {"file": REVIEW_EXPORT, "listed": sum(len(p["slices"]) for p in review["places"]), "groups": len(review["places"]),
            "decided": len(rows), "approved": len(approved), "notSure": sum(q["state"] == "not sure" for q in rows),
            "startedFromAi": len(from_ai), "startedFromMask": len(approved) - len(from_ai),
            "untouched": sum(m >= 0.9995 for m in change), "lightlyCorrected": sum(0.9 <= m < 0.9995 for m in change),
            "clearlyCorrected": sum(0.6 <= m < 0.9 for m in change), "mostlyRedrawn": sum(m < 0.6 for m in change),
            "aiCorrected": sum(float(q["approved_vs_chosen"]) < 0.9 for q in from_ai),
            "approvedVsMask": avg("approved_vs_label"), "approvedVsAi": avg("approved_vs_ai"), "maskVsAi": avg("match_label_ai")}


def tried(runs, pairs, recall):
    """What was tried on top of `context`, person folds. The two post-processing rows come from tried.json
    (demo/tendon/tried_check.py recomputes them from the saved predictions) when it exists."""
    base = runs["context"]["person"]
    rows = []
    extra = HERE / "build" / "tried.json"
    if extra.exists():
        for q in json.loads(extra.read_text(encoding="utf-8"))["rows"]:
            rows.append({**q, "changeDice": r(q["dice"] - base["dice"]["mean5"], 4), "changeIou": r(q["iou"] - base["iou"]["mean5"], 4)})
    for key, what in (("fingers", "Every kind of finger drawn equally often in training"),
                      ("fine", "Outlines decided at 0.04 mm instead of 0.08 mm")):
        rec = runs.get(key, {}).get("person")
        if rec:
            p = pairs[f"{key}-context"]["person"]
            rows.append({"key": key, "what": what, "kind": "a new training", "dice": rec["dice"]["mean5"],
                         "iou": rec["iou"]["mean5"], "changeDice": p["change"], "changeIou": p["iou"], "se": p["se"]})
    if "context" in recall:
        p = recall["context"]["picked"]
        rows.append({"key": "recall", "what": "The model pushed to draw more, the amount chosen on the other folds",
                     "kind": "on the saved model", "dice": p["dice"], "iou": p["iou"], "precision": p["precision"],
                     "recall": p["recall"], "changeDice": r(p["dice"] - round(base["dice"]["mean5"], 3), 4),
                     "changeIou": r(p["iou"] - round(base["iou"]["mean5"], 3), 4)})
    return rows


# ---------------------------------------------------------------- main
def main():
    sys.path.insert(0, str(TENDON_REPO / "scripts"))
    import protocol
    reg = protocol.registry()
    scans = [scan_record(q) for q in reg]
    scans.sort(key=lambda f: ("ABCDEF".index(f["person"]), FINGER_ORDER.index(f["finger"]), f["hand"] != "right", f["id"]))
    by_finger = {}
    for f in scans:
        by_finger.setdefault((f["person"], f["hand"], f["finger"]), []).append(f)
    for group in by_finger.values():
        if len(group) > 1:
            for i, f in enumerate(group, start=1):
                f["repeat"] = i
                f["name"] = f"{f['hand'].capitalize()} {f['finger']}, person {f['person']}, scan {i}"

    folds = {"person": [], "balanced": []}
    for task in protocol.tasks("person"):
        folds["person"].append({"name": PERSON[task[5:]], "test": protocol.resolve_split(task, reg)[1]})
    folds["person"].sort(key=lambda q: q["name"])
    for task in protocol.tasks("balanced"):
        folds["balanced"].append({"name": int(task[5:]), "test": protocol.resolve_split(task, reg)[1]})
    for f in scans:
        f["testFold"] = {t: next(q["name"] for q in folds[t] if f["id"] in q["test"]) for t in folds}

    loaded = {k: {t: load(v[0], prefix) for t, prefix in TESTS.items()} for k, v in RUNS.items()}
    runs = {}
    for k, (folder, label, what) in RUNS.items():
        rec = {t: test_record(loaded[k][t]) for t in TESTS}
        if any(rec.values()):
            runs[k] = {"label": label, "what": what, "folder": folder, **rec}
    pairs = {}
    for a, b in (("context", "base"), ("resenc", "context"), ("nnf", "context"), ("nnf", "resenc"), ("resenc", "base"),
                 ("nnf", "base"), ("fingers", "context"), ("fine", "context"), ("n4", "base"), ("n8", "base"), ("n8", "n4")):
        if a in runs and b in runs:
            pairs[f"{a}-{b}"] = {t: pair(loaded[a][t], loaded[b][t]) for t in TESTS}
    for f in scans:
        f["dice"] = {k: get(runs, k, "person", "perScan", f["id"]) for k in ("base", "context")}

    def curve_point(label, recs):
        vals = [q for q in recs if q]
        keys = KEYS + ["mean5", "mean7"]
        return {"scans": label, "dice": {k: r(mean([q["dice"][k] for q in vals])) for k in keys},
                "iou": {k: r(mean([q["iou"][k] for q in vals])) for k in keys}}

    curve = {}
    if all(k in runs for k in ("n4", "n8", "base")):
        curve = {"person": [curve_point("4", [runs["n4"]["person"]]), curve_point("8", [runs["n8"]["person"]]),
                            curve_point("11 to 14", [runs["base"]["person"]])],
                 "balanced": [curve_point("4", [runs["n4"]["balanced"]]), curve_point("8", [runs["n8"]["balanced"]]),
                              curve_point("12", [runs["base"]["balanced"]])],
                 "pooled": [curve_point("4", list(runs["n4"][t] for t in TESTS)),
                            curve_point("8", list(runs["n8"][t] for t in TESTS)),
                            curve_point("11 to 14", list(runs["base"][t] for t in TESTS))]}

    recall = recall_tables()
    totals = {"scans": len(scans), "fingers": len(by_finger), "people": len({f["person"] for f in scans}),
              "labeledSlices": sum(f["slices"] for f in scans),
              "slicesPerScan": [min(f["slices"] for f in scans), max(f["slices"] for f in scans)],
              "lengthMm": [min(f["lengthMm"] for f in scans), max(f["lengthMm"] for f in scans)],
              "pixelMm": [min(f["pixelMm"] for f in scans), max(f["pixelMm"] for f in scans)],
              "sliceMm": [min(f["sliceMm"] for f in scans), max(f["sliceMm"] for f in scans)],
              "days": sorted({f["day"] for f in scans}, key=lambda d: dt.datetime.strptime(d + " 2026", "%B %d %Y")),
              "repeatFingers": sum(len(g) > 1 for g in by_finger.values()),
              "withStruct": {"dip": sum(f["s"]["dip"] is not None for f in scans),
                             "pip": sum(f["s"]["pip"] is not None for f in scans),
                             "unsureFdp": sum(f["unsure"]["fdp"] is not None for f in scans),
                             "unsureFds": sum(f["unsure"]["fds"] is not None for f in scans)},
              "slicesWith": {k: sum(f["_slicesWith"][k] for f in scans) for k in scans[0]["_slicesWith"]},
              "fingerKinds": {k: sum(f["finger"] == k for f in scans) for k in FINGER_ORDER}}
    totals["scansPerDay"] = {d: sum(f["day"] == d for f in scans) for d in totals["days"]}
    for f in scans:
        del f["_subject"], f["_slicesWith"]

    checked, problems, skipped = check_against_summary(runs)
    results = {"made": dt.date.today().isoformat(), "structs": KEYS, "five": KEYS[:5], "people": PERSON,
               "totals": totals, "scans": scans, "folds": folds,
               "runOrder": [k for k in ("base", "context", "resenc", "nnf") if k in runs], "runs": runs, "pairs": pairs,
               "curve": curve, "recall": recall, "tried": tried(runs, pairs, recall), "plateRule": plate_rule(),
               "review": first_review(), "errors": error_tables()}
    print(f"checked {checked} values against results/round2/summary.md"
          + (f"; not checked (not all 16 scans scored, or not in the table): {', '.join(skipped)}" if skipped else ""))
    for k, v in runs.items():
        print(f"  {k:8s} person: " + (f"{v['person']['scans']:2d} scans, Dice {v['person']['dice']['mean5']:.3f}, IoU "
                                       f"{v['person']['iou']['mean5']:.3f}" if v["person"] else "-")
              + "   balanced: " + (f"{v['balanced']['scans']:2d} scans, Dice {v['balanced']['dice']['mean5']:.3f}, IoU "
                                   f"{v['balanced']['iou']['mean5']:.3f}" if v["balanced"] else "-"))
    if problems:
        print("MISMATCH:\n  " + "\n  ".join(problems))
        sys.exit(1)
    line = "const R2 = " + json.dumps(results, separators=(",", ":"), ensure_ascii=False) + ";"
    TARGET.write_text("\n/* ---------------- round 2: 16 scans (written by demo/tendon/fill_round2.py; do not edit by hand) "
                      "---------------- */\n" + line + "\n", encoding="utf-8", newline="\n")
    print(f"{TARGET.name}: R2 written ({len(line) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
