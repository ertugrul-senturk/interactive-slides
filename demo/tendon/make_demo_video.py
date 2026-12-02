"""The recorded demo of the Tendon Segmenter for s-demo: the real window, driven by this script, grabbed at 2x.

The window is the app's own MainWindow, made hidden (WA_DontShowOnScreen on the native platform, so the 3D page can
start OpenGL and nothing appears on the screen). The script moves a pointer, sends the window real mouse events
(hover, press, drag, so buttons light up and tools paint), grabs the window 15 times a second and keeps every frame
on disk with the pointer position; `cut` draws the pointer onto the frames and makes the video.

    PY=<TendonSegmentation>/.venv-app/Scripts/python -X utf8
    $PY demo/tendon/make_demo_video.py record model WORK   chapters 1 and 2: open the scan, run the model (CPU, ~10+ min)
    $PY demo/tendon/make_demo_video.py record open WORK    chapter 1 only (the same steps, no model run)
    $PY demo/tendon/make_demo_video.py record rest WORK    chapters 3 to 5, from the model's saved result
    $PY demo/tendon/make_demo_video.py cut WORK            frames -> WORK/demo_frames (1600 px), stills, chapters.json
    node demo/tendon/encode_demo_video.mjs WORK WORK/demo.mp4 28   H.264 MP4 with Chrome's own encoder (WebCodecs)
Then copy demo.mp4 and WORK/stills/*.jpg (at 1360 px) to public/decks/2026-12-tendon/demo/ and put the chapter
ends from WORK/chapters.json into ENDS in build/parts/s-demo.js.

WORK holds a copy of the scan zip (scan/), the frames (frames/chN), the model's result (result.pkl) and every
export. The user's settings are not touched: QSettings go to an ini file in WORK under another name.
Check tasklist first: never run it over a running TendonSegmenter window. The model runs on the processor only.
"""
import json
import math
import os
import pickle
import queue
import sys
import threading
import time
from pathlib import Path

WORK = Path(sys.argv[-1])
ROOT = Path("C:/Users/ASUS/Repositories/TendonSegmentation")
SCAN = WORK / "scan" / "2026-10-24_115844_UltrasoundScanData.zip"
FPS = 15
WIN_W, WIN_H = 1100, 760
SCALE = 2
THREADS = 10           # onnxruntime threads: about half of this PC's 24, other work runs beside it

from PySide6.QtCore import Qt  # noqa: E402

if sys.argv[1] == "record":
    sys.path.insert(0, str(ROOT / "app"))
    import cv2
    import numpy as np
    from PySide6 import QtCore, QtGui, QtTest, QtWidgets
    from PySide6.QtCore import QPoint, QPointF

    QtCore.QSettings.setDefaultFormat(QtCore.QSettings.IniFormat)
    QtCore.QSettings.setPath(QtCore.QSettings.IniFormat, QtCore.QSettings.UserScope, str(WORK / "settings"))

    import onnxruntime
    _session = onnxruntime.InferenceSession

    def _cpu_session(path, sess_options=None, providers=None, **kw):
        assert providers == ["CPUExecutionProvider"], providers       # never the graphics card
        sess_options = sess_options or onnxruntime.SessionOptions()
        sess_options.intra_op_num_threads = THREADS
        sess_options.inter_op_num_threads = 1
        return _session(path, sess_options=sess_options, providers=providers, **kw)
    onnxruntime.InferenceSession = _cpu_session

    from tendon_app import __version__
    from tendon_app.ui.style import palette
    from tendon_app.ui.style.application_look import apply_application_look
    from tendon_app.ui.window import scan_descriptions
    from tendon_app.ui.window.main_window import MainWindow

    # no subject number on a slide: the summary line without "Patient ..."
    scan_descriptions.scan_summary = lambda scan: f"{scan.n} slices, {scan.length_mm:.1f} mm"


# ---------------------------------------------------------------- recording
class Recorder:
    """Grabs the window on a 15 fps clock and writes the frames in a thread. Each entry of the timeline is one
    grabbed frame: its picture (repeated pictures share a file), the pointer, a click, and the wall time."""

    def __init__(self, app, win, chapter):
        self.app, self.win = app, win
        self.dir = WORK / "frames" / chapter
        self.dir.mkdir(parents=True, exist_ok=True)
        for f in self.dir.glob("*.png"):
            f.unlink()
        self.entries, self.count, self.last, self.last_name = [], 0, None, None
        self.cursor = (WIN_W * 0.62, WIN_H * 0.55)
        self.hovered = None
        self.next_tick = time.perf_counter()
        self.jobs = queue.Queue()
        self.writer = threading.Thread(target=self._write, daemon=True)
        self.writer.start()
        self.dialog = None             # a window of the app over the main one (Export)

    def _write(self):
        while True:
            item = self.jobs.get()
            if item is None:
                return
            path, pixels = item
            cv2.imwrite(str(path), pixels, [cv2.IMWRITE_PNG_COMPRESSION, 1])

    def picture(self):
        img = QtGui.QImage(WIN_W * SCALE, WIN_H * SCALE, QtGui.QImage.Format_RGB32)
        img.setDevicePixelRatio(SCALE)
        img.fill(QtGui.QColor(palette.BG))
        self.win.render(img)
        if self.win.model3d.view is not None and self.win.session.showing_model3d:
            self._paint_3d(img)
            for over in (self.win.busy_overlay, self.win.scrim):     # what lies over the 3D view goes over it again
                if over.isVisible():
                    over.render(img, over.mapTo(self.win, QPoint(0, 0)), QtGui.QRegion(), QtWidgets.QWidget.DrawChildren)
        if self.dialog is not None and self.dialog.isVisible():
            over = QtGui.QImage(self.dialog.size() * SCALE, QtGui.QImage.Format_ARGB32_Premultiplied)
            over.setDevicePixelRatio(SCALE)
            over.fill(Qt.transparent)
            self.dialog.render(over, QPoint(0, 0), QtGui.QRegion(), QtWidgets.QWidget.DrawChildren)
            p = QtGui.QPainter(img)
            p.drawImage(self.dialog_offset(), over)
            p.end()
        return np.frombuffer(img.constBits(), np.uint8).reshape(WIN_H * SCALE, WIN_W * SCALE, 4)[:, :, :3].copy()

    def _paint_3d(self, img):
        """Qt's grab leaves the OpenGL view black: its own render, at 2x, is drawn into its place."""
        import vtk
        from vtk.util.numpy_support import vtk_to_numpy
        view = self.win.model3d.view
        rw = view.render_widget.GetRenderWindow()
        rw.Render()
        cap = vtk.vtkWindowToImageFilter()
        cap.SetInput(rw)
        cap.SetScale(max(1, int(np.ceil(SCALE / view.devicePixelRatioF()))))
        cap.SetInputBufferTypeToRGB()
        cap.ReadFrontBufferOff()
        view.compass.hide()
        cap.Update()
        view.compass.show()
        o = cap.GetOutput()
        w, h, _ = o.GetDimensions()
        px = vtk_to_numpy(o.GetPointData().GetScalars()).reshape(h, w, 3)[::-1].copy()
        q = QtGui.QImage(px.data, w, h, 3 * w, QtGui.QImage.Format_RGB888).copy()
        corner = view.render_widget.mapTo(self.win, QPoint(0, 0))
        area = QtCore.QRectF(QtCore.QRect(corner, view.render_widget.size()))
        p = QtGui.QPainter(img)
        p.setRenderHint(QtGui.QPainter.SmoothPixmapTransform)
        p.drawImage(area, q)
        p.end()

    def snap(self, click=False, realtime=None):
        """One frame. Waits for the 15 fps clock first, so the app's own animations run at their real speed."""
        self.next_tick += 1 / FPS
        while time.perf_counter() < self.next_tick:
            self.app.processEvents(QtCore.QEventLoop.AllEvents, 5)
            time.sleep(0.002)
        if time.perf_counter() - self.next_tick > 0.5:
            self.next_tick = time.perf_counter()
        self.app.processEvents()
        pixels = self.picture()
        if self.last is None or not np.array_equal(pixels, self.last):
            self.last_name = f"{self.count:05d}.png"
            self.count += 1
            self.last = pixels
            self.jobs.put((self.dir / self.last_name, pixels))
        entry = {"img": self.last_name, "cur": [round(self.cursor[0], 2), round(self.cursor[1], 2)]}
        if click:
            entry["click"] = 1
        if realtime is not None:
            entry["t"] = round(time.perf_counter(), 3)
            entry["seg"] = realtime
        self.entries.append(entry)

    def hold(self, seconds):
        for _ in range(round(seconds * FPS)):
            self.snap()

    def finish(self):
        self.jobs.put(None)
        self.writer.join()
        (self.dir / "timeline.json").write_text(json.dumps(self.entries))
        print(f"{self.dir.name}: {len(self.entries)} frames, {self.count} pictures, {len(self.entries) / FPS:.1f} s",
              flush=True)

    # ---- the pointer
    def at(self, widget, x=None, y=None):
        """A point of a widget, in window coordinates (its middle by default)."""
        x = widget.width() / 2 if x is None else x
        y = widget.height() / 2 if y is None else y
        p = self.win.mapFromGlobal(widget.mapToGlobal(QPointF(x, y)))
        return (p.x(), p.y())

    def local(self, widget):
        return QPointF(widget.mapFromGlobal(self.win.mapToGlobal(QPointF(*self.cursor))))

    def dialog_offset(self):
        return self.dialog.mapToGlobal(QPoint(0, 0)) - self.win.mapToGlobal(QPoint(0, 0))

    def _send_move(self, buttons=Qt.NoButton):
        pos = QPoint(round(self.cursor[0]), round(self.cursor[1]))
        top = self.win
        if self.dialog is not None and self.dialog.isVisible():
            inside = pos - self.dialog_offset()
            top = self.dialog
            target = self.dialog.childAt(inside)
        else:
            target = self.win.childAt(pos)
        self._hover(target, top)
        if target is None:
            return
        local = QPointF(target.mapFromGlobal(self.win.mapToGlobal(QPointF(*self.cursor))))
        ev = QtGui.QMouseEvent(QtCore.QEvent.MouseMove, local, target.mapToGlobal(local), Qt.NoButton, buttons,
                               Qt.NoModifier)
        self.app.sendEvent(target, ev)

    def _hover(self, target, top=None):
        """What a real pointer does to hover looks: the widget under it (and its parents) are 'under mouse'."""
        chain = []
        w = target
        while w is not None and w is not (top or self.win):
            chain.append(w)
            w = w.parentWidget()
        old = self.hovered or []
        for w in old:
            if w not in chain:
                w.setAttribute(Qt.WA_UnderMouse, False)
                self.app.sendEvent(w, QtCore.QEvent(QtCore.QEvent.Leave))
                w.update()
        for w in reversed(chain):
            if w not in old:
                w.setAttribute(Qt.WA_UnderMouse, True)
                local = QPointF(w.mapFromGlobal(self.win.mapToGlobal(QPointF(*self.cursor))))
                self.app.sendEvent(w, QtGui.QEnterEvent(local, local, w.mapToGlobal(local)))
                w.update()
        self.hovered = chain

    def move(self, to, seconds=0.8, buttons=Qt.NoButton, on_step=None):
        """Eased glide of the pointer to a window point, one frame per step."""
        start = self.cursor
        steps = max(1, round(seconds * FPS))
        for i in range(1, steps + 1):
            f = i / steps
            e = f * f * (3 - 2 * f)
            self.cursor = (start[0] + (to[0] - start[0]) * e, start[1] + (to[1] - start[1]) * e)
            self._send_move(buttons)
            if on_step:
                on_step(f)
            self.snap()

    def click(self, widget, x=None, y=None, glide=0.8, before=0.35, after=0.3, button=Qt.LeftButton):
        """Glide to a widget, pause, press (the pressed look is grabbed), release."""
        self.move(self.at(widget, x, y), glide)
        self.hold(before)
        local = self.local(widget).toPoint()
        QtTest.QTest.mousePress(widget, button, Qt.NoModifier, local)
        self.snap(click=True)
        self.snap()
        QtTest.QTest.mouseRelease(widget, button, Qt.NoModifier, local)
        self.snap()
        self.hold(after)

    def press_look(self, button, glide=0.8, before=0.35):
        """For a button whose click opens a system file window: its pressed look is shown, the action is then
        called directly (no file window may appear in the recording)."""
        self.move(self.at(button), glide)
        self.hold(before)
        button.setDown(True)
        self.snap(click=True)
        self.snap()
        button.setDown(False)

    def drag(self, widget, points, seconds, button=Qt.LeftButton, pauses=None, glide=0.7):
        """Press at the first point, pass through the others (pausing at each by `pauses`), release. Points in
        widget coordinates; `seconds` is the time of the moving parts."""
        self.move(self.at(widget, *points[0]), glide)
        self.hold(0.25)
        local = lambda: self.local(widget)
        QtTest.QTest.mousePress(widget, button, Qt.NoModifier, local().toPoint())
        self.snap(click=True)
        legs = list(zip(points[:-1], points[1:]))
        lengths = [math.dist(a, b) for a, b in legs]
        total = sum(lengths) or 1
        smooth = pauses is not None or len(legs) == 1
        for k, ((a, b), length) in enumerate(zip(legs, lengths)):
            target = self.at(widget, *b)
            start = self.cursor
            steps = max(1, round(seconds * FPS * length / total))
            for i in range(1, steps + 1):
                f = i / steps
                e = f * f * (3 - 2 * f) if smooth else f
                self.cursor = (start[0] + (target[0] - start[0]) * e, start[1] + (target[1] - start[1]) * e)
                lp = local()
                ev = QtGui.QMouseEvent(QtCore.QEvent.MouseMove, lp, widget.mapToGlobal(lp), Qt.NoButton, button,
                                       Qt.NoModifier)
                self.app.sendEvent(widget, ev)
                self.snap()
            if pauses and k < len(pauses):
                self.hold(pauses[k])
        QtTest.QTest.mouseRelease(widget, button, Qt.NoModifier, local().toPoint())
        self.snap()

    def wait_for(self, cond, realtime=None, every=None, timeout=3600):
        """Grabs while the app works. every=None: each frame at 15 fps; else one grab per `every` seconds."""
        t0 = time.time()
        last = 0.0
        while not cond():
            if every is None:
                self.snap(realtime=realtime)
            else:
                self.app.processEvents(QtCore.QEventLoop.AllEvents, 20)
                time.sleep(0.01)
                if time.time() - last >= every:
                    last = time.time()
                    self.next_tick = time.perf_counter() - 1 / FPS
                    self.snap(realtime=realtime)
            assert time.time() - t0 < timeout
        self.next_tick = time.perf_counter()


def make_window():
    app = QtWidgets.QApplication([sys.argv[0]])
    app.setOrganizationName("SlidesSiteDemoRecording")      # never the app's own "UofR Orthopaedics"
    app.setApplicationName("TendonDemo")
    apply_application_look(app)
    win = MainWindow(ROOT / "app" / "models", __version__, "cpu")
    win.session.ask_before_discarding = False
    win.session.ask_what_to_open = False
    win.setAttribute(Qt.WA_DontShowOnScreen)
    win.resize(WIN_W, WIN_H)
    win.show()
    t0 = time.time()
    while win.session.model is None:
        app.processEvents(QtCore.QEventLoop.AllEvents, 50)
        time.sleep(0.01)
        assert time.time() - t0 < 300
    assert win.session.model.device == "CPU", win.session.model.device
    return app, win


def settle(app, seconds=0.5):
    t = time.time() + seconds
    while time.time() < t:
        app.processEvents(QtCore.QEventLoop.AllEvents, 20)
        time.sleep(0.01)


def drop_area_button(win):
    return next(b for b in win.viewer.findChildren(QtWidgets.QPushButton) if b.text().strip() == "Open a scan"
                and b.isVisible())


LOOK_AT = (70, 160, 250)      # slices shown in chapter 1 (0-based); the run of chapter 2 starts from the last


def chapter_open(app, win):
    rec = Recorder(app, win, "ch1")
    rec.cursor = (WIN_W * 0.30, WIN_H * 0.60)
    rec.hold(0.6)
    rec.press_look(drop_area_button(win), glide=0.8, before=0.3)
    win.scans.open_path(str(SCAN))
    rec.wait_for(lambda: win.session.stage in ("done", "loaded") and win.session.job is None, realtime="load")
    rec.hold(0.2)
    rec.move(rec.at(win.prompt), 0.5)          # the card: what was found
    rec.hold(1.2)
    rec.click(win.prompt.buttons["keep"], glide=0.5, before=0.3, after=0.2)      # "Look through it first"
    s = win.slice_map
    y = 75
    pts = [(s.x_of_slice(i), y) for i in (0,) + LOOK_AT]
    rec.drag(s.canvas, pts, 2.6, pauses=[0.7, 0.7])
    rec.hold(1.0)
    rec.finish()
    return rec


def chapter_model(app, win, rec1):
    rec = Recorder(app, win, "ch2")
    rec.cursor = rec1.cursor
    seg = win.segmentation
    original = seg.take_result

    def keep_result(result):
        (WORK / "result.pkl").write_bytes(pickle.dumps(result))
        original(result)
    seg.take_result = keep_result
    rec.hold(0.3)
    rec.click(win.scan_panel.segment_button, glide=1.0, after=0.0)
    t_start = time.time()
    rest = rec.at(win.scan_panel, win.scan_panel.width() * 0.55, win.scan_panel.height() * 0.30)
    rec.move(rest, 0.8)
    rec.wait_for(lambda: win.session.stage == "done" and win.session.job is None, realtime="run", every=1.0)
    print(f"model run: {time.time() - t_start:.0f} s; {win.footer.status_text()}", flush=True)
    rec.hold(2.0)
    rec.finish()
    (WORK / "frames" / "ch2" / "run.json").write_text(json.dumps({"seconds": time.time() - t_start}))


def restore(app, win):
    from tendon_app.ui.tools import LOOK
    win.scans.open_path(str(SCAN))
    while not (win.session.stage in ("done", "loaded") and win.session.job is None):
        app.processEvents(QtCore.QEventLoop.AllEvents, 50)
    settle(app, 0.3)
    win.prompt.hide()
    result = pickle.loads((WORK / "result.pkl").read_bytes())
    win.controls.set_stage("running")
    win.segmentation.take_result(result)
    win.tools.choose(LOOK)
    settle(app, 1.0)


ZOOM_NOTCHES = 4                # Ctrl + wheel on the slice
ZOOM3D_NOTCHES = 2              # wheel on the 3D model
RULER_Y = 14                    # a click on the slice map's ruler goes to that slice and picks nothing
FDS, FDP = 5, 4


def gap_to_close(win):
    """A one-slice gap in a tendon inside the finger: the model drew it on both neighbours but not there."""
    d = win.session.document
    first, last = d.crop_range()
    for c in (FDS, FDP):
        for gc, ga, gb in d.gaps():
            if gc == c and gb - ga == 2 and first + 20 < ga < last - 20:
                return c, ga + 1, ga
    raise SystemExit("no one-slice tendon gap to close")


def outline_of(mask, points=36):
    import cv2
    import numpy as np
    contours, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(contours, key=cv2.contourArea)[:, 0, :]
    idx = np.linspace(0, len(c), points, endpoint=False).astype(int)
    pts = [tuple(map(float, c[i])) for i in idx]
    return pts + [pts[0]]


def header_labels(win):
    """The slice map's second header line: the gaps on the left, the tendon volumes on the right."""
    shown = [w for w in win.slice_map.findChildren(QtWidgets.QLabel) if w.isVisible() and w.text()]
    gaps = next((w for w in shown if "gap" in w.text()), None)
    volume = next((w for w in shown if "mm³" in w.text()), None)
    return gaps, volume


def wheel(app, rec, widget, notches, modifiers=Qt.NoModifier, gap=0.12):
    for _ in range(abs(notches)):
        local = rec.local(widget)
        ev = QtGui.QWheelEvent(local, widget.mapToGlobal(local), QPoint(0, 0), QPoint(0, 120 if notches > 0 else -120),
                               Qt.NoButton, modifiers, Qt.NoScrollPhase, False)
        app.sendEvent(widget, ev)
        rec.hold(gap)


def chapter_correct(app, win, cursor):
    from tendon_app.ui.tools import LASSO
    rec = Recorder(app, win, "ch3")
    rec.cursor = cursor
    d, s, v = win.session.document, win.slice_map, win.viewer
    c, target, neighbour = gap_to_close(win)
    print("closing", win.session.structure_names[c], "on slice", target, flush=True)
    rec.hold(0.3)
    rec.click(s.canvas, s.x_of_slice(target), RULER_Y, glide=0.9, before=0.3, after=0.4)
    shape = d.label(neighbour) == c
    ys, xs = np.nonzero(shape)
    centre = v.to_widget(float(xs.mean()), float(ys.mean()))
    rec.move(rec.at(v, centre.x(), centre.y()), 0.6)
    wheel(app, rec, v, ZOOM_NOTCHES, Qt.ControlModifier)           # Ctrl + wheel: zoom in on the place
    rec.hold(0.4)
    lasso_button = next(b for b in win.tool_rail.group.buttons() if b.toolTip().startswith("Lasso"))
    rec.click(lasso_button, glide=0.8, before=0.25, after=0.2)
    assert win.tools.current == LASSO, win.tools.current
    rec.click(win.tool_panel.structure_chooser.buttons[c], glide=0.8, before=0.25, after=0.2)
    assert win.tool_panel.chosen_structure() == c
    gaps, volume = header_labels(win)
    print("before:", gaps and gaps.text(), "|", volume and volume.text(), flush=True)
    before = d.label(target).copy()
    pts = [v.to_widget(x, y) for x, y in outline_of(shape)]
    rec.drag(v, [(p.x(), p.y()) for p in pts], 2.4, glide=0.8)
    assert (d.label(target) == c).sum() > (before == c).sum() + 300, "the lasso did not fill"
    rec.hold(0.7)
    gaps, volume = header_labels(win)
    print("after:", gaps and gaps.text(), "|", volume and volume.text(), flush=True)
    if gaps is not None:                    # the gap count drops by one ...
        rec.move(rec.at(gaps, gaps.width() * 0.22, gaps.height() * 0.8), 0.9)
        rec.hold(0.9)
    y_fdp = 75                              # ... and the dashed gap on the FDP track is gone
    rec.move(rec.at(s.canvas, s.x_of_slice(target) + 6, y_fdp + 8), 0.8)
    rec.hold(1.4)
    rec.finish()
    return rec


def chapter_model3d(app, win, cursor):
    rec = Recorder(app, win, "ch4")
    rec.cursor = cursor
    rec.hold(0.3)
    rec.click(win.top_bar.model3d_button, glide=1.0, before=0.3, after=0.0)
    rec.wait_for(lambda: win.session.showing_model3d and win.session.job is None and win.model3d.view is not None,
                 realtime="build")
    view = win.model3d.view
    rw = view.render_widget
    w, h = rw.width(), rw.height()
    rec.hold(0.6)
    rec.move(rec.at(rw, w * 0.50, h * 0.52), 0.8)
    wheel(app, rec, rw, ZOOM3D_NOTCHES, gap=0.15)
    rec.hold(0.4)
    rec.drag(rw, [(w * 0.50, h * 0.52), (w * 0.66, h * 0.52), (w * 0.56, h * 0.52)], 3.0, glide=0.2,
             pauses=[0.4])
    rec.hold(1.0)
    rec.finish()
    return rec


def chapter_volumes(app, win, cursor):
    rec = Recorder(app, win, "ch5")
    rec.cursor = cursor
    view = win.model3d.view
    lst = view.controls.structure_list
    boxes = {b.text(): b for b in lst.findChildren(QtWidgets.QCheckBox)}
    for w in lst.findChildren(QtWidgets.QLabel):
        print("3D list:", repr(w.text()), flush=True)
    rec.hold(0.3)
    for k, name in enumerate(("FDP", "FDS")):
        box = boxes[name]
        rec.move(rec.at(box, box.width() - 30, box.height() * 0.6), 0.8 if k == 0 else 0.4)
        rec.hold(1.0)
    bones = [b for t, b in boxes.items() if "phalanx" in t]
    if bones:
        box = bones[0]
        rec.move(rec.at(box, box.width() - 30, box.height() * 0.6), 0.6)
        rec.hold(0.9)
    dialog = win.export_dialog
    dialog.setAttribute(Qt.WA_DontShowOnScreen)
    dialog._folder_field.setText("exports")         # a folder next to the scan copy (the working folder)
    rec.dialog = dialog

    def in_dialog():
        centre = win.mapToGlobal(QPoint(win.width() // 2, win.height() // 2))
        dialog.move(centre.x() - dialog.width() // 2, centre.y() - dialog.height() // 2)
        rec.hold(0.5)
        rec.click(dialog.kind_buttons["training"], glide=0.7, before=0.25, after=0.3)
        rec.click(dialog._export_button, glide=0.7, before=0.3, after=0.0)
    class OnShow(QtCore.QObject):          # the dialog's own steps start once it is on (the hidden) screen
        def eventFilter(self, obj, event):
            if event.type() == QtCore.QEvent.Show:
                obj.removeEventFilter(self)
                QtCore.QTimer.singleShot(0, in_dialog)
            return False
    on_show = OnShow()
    dialog.installEventFilter(on_show)
    rec.click(win.top_bar.export_button, glide=0.9, before=0.3, after=0.0)
    rec.wait_for(lambda: win.session.job is None, realtime="export")
    rec.dialog = None
    settle(app, 0.2)
    print("footer:", win.footer.status_text(), "| exported:", win.footer.exported_path, flush=True)
    note = [w for w in win.footer.findChildren(QtWidgets.QWidget) if w.isVisible() and hasattr(w, "text")
            and "Saved:" in str(w.text())]
    if note:
        rec.move(rec.at(note[0], note[0].width() * 0.3, note[0].height() * 0.6), 0.8)
    rec.hold(1.6)
    rec.finish()


def main():
    part = sys.argv[2]
    app, win = make_window()
    settle(app, 1.0)
    if part in ("open", "model"):
        rec1 = chapter_open(app, win)
        if part == "model":
            chapter_model(app, win, rec1)
    elif part == "rest":
        os.chdir(WORK)
        restore(app, win)
        start = json.loads((WORK / "frames" / "ch2" / "timeline.json").read_text())[-1]["cur"]
        rec = chapter_correct(app, win, tuple(start))
        rec = chapter_model3d(app, win, rec.cursor)
        chapter_volumes(app, win, rec.cursor)
    win.close()




# ---------------------------------------------------------------- cutting
OUT_W, OUT_H = 1600, 1106       # the window (1100 x 760) at 1.45x: sharp at the ~700 px it has on the slide
CHAPTERS = ["ch1", "ch2", "ch3", "ch4", "ch5"]
SPEEDS = {"run": 80, "load": 6, "build": 6, "export": 12}   # waits are shown this many times faster
POINTER_PX = 1.35               # the pointer drawn a little larger than the system's, to be seen on a slide
RING_S = 0.5


def pointer_sprite(scale):
    """The Windows arrow: white with a black edge, drawn 4x and scaled down for smooth edges."""
    from PIL import Image, ImageDraw
    pts = [(0, 0), (0, 17), (4.2, 13.2), (7, 19.6), (9.6, 18.5), (6.9, 12.2), (12.2, 12.2)]
    k = 4 * scale
    pad = 3
    size = (int(14 * k + 2 * pad * 4), int(21 * k + 2 * pad * 4))
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    poly = [(pad * 4 + x * k, pad * 4 + y * k) for x, y in pts]
    d.polygon(poly, fill=(255, 255, 255, 255), outline=(0, 0, 0, 255))
    d.line(poly + [poly[0]], fill=(0, 0, 0, 255), width=max(1, round(1.3 * k / 2)), joint="curve")
    im = im.resize((size[0] // 4, size[1] // 4), Image.LANCZOS)
    return im, pad


def durations(entries):
    """Seconds of video per grabbed frame: 1/15 each, except the waits grabbed in real time (sped up)."""
    out = [1 / FPS] * len(entries)
    segs = {}
    for i, e in enumerate(entries):
        if "seg" in e:
            segs.setdefault(e["seg"], []).append(i)
    speeds = {}
    for seg, idx in segs.items():
        span = entries[idx[-1]]["t"] - entries[idx[0]]["t"]
        speed = SPEEDS[seg]
        speeds[seg] = (speed, span)
        for a, b in zip(idx[:-1], idx[1:]):
            out[a] = (entries[b]["t"] - entries[a]["t"]) / speed
        out[idx[-1]] = 1 / FPS
    return out, speeds


def cut():
    import cv2
    import numpy as np
    from PIL import Image, ImageDraw
    dst = WORK / "demo_frames"
    dst.mkdir(exist_ok=True)
    for f in dst.glob("*.png"):
        f.unlink()
    sx = OUT_W / WIN_W
    sprite, pad = pointer_sprite(POINTER_PX * sx)
    frames, chapters, info, cache, last_sig = [], [], [], {}, None
    still_dir = WORK / "stills"
    still_dir.mkdir(exist_ok=True)
    for ch in CHAPTERS:
        src = WORK / "frames" / ch
        if not (src / "timeline.json").exists():
            continue
        entries = json.loads((src / "timeline.json").read_text())
        dur, speeds = durations(entries)
        ends = np.cumsum(dur)
        clicks = [ends[i] - dur[i] for i, e in enumerate(entries) if e.get("click")]
        n = int(round(ends[-1] * FPS))
        chapters.append(len(frames))
        start_s = len(frames) / FPS
        for k in range(n):
            t = (k + 0.5) / FPS
            i = min(int(np.searchsorted(ends, t)), len(entries) - 1)
            e = entries[i]
            key = (ch, e["img"])
            x, y = e["cur"][0] * sx, e["cur"][1] * sx
            ringing = any(0 <= t - tc < RING_S for tc in clicks)
            sig = (key, round(x), round(y))
            if frames and not ringing and sig == last_sig:
                frames.append(frames[-1])
                continue
            last_sig = None if ringing else sig
            if key not in cache:
                cache.clear()
                im = cv2.imread(str(src / e["img"]))
                im = cv2.resize(im, (OUT_W, OUT_H), interpolation=cv2.INTER_AREA)
                cache[key] = Image.fromarray(im[:, :, ::-1])
            frame = cache[key].copy()
            for tc in clicks:
                age = t - tc
                if 0 <= age < RING_S:
                    f = age / RING_S
                    r = (9 + 22 * f) * sx / 1.45
                    ov = Image.new("RGBA", frame.size, (0, 0, 0, 0))
                    ImageDraw.Draw(ov).ellipse([x - r, y - r, x + r, y + r], outline=(255, 214, 10, int(235 * (1 - f))),
                                               width=max(2, round(3 * sx / 1.45)))
                    frame = Image.alpha_composite(frame.convert("RGBA"), ov).convert("RGB")
            frame.paste(sprite, (round(x - pad), round(y - pad)), sprite)
            name = f"{len(frames):05d}.png"
            frame.save(dst / name, compress_level=1)
            frames.append(name)
        Image.open(dst / frames[-1]).convert("RGB").save(still_dir / f"{ch}.jpg", quality=90)
        if ch == CHAPTERS[0]:
            Image.open(dst / frames[0]).convert("RGB").save(still_dir / "start.jpg", quality=90)
        info.append({"chapter": ch, "start": round(start_s, 3), "end": round(len(frames) / FPS, 3),
                     "speeds": {k: [round(v[0], 1), round(v[1], 1)] for k, v in speeds.items()}})
        print(info[-1], flush=True)
    (dst / "list.json").write_text(json.dumps({"fps": FPS, "width": OUT_W, "height": OUT_H, "frames": frames,
                                               "chapters": chapters}))
    (WORK / "chapters.json").write_text(json.dumps(info, indent=1))


if __name__ == "__main__" and sys.argv[1] == "record":
    main()
if __name__ == "__main__" and sys.argv[1] == "cut":
    cut()
