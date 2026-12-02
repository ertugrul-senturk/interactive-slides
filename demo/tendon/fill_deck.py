"""Writes the measured numbers of the tendon project into the deck as one line, `const RESULTS = {...};`.

    C:/Users/ASUS/Repositories/TendonSegmentation/.venv-app/Scripts/python -X utf8 demo/tendon/fill_deck.py

Run from the slides-site root (or anywhere: paths are resolved from this file). It reads the tendon project
(read only; override its path with the environment variable TENDON_REPO) and replaces the `const RESULTS = `
line in demo/tendon/build/results.js and, when it exists, in public/decks/2026-12-tendon-segmentation.html.
It checks itself: the run tables must equal results/ladder/summary.md at its printed precision, the FDP and FDS
volume of scan 113640 must equal docs/inputs-3d-volumes-0.6.md section 5; a mismatch stops the script.

Shape of RESULTS (the API for the slides). Structure keys everywhere: proximal, middle, distal, fdp, fds
(as in struct.js). Scores of the runs (Dice, IoU, surface distance, volume error, slice change) have 5
decimals so a slide rounds the real value once; mm along the finger 2 decimals; mm per pixel and
per slice 4 to 5 decimals; areas mm² 2 decimals; volumes mm³ 2 decimals; seconds 1 decimal.

RESULTS = {
  made: 'YYYY-MM-DD',                      date the line was written
  structs: ['proximal','middle','distal','fdp','fds'],
  totals: {
    fingers: 8, people: 3, labeledSlices: 3051, scans: 12,
    slicesPerFinger: [min, max],           labeled slices of one finger (286 .. 478)
    sliceMm: [min, max],                   mean slice spacing of a finger, mm (from the real positions)
    pixelMm: [min, max],                   pixel size, mm
    lengthMm: [min, max],                  labeled stretch of a finger, mm
    days: ['October 7', 'October 24'],
    unlabeled: [{id, finger, hand, person, status, note}]   the 4 of the 12 scans without hand-made masks;
                                           status 'raw' = never labeled and never used (115721, 115844),
                                           'excluded' = rejected scan, 'in_progress' = labels exist only in Amira
  },
  fingers: [ {                             the 8 labeled fingers; order: person A, B, C; then index, middle,
                                           ring, little; then right before left
    id: '2026-10-24_113640', finger: 'ring', hand: 'right', person: 'C', day: 'October 24',
    name: 'Right ring, person C',
    slices: 399,                           labeled slices (first to last slice with any mask)
    firstSlice: 0,                         index of the first labeled slice in the scan's image folder
    lengthMm: 66.55,                       knuckle-end slice to fingertip-end slice, center to center
    pixelMm: 0.01736, sliceMm: 0.1672,     sliceMm = lengthMm / (slices - 1) (mean spacing)
    forward: true,                         the scan runs knuckle -> fingertip (true for all 8; else mm is flipped)
    profileStepMm: 0.5,                    the profiles below have one value per 0.5 mm, at 0, 0.5, 1 ... mm
    s: { proximal: {
           from: 0, to: 28.43,             mm from the start of the labeled stretch (0 = knuckle end) to the
                                           first and the last slice that shows it
           runs: [[0, 28.43]],             stretches of consecutive slices that show it, mm (a gap of one
                                           empty slice splits a run)
           slices: 171,                    slices that show it
           profile: [0.42, ...]            cross-section area in mm², mean over the slices within ±0.25 mm of
                                           each sample point (0 where it is absent); for a bone this is the
                                           area of the bright surface band that was drawn, not of the bone
         }, middle: {...}, distal: {...}, fdp: {...}, fds: {...} },
    fdpMm3: 350.68, fdsMm3: 129.28,        tendon volume of the hand-made masks: pixels x pixel² x slab (half
                                           the way to each neighbor, true positions; as the app's measure.py)
    fdpMaxMm2: 9.52,                       largest FDP cross-section, mm²
    r0: 0.758, r3: 0.753                   mean Dice of the five structures on this finger when held out,
                                           mean of the two seeds (R0 = the app's recipe)
  }, ... ],
  runOrder: ['R0','R1','R2','R3','N2d','N3d'],
  runs: { R0: {
    label: 'R0', adds: "the app's recipe",  short name and what the run adds (plain words, BRIEF section 3)
    seeds: 2,                              R0..R3: mean of two trainings (folders R0 + R0s1); nnU-Net: one
    dice:      {proximal, middle, distal, fdp, fds, mean},   whole scans, ordering rule applied; per structure
                                           the mean over the 8 held-out fingers (and seeds); mean = of the five
    unordered: {... same keys},            before the ordering rule
    cut:       {... same keys} or null,    scans cut 10 mm at the start, 4 mm at the end (null for nnU-Net)
    iou:       {... same keys},            IoU instead of Dice, ordering rule applied
    anyBone: 0.xxx, anyTendon: 0.xxx,      Dice of the three bones merged into one class, of the two tendons
    anyBoneUnordered: 0.xxx,               the same before the ordering rule
    perFinger: {'<scan id>': 0.758, ...},  mean Dice of the five structures, finger by finger
    surfaceMm: {... same keys},            3D: mean distance between predicted and hand-made surface, mm (3 dec.)
    surfaceMmCut: {...} or null,           the same on cut scans
    volumeError: {... same keys}           3D: |predicted - true volume| / true volume, mean over fingers
    sliceChange: {... same keys}           3D: how much a structure's outline changes from one slice to the
                                           next, mean of 1 - Dice between neighboring slices' masks (0 = no
                                           change; scripts/eval3d.py "wobble"), whole scans, mean over fingers
  }, R1: ..., R2: ..., R3: ..., N2d: ..., N3d: ... },
  handSliceChange: {... same keys},       the same measure for the hand-made masks (the reference: lower
                                           than this is smoother than the truth, not better)
  seedNoise: {
    largestMeanChange: 0.018,              largest change of the overall mean Dice between the two seeds of one
                                           recipe (R3)
    meanFingerChange: 0.020,               mean over R0..R3 of the mean per-finger change between seeds
    largestFingerChange: 0.105,            largest change of one finger's mean Dice between seeds (R3)
    perRun: {R0: {meanFinger, largestFinger, overall}, ...}
  },
  orderRule: { run: 'R0', before: {...dice keys}, after: {...dice keys} },   R0 before and after the rule
  volumeCheck: {
    scan: '2026-10-24_113640',
    ways: ['slices and true positions', 'voxel count on the 3D grid', 'inside the closed surface'],
    rows: [ { k: 'proximal', mm3: [95.69, 95.75, 94.54] }, ... ],   mm³, as printed in the doc
    largestDiff: 0.0139, largestDiffAt: 'fds'   largest (max - min) / max of a row (a share, not %)
  },
  paper: { ... }                           Ackerman et al. 2019, typed in PAPER below, every value checked
                                           against the PDF text when the PDF is there (see PAPER for keys)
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

import numpy as np
from PIL import Image

TENDON_REPO = Path(os.environ.get("TENDON_REPO", "C:/Users/ASUS/Repositories/TendonSegmentation"))
PAPER_PDF = Path(os.environ.get("TENDON_PAPER_PDF", "C:/Users/ASUS/Desktop/nihms-1054367.pdf"))
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
TARGETS = [HERE / "build" / "results.js", ROOT / "public" / "decks" / "2026-12-tendon-segmentation.html"]

KEYS = ["proximal", "middle", "distal", "fdp", "fds"]
NAMES = ["proximal phalanx", "middle phalanx", "distal phalanx", "FDP", "FDS"]   # as in the run files
PERSON = {"110": "A", "109": "B", "111": "C"}
FINGER_ORDER = ["index", "middle", "ring", "little"]
PROFILE_STEP_MM = 0.5
RUNS = {  # key: (folders, label, what it adds) ; plain words from BRIEF section 3
    "R0": (["R0", "R0s1"], "R0", "the app's recipe"),
    "R1": (["R1", "R1s1"], "R1", "sees far along the finger"),
    "R2": (["R2", "R2s1"], "R2", "predicts its place in each structure"),
    "R3": (["R3", "R3s1"], "R3", "told its mm and share of the scan"),
    "N2d": (["N_2d"], "nnU-Net 2D", "a standard network, trained from scratch"),
    "N3d": (["N_3d_fullres"], "nnU-Net 3D", "a standard 3D network, trained from scratch"),
}
SUMMARY_NAME = {"R0": "R0 (mean of 2 seeds)", "R1": "R1 (mean of 2 seeds)", "R2": "R2 (mean of 2 seeds)",
                "R3": "R3 (mean of 2 seeds)", "N2d": "N_2d", "N3d": "N_3d_fullres"}

# Ackerman JE, Studentsova V, Myers M, Buckley MR, Richards MS, Loiselle AE. Non-invasive ultrasound
# quantification of scar tissue volume identifies early functional changes during tendon healing.
# J Orthop Res 2019;37(11):2476-2485. Typed by hand from the author manuscript (nihms-1054367.pdf);
# `check` holds the exact text that must appear in the PDF for each value (whitespace ignored).
PAPER = {
    "cite": "Ackerman et al. 2019, J Orthop Res 37(11):2476-2485",
    "animal": "mice", "tendon": "flexor digitorum longus (FDL), hind paw", "mice": 9,
    "stv": {"days": [7, 14, 20, 28], "mm3": [0.96, 1.29, 1.55, 0.91], "pm": [0.158, 0.10, 0.19, 0.07],
            "pmNote": "the ± values as printed; the paper does not say whether they are standard deviations "
                      "or standard errors", "peakDay": 20},
    "r2Flexion": 0.70, "r2Gliding": 0.63, "r2Note": "days 14 and 28 pooled (Fig. 3B, 3C)",
    "r2FlexionDay14": 0.82, "r2GlidingDay14": 0.71, "r2FlexionDay28": 0.46, "r2GlidingDay28": 0.36,
    "histologyErrorPct": 10.8, "readerErrorPct": 15.6, "readerCvPct": 16.6,
    "iccIntra": [0.921, 0.896], "iccInter": 0.906,
    "images": 105, "spacingUm": 40, "roiMm": 4, "probeMHz": 70, "axialUm": 30, "lateralUm": 65,
    "view": "sagittal (lengthwise) B-mode images",
}
PAPER_CHECK = [
    "0.96 ± 0.158mm3", "(1.29 mm3 ± 0.10)", "(1.55 mm3 ± 0.19)", "(0.91 mm3 ± 0.07)",
    "MTP Flexion Angle (R2=0.70", "(R2=0.63, p=0.0007) (Figure 3C)", "(R2=0.82, p=0.005)", "(R2=0.71, p=0.01)",
    "(R2=0.46, p=0.09)", "(R2=0.36, p=0.15)", "10.8% error between US and histology",
    "operators’ measurements was 15.6%", "coefficient of variation was 16.6%",
    "intraobserver ICC was 0.921 for observer 1 and 0.896", "interobserver ICC was 0.906",
    "A total of 105 40μm-thick sagittal B mode images", "across the 4mm region of interest",
    "70-MHz transducer", "axial resolution of 30μm and a lateral resolution of 65μm", "(n=9)",
]


# ---------------------------------------------------------------- helpers
# Scores of the runs keep five decimals, so a slide that shows two or three rounds the real value once
# (0.43496 is 0.43, not 0.435 and then 0.44). The check against summary.md compares them at three.
ND = 5


def r(x, nd):
    if x is None:
        return None
    v = round(float(x), nd)
    return int(v) if v == int(v) else v


def mean(v):
    v = [x for x in v if x is not None]
    return sum(v) / len(v) if v else None


def slab_thickness(positions_mm, is_used, slice_mm, max_gap_steps=2.5):
    """The app's own function when the tendon repo is there (it needs no Qt); a copy of it otherwise."""
    try:
        sys.path.insert(0, str(TENDON_REPO / "app"))
        from tendon_app.core.measure import slab_thickness as app_slab
        return app_slab(positions_mm, is_used, slice_mm, max_gap_steps)
    except Exception:  # pragma: no cover - same code as measure.py (0.7)
        positions_mm = np.asarray(positions_mm, float)
        is_used = np.asarray(is_used, bool) & np.isfinite(positions_mm)
        thickness = np.zeros(len(positions_mm))
        used = np.flatnonzero(is_used)
        if len(used) <= 1:
            thickness[used] = slice_mm
            return thickness
        distance = np.abs(np.diff(positions_mm[used]))
        joined = distance <= max_gap_steps * slice_mm
        half = np.where(joined, distance / 2.0, 0.0)
        prev_, next_ = np.concatenate([[0.0], half]), np.concatenate([half, [0.0]])
        has_p, has_n = np.concatenate([[False], joined]), np.concatenate([joined, [False]])
        prev_ = np.where(~has_p & has_n, next_, prev_)
        next_ = np.where(~has_n & has_p, prev_, next_)
        thickness[used] = np.where(~has_p & ~has_n, slice_mm, prev_ + next_)
        return thickness


def day_name(scan_id):
    d = dt.date.fromisoformat(scan_id[:10])
    return f"{d.strftime('%B')} {d.day}"


# ---------------------------------------------------------------- fingers
def finger_record(row):
    sid = row["scan_id"]
    d = TENDON_REPO / "data" / "scans" / sid
    meta = json.loads((d / "meta.json").read_text())
    files = sorted((d / "labels").glob("*.png"))
    labs = [np.array(Image.open(f)) for f in files]
    area = np.array([[int((lab == k).sum()) for k in range(6)] for lab in labs])   # [slice, id]
    has = (area[:, 1:] > 0).any(1)
    idx = np.flatnonzero(has)
    lo, hi = idx[0], idx[-1]
    rows = list(csv.DictReader((d / "slices.csv").open()))
    pos = np.array([float(q["position_mm"]) for q in rows])
    valid = np.array([q["position_valid"] == "True" for q in rows])
    assert len(pos) == len(labs), sid
    px = float(meta["pixel_mm"])
    slice_mm = float(meta["slice_mm"])
    # Knuckle end: the proximal bone is drawn before the distal one in every scan so far; if a scan ever runs
    # the other way, its mm axis is flipped so that 0 is still the knuckle end.
    first_prox, first_dist = np.flatnonzero(area[:, 1])[0], np.flatnonzero(area[:, 3])[0]
    forward = first_prox < first_dist
    travel = np.abs(pos - pos[lo]) if forward else np.abs(pos - pos[hi])
    length = abs(pos[hi] - pos[lo])
    finger = meta["finger"].split("-", 1)[1]
    hand = meta["hand"]
    person = PERSON[str(meta["subject"])]
    rec = {"id": sid, "finger": finger, "hand": hand, "person": person, "day": day_name(sid),
           "name": f"{hand.capitalize()} {finger}, person {person}", "slices": int(hi - lo + 1),
           "firstSlice": int(lo), "lengthMm": r(length, 2), "pixelMm": px,
           "sliceMm": r(length / (hi - lo), 4), "forward": bool(forward), "profileStepMm": PROFILE_STEP_MM}
    n_samples = int(np.floor(length / PROFILE_STEP_MM)) + 1
    samples = np.arange(n_samples) * PROFILE_STEP_MM
    s = {}
    for k, key in enumerate(KEYS, start=1):
        on = np.flatnonzero(area[:, k] > 0)
        runs, start = [], on[0]
        for a, b in zip(on[:-1], on[1:]):
            if b != a + 1:
                runs.append((start, a))
                start = b
        runs.append((start, on[-1]))
        mm2 = area[:, k] * px * px
        prof = []
        for c in samples:
            near = np.flatnonzero((travel >= c - PROFILE_STEP_MM / 2) & (travel < c + PROFILE_STEP_MM / 2)
                                  & (np.arange(len(pos)) >= lo) & (np.arange(len(pos)) <= hi))
            prof.append(r(mm2[near].mean(), 2) if len(near) else None)
        prof = interp_none(prof)
        a, b = sorted((travel[on[0]], travel[on[-1]]))
        s[key] = {"from": r(a, 2), "to": r(b, 2),
                  "runs": sorted([sorted([r(travel[p], 2), r(travel[q], 2)]) for p, q in runs]),
                  "slices": int(len(on)), "profile": prof}
    rec["s"] = s
    thickness = slab_thickness(pos, valid, slice_mm)
    rec["fdpMm3"] = r((area[:, 4] * thickness).sum() * px * px, 2)
    rec["fdsMm3"] = r((area[:, 5] * thickness).sum() * px * px, 2)
    rec["fdpMaxMm2"] = r(area[:, 4].max() * px * px, 2)
    return rec


def interp_none(prof):
    v = np.array([np.nan if q is None else q for q in prof], float)
    if np.isnan(v).any():
        good = np.flatnonzero(~np.isnan(v))
        v = np.interp(np.arange(len(v)), good, v[good])
    return [r(q, 2) for q in v]


# ---------------------------------------------------------------- runs
def load_exp(folder):
    """scan -> record of heldout_metrics.json with '3d' from metrics3d.json (as compare_ladder.load)."""
    scans = {}
    for fold in sorted(p for p in (TENDON_REPO / "runs_ladder" / folder).iterdir() if p.is_dir()):
        f = fold / "heldout_metrics.json"
        if not f.exists():
            continue
        m3 = {}
        if (fold / "metrics3d.json").exists():
            m3 = {q["scan_id"]: q for q in json.loads((fold / "metrics3d.json").read_text())}
        for q in json.loads(f.read_text()):
            q["3d"] = m3.get(q["scan_id"], {})
            scans[q["scan_id"]] = q
    return scans


def get(rec, *path):
    for p in path:
        if not isinstance(rec, dict) or p not in rec:
            return None
        rec = rec[p]
    return rec


def run_record(key, fingers):
    folders, label, adds = RUNS[key]
    seeds = [load_exp(f) for f in folders]
    ids = [f["id"] for f in fingers]
    assert all(all(s in seed for s in ids) for seed in seeds), key

    def per_finger(*path):   # value of one finger = mean over seeds
        return {s: mean([get(seed[s], *path) for seed in seeds]) for s in ids}

    def table(part, metric, top=None, absolute=False, nd=ND):
        out = {}
        for k, name in zip(KEYS, NAMES):
            path = ([top] if top else []) + [part, name, metric]
            v = per_finger(*path)
            if absolute:
                v = {s: (abs(x) if x is not None else None) for s, x in v.items()}
            out[k] = mean(v.values())
        if all(x is None for x in out.values()):
            return None
        out["mean"] = mean(out.values())
        return {k: r(x, nd) for k, x in out.items()}

    rec = {"label": label, "adds": adds, "seeds": len(folders),
           "dice": table("ordered", "dice"), "unordered": table("unordered", "dice"),
           "cut": table("ordered", "dice", top="cut"), "iou": table("ordered", "iou"),
           "anyBone": r(mean(per_finger("ordered", "any bone", "dice").values()), ND),
           "anyBoneUnordered": r(mean(per_finger("unordered", "any bone", "dice").values()), ND),
           "anyTendon": r(mean(per_finger("ordered", "any tendon", "dice").values()), ND)}
    rec["perFinger"] = {s: r(mean([mean([get(seed[s], "ordered", n, "dice") for n in NAMES]) for seed in seeds]), ND)
                        for s in ids}
    rec["surfaceMm"] = table("whole", "surface_mm", top="3d")
    rec["surfaceMmCut"] = table("cut", "surface_mm", top="3d")
    rec["volumeError"] = table("whole", "volume_error", top="3d", absolute=True)
    rec["sliceChange"] = table("whole", "wobble", top="3d")
    rec["_handSliceChange"] = table("whole", "wobble_true", top="3d")
    # seed noise (as compare_ladder): per finger the mean of the five structures, per seed
    if len(seeds) == 2:
        m = [[mean([get(seed[s], "ordered", n, "dice") for n in NAMES]) for seed in seeds] for s in ids]
        rec["_noise"] = {"meanFinger": mean([abs(a - b) for a, b in m]), "largestFinger": max(abs(a - b) for a, b in m),
                         "overall": abs(mean([a for a, _ in m]) - mean([b for _, b in m]))}
    return rec


# ---------------------------------------------------------------- checks against the tendon repo's own tables
def summary_tables():
    text = (TENDON_REPO / "results" / "ladder" / "summary.md").read_text(encoding="utf-8")
    tables, title = {}, None
    for line in text.splitlines():
        if line.startswith("## "):
            title = line[3:].strip()
            tables[title] = {}
        elif title and line.startswith("| ") and not line.startswith("| run |") and not line.startswith("| finger |") \
                and not line.startswith("| step |"):
            cells = [c.strip() for c in line.strip("|").split("|")]
            tables[title][cells[0] if not title.startswith("Place") else cells[0] + "/" + cells[1]] = cells[1:]
    return tables


def same(mine, printed):
    """Mine has five decimals, the table three: equal when mine rounds to the printed value (a tie may go either way)."""
    return abs(float(mine) - float(printed)) <= 0.000501


def check_against_summary(runs, fingers):
    t = summary_tables()
    problems, checked = [], 0

    def cmp(table, row, values):
        nonlocal checked
        printed = t[table].get(row)
        if printed is None:
            problems.append(f"{table}: no row {row}")
            return
        for p, v in zip(printed, values):
            if v is Ellipsis or (p == "-" and v is None):
                continue
            checked += 1
            if v is None or not same(v, p):
                problems.append(f"{table} / {row}: printed {p}, mine {v}")

    for key, rec in runs.items():
        row = SUMMARY_NAME[key]
        for table, part in [("Dice per structure, whole scans, ordering rule applied (mean over the fingers)", "dice"),
                            ("The same on cut scans (10 mm off the start, 4 mm off the end)", "cut"),
                            ("Before the ordering rule, whole scans", "unordered"),
                            ("3D: mean distance between predicted and hand-made surface, mm (whole scans)", "surfaceMm"),
                            ("3D: volume error, as a share of the true volume, sign dropped (whole scans)", "volumeError"),
                            ("3D: surface distance on cut scans, mm", "surfaceMmCut"),
                            ("3D: change of the outline from one slice to the next, predicted masks (0 = none)", "sliceChange"),
                            ("The same for the hand-made masks", "_handSliceChange")]:
            if rec[part] is None:
                if table in t and row in t[table] and any(c != "-" for c in t[table][row]):
                    problems.append(f"{table} / {row}: printed values, mine none")
                continue
            cmp(table, row, [rec[part][k] for k in KEYS + ["mean"]])
        if "_noise" in rec:
            n = rec["_noise"]
            cmp("How much the same recipe changes between two seeds (mean Dice of the five structures)", key,
                [..., n["meanFinger"], n["largestFinger"], n["overall"]])
    ft = t["Mean Dice of the five structures, finger by finger (whole scans)"]
    order = ["older"] + [SUMMARY_NAME[k] for k in runs]
    for f in fingers:
        printed = ft[f["id"]]
        for name, p in zip(order, printed):
            if name == "older":
                continue
            key = [k for k in runs if SUMMARY_NAME[k] == name][0]
            checked += 1
            if not same(runs[key]['perFinger'][f['id']], p):
                problems.append(f"per finger {f['id']} {name}: printed {p}, mine {runs[key]['perFinger'][f['id']]}")
    return checked, problems


# ---------------------------------------------------------------- volume table, paper
def volume_check():
    text = (TENDON_REPO / "docs" / "inputs-3d-volumes-0.6.md").read_text(encoding="utf-8")
    sec = text.split("## 5. Volumes", 1)[1].split("\n## ", 1)[0]
    rows = []
    name_key = dict(zip(NAMES, KEYS))
    for line in sec.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) == 4 and cells[0] in name_key:
            rows.append({"k": name_key[cells[0]], "mm3": [float(re.match(r"[0-9.]+", c).group()) for c in cells[1:]]})
    assert len(rows) == 5, rows
    diffs = [((max(q["mm3"]) - min(q["mm3"])) / max(q["mm3"]), q["k"]) for q in rows]
    d, at = max(diffs)
    scan = re.search(r"volumes of scan (\d+)", sec).group(1)
    return {"scan": "2026-10-24_" + scan, "ways": ["slices and true positions", "voxel count on the 3D grid",
                                                    "inside the closed surface"],
            "rows": rows, "largestDiff": r(d, 4), "largestDiffAt": at}


def check_paper():
    if not PAPER_PDF.exists():
        return "PDF not found; PAPER not re-checked"
    try:
        import pymupdf
    except ImportError:
        try:
            import fitz as pymupdf
        except ImportError:
            return "PyMuPDF not installed in this Python; PAPER not re-checked (run the check with the global python)"
    text = "".join(p.get_text() for p in pymupdf.open(str(PAPER_PDF)))
    flat = re.sub(r"\s+", "", text)
    missing = [c for c in PAPER_CHECK if re.sub(r"\s+", "", c) not in flat]
    if missing:
        sys.exit("paper values not found in the PDF: " + "; ".join(missing))
    return f"all {len(PAPER_CHECK)} paper values found in the PDF text"


# ---------------------------------------------------------------- main
def main():
    reg = list(csv.DictReader((TENDON_REPO / "data" / "registry.csv").open()))
    labeled = [q for q in reg if q["status"] == "complete"]
    fingers = [finger_record(q) for q in labeled]
    fingers.sort(key=lambda f: (f["person"], FINGER_ORDER.index(f["finger"]), f["hand"] != "right"))
    runs = {k: run_record(k, fingers) for k in RUNS}
    checked, problems = check_against_summary(runs, fingers)
    for f in fingers:
        f["r0"], f["r3"] = runs["R0"]["perFinger"][f["id"]], runs["R3"]["perFinger"][f["id"]]
    noise = {k: v.pop("_noise") for k, v in runs.items() if "_noise" in v}
    hand_change = {k: v.pop("_handSliceChange") for k, v in runs.items()}["R0"]
    seed_noise = {"largestMeanChange": r(max(n["overall"] for n in noise.values()), 3),
                  "meanFingerChange": r(mean([n["meanFinger"] for n in noise.values()]), 3),
                  "largestFingerChange": r(max(n["largestFinger"] for n in noise.values()), 3),
                  "perRun": {k: {q: r(v, 3) for q, v in n.items()} for k, n in noise.items()}}
    vc = volume_check()
    ring = next(f for f in fingers if f["id"] == vc["scan"])
    for k, key in (("fdp", "fdpMm3"), ("fds", "fdsMm3")):
        doc = next(q["mm3"][0] for q in vc["rows"] if q["k"] == k)
        if abs(ring[key] - doc) > 0.006:
            problems.append(f"volume {k} of {vc['scan']}: doc {doc}, mine {ring[key]}")
    unl = []
    for q in reg:
        if q["status"] != "complete":
            unl.append({"id": q["scan_id"], "finger": q["finger"].split("-", 1)[1], "hand": q["hand"],
                        "person": PERSON[q["subject"]], "status": q["status"],
                        "note": {"raw": "never labeled, never used in training",
                                 "excluded": "rejected scan",
                                 "in_progress": "labels exist only in an Amira project"}.get(q["status"], "")})
    totals = {"fingers": len(fingers), "people": len({f["person"] for f in fingers}),
              "labeledSlices": sum(f["slices"] for f in fingers), "scans": len(reg),
              "slicesPerFinger": [min(f["slices"] for f in fingers), max(f["slices"] for f in fingers)],
              "sliceMm": [min(f["sliceMm"] for f in fingers), max(f["sliceMm"] for f in fingers)],
              "pixelMm": [min(f["pixelMm"] for f in fingers), max(f["pixelMm"] for f in fingers)],
              "lengthMm": [min(f["lengthMm"] for f in fingers), max(f["lengthMm"] for f in fingers)],
              "days": sorted({f["day"] for f in fingers}, key=lambda d: (len(d), d)), "unlabeled": unl}
    paper_note = check_paper()
    results = {"made": dt.date.today().isoformat(), "structs": KEYS, "totals": totals, "fingers": fingers,
               "runOrder": list(RUNS), "runs": runs, "handSliceChange": hand_change, "seedNoise": seed_noise,
               "orderRule": {"run": "R0", "before": runs["R0"]["unordered"], "after": runs["R0"]["dice"]},
               "volumeCheck": vc, "paper": PAPER}
    line = "const RESULTS = " + json.dumps(results, separators=(",", ":"), ensure_ascii=False) + ";"
    print(f"checked {checked} values against results/ladder/summary.md; {paper_note}")
    if problems:
        print("MISMATCH:\n  " + "\n  ".join(problems))
        sys.exit(1)
    for target in TARGETS:
        if not target.exists():
            continue
        text = target.read_text(encoding="utf-8")
        lines = text.split("\n")
        hits = [i for i, q in enumerate(lines) if q.startswith("const RESULTS = ")]
        if not hits:
            print(f"{target.name}: no 'const RESULTS = ' line, left as it is")
            continue
        for i in hits:
            lines[i] = line
        target.write_text("\n".join(lines), encoding="utf-8", newline="\n")
        print(f"{target.relative_to(ROOT)}: RESULTS written ({len(line) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
