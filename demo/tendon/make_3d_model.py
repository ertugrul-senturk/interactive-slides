"""The 3D model of the right ring finger for s-3d (and the title slide): the app's own surfaces, reduced, plus
the real mask outlines of every 8th slice at its recorded position.

1. Surfaces from the app's reconstruction code (hand-made masks of scan 2026-10-24_113640):
     cd C:/Users/ASUS/Repositories/TendonSegmentation
     .venv-app/Scripts/python -X utf8 scripts/reconstruct_3d.py
         --input "2026 works/2026-10-24_113640_UltrasoundScanData_complete.zip" --output <recon dir>
2. This script (with TendonSegmentation's .venv-app python, which has VTK and the app's code):
     python -X utf8 demo/tendon/make_3d_model.py <recon dir>
   - reduces every structure_<k>.vtp to a few thousand triangles (VTK quadric decimation), keeping the
     coordinates in mm (quantized to 0.01 mm);
   - loads the same scan through the app's loader and takes the outline of every mask on every 8th slice, placed
     as the reconstruction places it (x = column x pixel size, y = row x pixel size, z = probe travel from the
     first slice, from the scanner's record);
   - writes public/decks/2026-12-tendon/app/finger3d.js, which sets window.TENDON_MESH = { size_mm,
     structures: [{ id, name, verts: base64 Int16 x3, tris: base64 Uint16 x3 }], outlines: [{ id, z, pts:
     base64 Int16 x2 (x, y) }] }, all in 1/100 mm from the corner of the box. A <script> tag loads it, so it also
     works when the deck is opened from disk (file://).
"""
import base64
import json
import sys
from pathlib import Path

import cv2
import numpy as np
import vtk
from vtk.util.numpy_support import vtk_to_numpy

PROJECT = Path("C:/Users/ASUS/Repositories/TendonSegmentation")
sys.path.insert(0, str(PROJECT / "app"))
from tendon_app.core.masks.scan_masks import find_mask_files, read_masks_for_scan  # noqa: E402
from tendon_app.core.scan.detect import detect_scan_files  # noqa: E402
from tendon_app.core.scan.loader import load_scan  # noqa: E402

RECON = Path(sys.argv[1])
ZIP = PROJECT / "2026 works" / "2026-10-24_113640_UltrasoundScanData_complete.zip"
OUT = Path(__file__).resolve().parents[2] / "public" / "decks" / "2026-12-tendon" / "app" / "finger3d.js"
NAMES = {1: "proximal", 2: "middle", 3: "distal", 4: "fdp", 5: "fds"}
TARGET = {1: 3000, 2: 3000, 3: 2000, 4: 4000, 5: 3000}   # triangles per structure
EVERY = 8                                                # outlines of every 8th slice (about 1.3 mm apart)


def b64(a):
    return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()


meshes = {}
for k in NAMES:
    r = vtk.vtkXMLPolyDataReader()
    r.SetFileName(str(RECON / f"structure_{k}.vtp"))
    r.Update()
    tri = vtk.vtkTriangleFilter()
    tri.SetInputData(r.GetOutput())
    tri.Update()
    n0 = tri.GetOutput().GetNumberOfCells()
    dec = vtk.vtkQuadricDecimation()
    dec.SetInputConnection(tri.GetOutputPort())
    dec.SetTargetReduction(max(0.0, 1 - TARGET[k] / n0))
    dec.VolumePreservationOn()
    dec.Update()
    clean = vtk.vtkCleanPolyData()
    clean.SetInputConnection(dec.GetOutputPort())
    clean.Update()
    m = clean.GetOutput()
    pts = vtk_to_numpy(m.GetPoints().GetData()).astype(np.float64)
    conn = vtk_to_numpy(m.GetPolys().GetConnectivityArray()).reshape(-1, 3)
    meshes[k] = (pts, conn)
    print(f"{NAMES[k]}: {n0} -> {len(conn)} triangles, {len(pts)} corners")

# the real masks, through the app's own loader (the same input the reconstruction used)
found = detect_scan_files(str(ZIP))
scan = load_scan(found, lambda s, f: None)
meta = json.loads((PROJECT / "configs" / "label_schema.json").read_text())["labels"]
labels = read_masks_for_scan(find_mask_files(found)[0], meta, scan).labels
valid = np.flatnonzero(np.asarray(scan.pos_valid, bool) & np.isfinite(scan.pos))
travel = np.abs(np.asarray(scan.pos) - scan.pos[valid[0]])
px = float(scan.pixel_mm)
print("pixel mm", px, "slices", scan.n, "travel", travel[valid[-1]])

outlines = []
for i in valid[::EVERY]:
    lab = labels[i]
    for k in NAMES:
        m = (lab == k).astype(np.uint8)
        if m.sum() < 30:
            continue
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        for c in cs:
            if cv2.contourArea(c) < 30:
                continue
            c = cv2.approxPolyDP(c, 1.5, True)[:, 0, :].astype(np.float64)
            outlines.append((k, float(travel[i]), c * px))

lo = np.min([p.min(0) for p, _ in meshes.values()], axis=0)
hi = np.max([p.max(0) for p, _ in meshes.values()], axis=0)
q = lambda v: np.round(v * 100).astype(np.int16)  # noqa: E731
structures = []
for k, (pts, conn) in meshes.items():
    structures.append(dict(id=k, name=NAMES[k], verts=b64(q(pts - lo)), tris=b64(conn.astype(np.uint16))))
outs = [dict(id=k, z=round((z - lo[2]) * 100), pts=b64(q(c - lo[:2]))) for k, z, c in outlines]
payload = dict(unit="mm/100", axes="x across the image, y depth (down), z probe travel",
               size_mm=[round(float(v), 2) for v in hi - lo], every=EVERY, pixel_mm=px,
               structures=structures, outlines=outs,
               source="app surfaces (scripts/reconstruct_3d.py) of 2026-10-24_113640, hand-made masks; "
                      "reduced with vtkQuadricDecimation; outlines of every 8th slice")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text("/* generated by demo/tendon/make_3d_model.py */\nwindow.TENDON_MESH = "
               + json.dumps(payload, separators=(",", ":")) + ";\n", encoding="utf-8")
print(OUT, OUT.stat().st_size // 1024, "KB; size mm", payload["size_mm"], "outlines", len(outs))
