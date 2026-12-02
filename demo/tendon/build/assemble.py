"""Builds public/decks/2026-12-tendon-segmentation.html from the pieces in this folder.

    python demo/tendon/build/assemble.py          (from the slides-site root, or from anywhere)

Order of the slides: order.txt, one slide id per line. Each slide is three files in parts/:
    parts/<id>.html   the whole <section class="slide" id="<id>" ...> ... </section>
    parts/<id>.css    its rules, all scoped to #<id> (optional)
    parts/<id>.js     its script, one (function(){ ... })(); block that may use the shared helpers (optional)
Shared pieces: head.html, shared.css, shared-top.js, struct.js, draw.js, results.js, round2.js (optional),
scene.js (optional), shared-end.js.
The output is written to a temporary file and renamed, so a half-written deck is never read.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

BUILD = Path(__file__).resolve().parent
ROOT = BUILD.parents[2]
OUT = ROOT / "public" / "decks" / "2026-12-tendon-segmentation.html"


def read(name: str, required: bool = True) -> str:
    path = BUILD / name
    if not path.exists():
        if required:
            sys.exit(f"missing {path}")
        return ""
    return path.read_text(encoding="utf-8").rstrip() + "\n"


def main() -> None:
    ids = [line.strip() for line in read("order.txt").splitlines() if line.strip() and not line.startswith("#")]
    css, html, js = [read("shared.css")], [], [read("shared-top.js"), read("struct.js"), read("draw.js"), read("results.js"), read("round2.js", required=False),
                                               read("scene.js", required=False)]
    for slide_id in ids:
        section = read(f"parts/{slide_id}.html")
        if f'id="{slide_id}"' not in section:
            sys.exit(f"parts/{slide_id}.html does not hold <section ... id=\"{slide_id}\">")
        html.append(section)
        slide_css = read(f"parts/{slide_id}.css", required=False)
        if slide_css.strip():
            css.append(f"\n/* ---------- {slide_id} ---------- */\n{slide_css}")
        slide_js = read(f"parts/{slide_id}.js", required=False)
        if slide_js.strip():
            js.append(f"\n/* ---------------- {slide_id} ---------------- */\n{slide_js}")
    js.append("\n" + read("shared-end.js"))
    deck = (read("head.html") + "<style>\n" + "".join(css) + "</style>\n</head>\n<body>\n<div id=\"stage\">\n\n"
            + "\n".join(html) + "\n</div>\n\n<script>\n" + "".join(js) + "</script>\n</body>\n</html>\n")
    temporary = OUT.with_suffix(f".{os.getpid()}.tmp")
    temporary.write_text(deck, encoding="utf-8", newline="\n")
    os.replace(temporary, OUT)
    print(f"{OUT.name}: {len(ids)} slides, {len(deck) // 1024} KB")


if __name__ == "__main__":
    main()
