"""Clean grabs of the real Tendon Segmenter window for s-app and s-demo (no help callouts), at 2x, then JPEGs.
Scan 2026-10-24_115844 with the earlier AI draft restored (results/app_test/v3_full/exports), so no model run.
"Patient ..." is left out of the scan summary line (no subject numbers on slides); the footer drops the
"764 slices done in 0 s" that restoring a saved draft would show.
    <TendonSegmentation>/.venv-app/Scripts/python -X utf8 demo/tendon/make_app_shots.py OUTDIR            main window
    <TendonSegmentation>/.venv-app/Scripts/python -X utf8 demo/tendon/make_app_shots.py OUTDIR --model3d  3D page
    <TendonSegmentation>/.venv-app/Scripts/python -X utf8 demo/tendon/make_app_shots.py OUTDIR --review   Review mode
    python demo/tendon/make_app_shots.py OUTDIR --jpeg     writes app-window.jpg, app-3d.jpg and app-review.jpg
The main window and the 3D page use the model the app ships with (models_context, all 16 scans). The Review shot
reviews scan 123100 (person F) against the model that never saw that person (runs/context_no115).
Check tasklist first: do not run it over a running TendonSegmenter window.
"""
import csv
import os
import sys
import time
from pathlib import Path

if "--jpeg" in sys.argv:
    from PIL import Image
    src, out = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "public" / "decks" / "2026-12-tendon" / "app"
    for name, dst, w in [("window_114.png", "app-window.jpg", 1400), ("model3d.png", "app-3d.jpg", 2200),
                         ("review.png", "app-review.jpg", 1400)]:
        im = Image.open(src / name).convert("RGB")
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(out / dst, quality=90, optimize=True, progressive=True)
    sys.exit()

MODEL3D = "--model3d" in sys.argv
REVIEW = "--review" in sys.argv
if not MODEL3D:
    os.environ["QT_QPA_PLATFORM"] = "offscreen"
    os.environ.setdefault("QT_QPA_FONTDIR", "C:/Windows/Fonts")
ROOT = Path("C:/Users/ASUS/Repositories/TendonSegmentation")
APP = ROOT / "app"
sys.path.insert(0, str(APP))
OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from PySide6 import QtCore, QtGui, QtWidgets  # noqa: E402
from PySide6.QtCore import QPoint, QRect, Qt  # noqa: E402

from tendon_app import __version__  # noqa: E402
from tendon_app.core.model.result import Result  # noqa: E402
from tendon_app.core.review.slices import AI  # noqa: E402
from tendon_app.ui.style import palette  # noqa: E402
from tendon_app.ui.style.application_look import apply_application_look  # noqa: E402
from tendon_app.ui.tools import LOOK  # noqa: E402
from tendon_app.ui.window import scan_descriptions  # noqa: E402
from tendon_app.ui.window.main_window import DEFAULT_SIZE_PX, MainWindow  # noqa: E402

# no subject number on a slide: the summary line without "Patient ..."
scan_descriptions.scan_summary = lambda scan: f"{scan.n} slices, {scan.length_mm:.1f} mm"

SCAN = ROOT / "2026 works" / "2026-10-24_115844_UltrasoundScanData.zip"
REVIEW_SCAN = ROOT / "2026 works" / "2026-11-18_123100_UltrasoundScanData_complete_updated.zip"
EARLIER = ROOT / "results" / "app_test" / "v3_full" / "exports"
SCALE = 2

app = QtWidgets.QApplication(sys.argv)
apply_application_look(app)
win = MainWindow(ROOT / "runs" / "context_no115" if REVIEW else APP / "models_context", __version__)
win.session.ask_before_discarding = False
win.session.ask_what_to_open = False
if MODEL3D:
    win.setAttribute(Qt.WA_DontShowOnScreen)
win.resize(*DEFAULT_SIZE_PX)
win.show()


def wait(cond, timeout=900):
    t = time.time()
    while not cond():
        app.processEvents(QtCore.QEventLoop.AllEvents, 50)
        time.sleep(0.01)
        assert time.time() - t < timeout


def settle(n=12):
    for _ in range(n):
        app.processEvents()
        time.sleep(0.03)


def picture_of(widget):
    settle()
    pic = QtGui.QPixmap(widget.size() * SCALE)
    pic.setDevicePixelRatio(SCALE)
    pic.fill(QtGui.QColor(palette.BG))
    widget.render(pic)
    return pic


def restore_draft():
    files = sorted(next((EARLIER / "training").iterdir()).joinpath("labels").glob("*.png"))
    labels = [np.array(Image.open(f)) for f in files]
    rows = list(csv.DictReader(next((EARLIER / "amira").glob("*_slices_to_check.csv")).open()))
    result = Result(labels, np.array([float(r["confidence"]) for r in rows]), 0.0, "restored")
    result.flags = [r["check"] for r in rows]
    win.controls.set_stage("running")
    win.segmentation.take_result(result)
    settle()
    return win.session.document.crop_range()


if REVIEW:
    review = win.review_mode
    wait(lambda: win.session.model is not None)
    win.scans.open_path(str(REVIEW_SCAN))
    wait(lambda: win.session.stage in ("done", "loaded") and win.session.job is None)
    win.prompt.hide()
    win.segmentation.start_review_run()
    wait(lambda: review.is_shown() and win.session.job is None)
    # the slice where the two masks differ most, away from the scan's ends
    match = np.array([record.match if 0.25 < record.slice / win.session.scan.n < 0.85 else np.inf
                      for record in review.review.records()])
    review.go_to_slice(review.review.records()[int(np.argmin(match))].slice)
    review.choose_mask(AI)
    review.choose_tool(LOOK)
    settle(30)
    picture_of(win).save(str(OUT / "review.png"))
    print("saved review")
    win.close()
    sys.exit()

wait(lambda: win.session.model is not None)
win.scans.open_path(str(SCAN))
wait(lambda: win.session.stage in ("done", "loaded") and win.session.job is None)
settle()
win.prompt.hide()
first, last = restore_draft()
SLICE = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2].isdigit() else int(first + (last - first) * 0.3)
win.display.show_slice(SLICE)
win.tools.choose(LOOK)
settle()
win.viewer.toast.hide()
win.viewer.set_readout("")
import re
win.footer.say(re.sub(r"^\d+ slices done in [0-9.]+ s\. ", "", win.footer.status_text()))
settle()

if not MODEL3D:
    pic = picture_of(win)
    pic.save(str(OUT / f"window_{SLICE}.png"))
    print("saved window", SLICE, first, last)
else:
    import vtk
    from vtk.util.numpy_support import vtk_to_numpy
    win.top_bar.model3d_button.click()
    wait(lambda: win.session.showing_model3d and win.session.job is None and win.model3d.view is not None)
    view = win.model3d.view
    settle(30)
    view.render_widget.GetRenderWindow().Render()
    pic = picture_of(win)
    cap = vtk.vtkWindowToImageFilter()
    cap.SetInput(view.render_widget.GetRenderWindow())
    cap.SetScale(max(1, int(np.ceil(SCALE / view.devicePixelRatioF()))))
    cap.SetInputBufferTypeToRGB()
    cap.ReadFrontBufferOff()
    view.compass.hide()
    cap.Update()
    view.compass.show()
    o = cap.GetOutput()
    w, h, _ = o.GetDimensions()
    px = vtk_to_numpy(o.GetPointData().GetScalars()).reshape(h, w, 3)[::-1].copy()
    img = QtGui.QImage(px.data, w, h, 3 * w, QtGui.QImage.Format_RGB888).copy()
    corner = view.render_widget.mapTo(win, QPoint(0, 0))
    area = QRect(corner, view.render_widget.size())
    p = QtGui.QPainter(pic)
    p.setRenderHint(QtGui.QPainter.SmoothPixmapTransform)
    p.drawImage(QtCore.QRectF(area), img)
    p.end()
    pic.save(str(OUT / "model3d.png"))
    print("saved model3d")
win.close()
