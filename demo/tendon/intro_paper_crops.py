"""Crops panels C, D and E' of Fig. 1 of Ackerman et al. 2019 (PDF page 11, the embedded 1800 x 1405 image)
for slide s-goal: the panel letters are painted out with the picture's own background, and E' (the scar volume
on its gray ground, inside the dashed frame) is padded with that gray to the aspect of C and D, so the three
pictures are one size on the slide.   python -X utf8 demo/tendon/intro_paper_crops.py  (global python, PyMuPDF)"""
import io
import numpy as np
import pymupdf
from PIL import Image, ImageFilter
from pathlib import Path

PDF = "C:/Users/ASUS/Desktop/nihms-1054367.pdf"
OUT = Path(__file__).resolve().parents[2] / "public" / "decks" / "2026-12-tendon" / "paper"
# crop box in the figure, and the rectangles that hold the panel letter (letter pixels inside are painted out)
PANELS = {
    "fig1-c.jpg": ((6, 748, 892, 1171), [(10, 760, 56, 814)]),
    "fig1-d.jpg": ((911, 748, 1796, 1167), [(916, 750, 962, 800)]),
    "fig1-e2.jpg": ((687, 1204, 1208, 1389), [(684, 1200, 733, 1258), (730, 1200, 750, 1226)]),
}
ASPECT = 886 / 423          # C's aspect; E' is padded to it


def paint_out(img, rects):
    """Pixels brighter than the background inside each rect (the white letter, dilated) get the median color
    of the other pixels of that rect."""
    a = np.asarray(img).astype(np.float32)
    lum = a.mean(axis=2)
    for x0, y0, x1, y1 in rects:
        box = lum[y0:y1, x0:x1]
        letter = (box > 150).astype(np.uint8) * 255
        grown = np.asarray(Image.fromarray(letter).filter(ImageFilter.MaxFilter(5))) > 0
        blue = a[y0:y1, x0:x1, 2] > a[y0:y1, x0:x1, 0] + 60          # never paint over the scar
        grown &= ~blue
        rest = a[y0:y1, x0:x1][~grown]
        # the background: the darker half of what is left (no blue, no tissue)
        bg = np.median(rest[rest.mean(axis=1) <= np.median(rest.mean(axis=1))], axis=0)
        sub = a[y0:y1, x0:x1]
        sub[grown] = bg
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


doc = pymupdf.open(PDF)
xref = next(i[0] for i in doc[10].get_images(full=True) if doc.extract_image(i[0])["width"] == 1800)
fig = Image.open(io.BytesIO(doc.extract_image(xref)["image"])).convert("RGB")
OUT.mkdir(parents=True, exist_ok=True)
for name, (box, letters) in PANELS.items():
    pic = paint_out(fig, letters).crop(box)
    if name == "fig1-e2.jpg":
        w, h = pic.size
        H = round(w / ASPECT)
        a = np.asarray(pic)
        top, bottom = np.median(a[:6].reshape(-1, 3), axis=0), np.median(a[-6:].reshape(-1, 3), axis=0)
        canvas = Image.new("RGB", (w, H))
        pad = (H - h) // 2
        canvas.paste(Image.new("RGB", (w, pad), tuple(int(v) for v in top)), (0, 0))
        canvas.paste(Image.new("RGB", (w, H - h - pad), tuple(int(v) for v in bottom)), (0, pad + h))
        canvas.paste(pic, (0, pad))
        pic = canvas
    pic.save(OUT / name, quality=92)
    print(name, pic.size)
