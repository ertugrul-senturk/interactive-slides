"""Run the app's shipped model on one unlabeled scan, on the processor, and keep what the bone ordering rule does.

For every slice: position in mm, the three bone evidence values, whether the slice has enough bone, the bone
name before the rule (most evidence) and after it, and the pixel counts per structure. Also saves the label maps
(before the rule; the names after the rule are in the JSON) as a compressed npz.

Usage: python -X utf8 demo/tendon/order_run.py <scan id> [threads]
Uses the tendon project's own code (read only): app/tendon_app/core/model/segmenter.py and bone_order.py.
Processor only (CPUExecutionProvider), never the graphics card.
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import numpy as np

PROJECT = Path("C:/Users/ASUS/Repositories/TendonSegmentation")
sys.path.insert(0, str(PROJECT / "app"))

import onnxruntime  # noqa: E402

from tendon_app.core.masks.document import ORIGIN_AI, MaskDocument  # noqa: E402
from tendon_app.core.model import onnx_model, segmenter  # noqa: E402
from tendon_app.core.model.bone_order import order_bones  # noqa: E402
from tendon_app.core.model.onnx_model import load_model  # noqa: E402
from tendon_app.core.scan.detect import detect_scan_files  # noqa: E402
from tendon_app.core.scan.loader import load_scan  # noqa: E402

OUT = Path(__file__).resolve().parent / "order_data"
SCAN_ID = sys.argv[1] if len(sys.argv) > 1 else "2026-10-24_115844"
THREADS = int(sys.argv[2]) if len(sys.argv) > 2 else 8


def open_session_on_cpu(self, height, width):
    options = onnxruntime.SessionOptions()
    options.log_severity_level = onnx_model.ONNX_LOG_ERRORS_ONLY
    options.intra_op_num_threads = THREADS
    options.inter_op_num_threads = 1
    if self.dynamic:
        options.add_free_dimension_override_by_name("h", height)
        options.add_free_dimension_override_by_name("w", width)
    return onnxruntime.InferenceSession(str(self.path), sess_options=options,
                                        providers=["CPUExecutionProvider"])


onnx_model.Model._open_session = open_session_on_cpu

kept = {}
original = segmenter._SegmentationRun.labels_with_bones_in_order


def keep_evidence(self):
    kept["evidence"] = self._bone_evidence.copy()
    kept["has_bone"] = self._has_bone.copy()
    kept["raw"] = list(self._labels)
    kept["range"] = (self._first, self._end)
    return original(self)


segmenter._SegmentationRun.labels_with_bones_in_order = keep_evidence


def progress(message, fraction, _last=[-1]):
    step = int(fraction * 20)
    if step != _last[0]:
        _last[0] = step
        print(f"  {message.split('|')[0]} [{fraction * 100:3.0f}%]", flush=True)


def main():
    zips = sorted((PROJECT / "2026 works").glob(f"{SCAN_ID}_*.zip"))
    source = zips[0] if zips else PROJECT / "data" / "scans" / SCAN_ID
    print("scan from", source, flush=True)
    model = load_model(PROJECT / "app" / "models", device="cpu")
    print("model on", model.device, model.providers, flush=True)
    scan = load_scan(detect_scan_files(str(source)), progress)
    print(f"{scan.n} slices, pixel {scan.pixel_mm:.5f} mm, spacing {scan.slice_mm:.4f} mm", flush=True)
    started = time.time()
    result = segmenter.segment_scan(model, scan, progress)
    print(f"segmented in {result.seconds:.0f} s ({result.info})", flush=True)

    evidence, has_bone = kept["evidence"], kept["has_bone"]
    before = [int(np.argmax(e)) + 1 if h else 0 for e, h in zip(evidence, has_bone)]
    after = order_bones(evidence, has_bone)
    after_seen = [a if h else 0 for a, h in zip(after, has_bone)]

    document = MaskDocument(scan.n, model.n_cls, scan.travel, scan.frames[0].shape)
    document.set_base(result.labels, "ai", ORIGIN_AI, result.flags, result.confidence, result.info, noise=True)
    first, last = document.crop_range()

    raw = kept["raw"]
    raw_area = np.array([np.bincount(lab.ravel(), minlength=model.n_cls)[:model.n_cls] for lab in raw])
    final_area = np.asarray(result.area)

    slices = []
    for i in range(scan.n):
        slices.append({
            "i": i,
            "mm": round(float(scan.pos[i]), 4),
            "evidence": [round(float(v), 4) for v in evidence[i]],
            "has_bone": bool(has_bone[i]),
            "before": before[i],
            "after": after_seen[i],
            "px_raw": [int(v) for v in raw_area[i]],
            "px_final": [int(v) for v in final_area[i]],
        })
    changed = [s["i"] for s in slices if s["has_bone"] and s["before"] != s["after"]
               and first <= s["i"] <= last]
    out = {
        "scan": SCAN_ID,
        "source": str(source),
        "model": str(model.path),
        "model_trained_on": model.meta.get("trained_on"),
        "device": model.device,
        "slices_total": scan.n,
        "finger_first": first,
        "finger_last": last,
        "pixel_mm": scan.pixel_mm,
        "slice_mm": scan.slice_mm,
        "names": model.names(),
        "info": result.info,
        "seconds": round(result.seconds, 1),
        "changed_in_finger": changed,
        "slices": slices,
        "note": ("evidence = log share of each bone's probability over the pixels labeled bone "
                 "(bone_order.bone_evidence); before = most evidence; after = order_bones over the whole scan, "
                 "as the app runs it; 0 = not enough bone (under 150 px at the model's scale)"),
    }
    OUT.mkdir(exist_ok=True)
    (OUT / f"order_{SCAN_ID}.json").write_text(json.dumps(out))
    np.savez_compressed(OUT / f"labels_{SCAN_ID}.npz", raw=np.stack(raw).astype(np.uint8),
                        after=np.array(after_seen, np.uint8), pos=np.asarray(scan.pos, np.float32),
                        first=first, last=last)
    print(f"finger slices {first}-{last}; renamed in finger: {len(changed)}", flush=True)
    print("wall", round(time.time() - started), "s", flush=True)


main()
