"""J.A.R. logo, v2: Alex's dot-field mark (same wave surface, same palette) made legible at header size,
with the wordmark set in the website's own typeface (Archivo) instead of Yantramanav Light.

  python logo_v2.py sheet <out.html> <site-dir>     comparison sheet of variants
  python logo_v2.py build <site-dir> <variant>      write the site's logo + favicon files
"""
import re
import sys
from pathlib import Path

import numpy as np
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

# ---- Alex's surface and palette (03 Medien/Logo/Current JAR Medical Logo/build_brand_kit.py) ----------------
STOPS = {
    "light": [(0.00, "#9AA09A"), (0.24, "#646661"), (0.46, "#33382F"), (0.66, "#1A34BD"), (0.84, "#2443E8"), (1.00, "#7B90FF")],
    "dark": [(0.00, "#3A4047"), (0.24, "#5E666E"), (0.46, "#88929E"), (0.66, "#2443E8"), (0.84, "#7B90FF"), (1.00, "#C7D2FF")],
    # Over the hero film: no dark valleys (they vanish in dark footage), cobalt-hell crests.
    "film": [(0.00, "#C9CBC6"), (0.30, "#E2E4DF"), (0.50, "#F4F4EE"), (0.66, "#9DADFF"), (0.84, "#7B90FF"), (1.00, "#DDE3FF")],
}
ALPHA = {"light": (155, 95), "dark": (165, 90), "film": (200, 55)}  # opacity = (a + b*h) / 255
INK, PAPER, MUTED, HELL2 = "#0B0F0B", "#F4F4EE", "#646661", "#C9CBC6"


def field(n):
    span = 3.0
    xs = np.linspace(-span, span, n)
    X, Y = np.meshgrid(xs, -xs)
    Z = (0.55 * np.cos(1.65 * X) * np.cos(1.65 * Y) + 0.35 * np.sin(2.1 * X - 1.1 * Y + 0.5)
         + 0.50 * np.exp(-(X ** 2 + Y ** 2) / 5.5))
    return (Z - Z.min()) / max(Z.max() - Z.min(), 1e-5)


def cmap(h, stops):
    pos = [s[0] for s in stops]
    cols = np.array([[int(s[1][i:i + 2], 16) for i in (1, 3, 5)] for s in stops], float)
    return [int(round(np.interp(h, pos, cols[:, c]))) for c in range(3)]


def dots(x0, y0, size, n, mode, gain=1.0):
    """n x n dots filling the square (x0, y0, size). gain > 1 enlarges the dots: needed at small n."""
    z = field(n)
    step = size / n
    out = []
    for r in range(n):
        for c in range(n):
            h = float(z[r, c])
            rad = step * (0.13 + 0.30 * h ** 1.1) * gain
            rad = min(rad, step * 0.48)
            cx, cy = x0 + step * (c + .5), y0 + step * (r + .5)
            if mode in ("ink", "white"):
                col, op = ("#000000" if mode == "ink" else "#FFFFFF"), min(1, (120 + 135 * h) / 255)
            else:
                col = "#%02x%02x%02x" % tuple(cmap(h, STOPS[mode]))
                a, b = ALPHA[mode]
                op = min(1, (a + b * h) / 255)
            out.append(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{rad:.2f}" fill="{col}" fill-opacity="{op:.2f}"/>')
    return "".join(out)


# ---- wordmark as paths -------------------------------------------------------------------------------------
_fonts = {}


def font(site, w):
    if w not in _fonts:
        f = TTFont(Path(site) / f"assets/fonts/Archivo-{w}-normal.woff2")
        _fonts[w] = (f, f.getGlyphSet(), f.getBestCmap(), f["hmtx"], f["head"].unitsPerEm)
    return _fonts[w]


def kern(f, a, b):
    return 0  # Archivo's GPOS kerning is small at these pairs; tracking handles the rest


def text_path(site, runs, x, y, size, track):
    """runs: [(text, weight, fill)]. Returns (svg, end_x)."""
    out = []
    for text, w, fill in runs:
        f, gs, cm, hm, upm = font(site, w)
        s = size / upm
        pen = SVGPathPen(gs)
        for ch in text:
            g = cm[ord(ch)]
            if ch != " ":
                gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, y)))
            x += hm[g][0] * s + track * size
        d = re.sub(r"-?\d+\.\d+", lambda m: f"{float(m[0]):.1f}".rstrip("0").rstrip("."), pen.getCommands())
        out.append(f'<path fill="{fill}" d="{d}"/>')
    return "".join(out), x - track * size


VARIANTS = {
    # name: grid, dot gain, wordmark runs (text, weight, colour-role), tracking
    "A": dict(n=13, gain=1.15, runs=[("JAR", 600, "main"), (" medical", 400, "main")], track=-0.02),
    "B": dict(n=13, gain=1.15, runs=[("JAR", 600, "main"), (" medical", 400, "soft")], track=-0.02),
    "C": dict(n=11, gain=1.2, runs=[("JAR medical", 500, "main")], track=-0.025),
}
ROLE = {  # colour per background
    "light": {"main": INK, "soft": MUTED}, "dark": {"main": PAPER, "soft": HELL2},
    "film": {"main": "#FFFFFF", "soft": "#E2E4DF"}, "ink": {"main": "#000000", "soft": "#000000"},
}


def lockup(site, v, mode, title="JAR medical"):
    V = VARIANTS[v]
    H = 100.0
    size = 46.0           # cap height of Archivo ~0.71 em -> ~33 = a third of the mark
    gap = 24.0
    words, end = text_path(site, [(t, w, ROLE[mode][r]) for t, w, r in V["runs"]], H + gap, 50 + size * 0.355, size, V["track"])
    W = round(end + 2, 1)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H:g}" width="{W * 4:g}" height="{H * 4:g}" role="img">'
            f'<title>{title}</title>{dots(0, 0, H, V["n"], mode, V["gain"])}{words}</svg>')


def mark(v, mode, bg=None, pad=0.0, rx=0):
    V = VARIANTS[v]
    S = 100.0
    inner = S * (1 - 2 * pad)
    back = f'<rect width="{S:g}" height="{S:g}" rx="{rx}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S:g} {S:g}" width="512" height="512" role="img">'
            f'<title>JAR medical</title>{back}{dots(S * pad, S * pad, inner, V["n"], mode, V["gain"])}</svg>')


def sheet(out, site):
    site = Path(site)
    kit = "../logo-neu/01_Primary_Horizontal_Logos/"
    rows = []
    for v in VARIANTS:
        cells = []
        for mode, bg in [("light", "#f4f4ee"), ("dark", "#0e1013"), ("film", "film")]:
            if v == "Alex":
                src = {"light": kit + "jar-medical-horizontal-transparent-light.svg",
                       "dark": kit + "jar-medical-horizontal-transparent-dark.svg",
                       "film": "../pr/assets/logo/jar-logo-dark.svg"}[mode]
                img = f'<img src="{src}" style="height:44px">'
                big = f'<img src="{src}" style="height:96px">'
            else:
                svg = lockup(site, v, mode)
                img = svg.replace('width="', 'style="height:44px;width:auto" data-w="', 1)
                big = svg.replace('width="', 'style="height:96px;width:auto" data-w="', 1)
            style = ("background:url(../pr/assets/video/poster.jpg) 30% 0/cover" if bg == "film" else f"background:{bg}")
            cells.append(f'<div class="c" style="{style}"><div>{img}</div><div>{big}</div></div>')
        rows.append(f'<h2>{v}</h2><div class="r">{"".join(cells)}</div>')
    marks = "".join(f'<div class="m">{mark(v, "light", "#ffffff", .12, 22).replace("width=\"512\" height=\"512\"", "width=\"64\" height=\"64\"")}'
                    f'{mark(v, "dark", "#0e1013", .12, 22).replace("width=\"512\" height=\"512\"", "width=\"64\" height=\"64\"")}'
                    f'{mark(v, "light", "#ffffff", .08, 6).replace("width=\"512\" height=\"512\"", "width=\"32\" height=\"32\"")}'
                    f'{mark(v, "light", "#ffffff", .08, 6).replace("width=\"512\" height=\"512\"", "width=\"16\" height=\"16\"")}<b>{v}</b></div>'
                    for v in VARIANTS)
    Path(out).write_text(f"""<!doctype html><meta charset="utf-8"><style>
body{{margin:0;padding:24px;font:13px system-ui;background:#e9e9e3;width:1560px}}h2{{margin:18px 0 6px;font-size:14px}}
.r{{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}}.c{{padding:22px;border-radius:6px;display:grid;gap:18px}}
.m{{display:inline-flex;gap:14px;align-items:center;margin:8px 30px 0 0}}</style>{''.join(rows)}<h2>Icon / Favicon (64, 64, 32, 16 px)</h2>{marks}""")


def build(site, v):
    site = Path(site)
    L = site / "assets/logo"
    files = {
        "jar-logo.svg": lockup(site, v, "light"),
        "jar-logo-dark.svg": lockup(site, v, "dark"),
        "jar-logo-film.svg": lockup(site, v, "film"),
        "jar-logo-mono.svg": lockup(site, v, "ink"),
        "jar-icon.svg": mark(v, "dark", "#0E1013", .14, 22),
    }
    for name, svg in files.items():
        (L / name).write_text(svg)
        print(f"assets/logo/{name}: {len(svg) // 1024} KB")
    fav = mark(v, "light", "#FFFFFF", .08, 18)
    (site / "assets/favicon.svg").write_text(fav)
    print("assets/favicon.svg")


if __name__ == "__main__":
    if sys.argv[1] == "sheet":
        sheet(sys.argv[2], sys.argv[3])
    else:
        build(sys.argv[2], sys.argv[3])
