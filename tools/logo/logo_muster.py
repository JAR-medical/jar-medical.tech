"""Background pattern in the theme of the J.A.R. mark: the same wave surface, continued over a wide field of
small dots. Valleys almost vanish, crests show in the brand's cobalt. The pattern fades out towards its left
edge and softly at top and bottom, so it can sit in a corner of a section without a hard rectangle.

  python logo_muster.py <site-dir>     writes assets/logo/punktfeld.svg (paper) and punktfeld-dark.svg (night)
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import logo_v2 as L  # noqa: E402

W, H, STEP = 960, 520, 20  # px; 48 x 26 dots


def surface(cols, rows):
    # Same terms as the mark, over a wider span so several crests appear across the band.
    xs = np.linspace(-6.0, 6.0, cols)
    ys = np.linspace(-3.25, 3.25, rows)
    X, Y = np.meshgrid(xs, -ys)
    Z = (0.55 * np.cos(1.65 * X * 0.62) * np.cos(1.65 * Y * 0.62) + 0.35 * np.sin(2.1 * X * 0.62 - 1.1 * Y * 0.62 + 0.5)
         + 0.50 * np.exp(-((X - 2.2) ** 2 + (Y + 0.4) ** 2) / 5.5))
    return (Z - Z.min()) / max(Z.max() - Z.min(), 1e-5)


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def pattern(mode):
    cols, rows = W // STEP, H // STEP
    z = surface(cols, rows)
    stops = L.STOPS["light" if mode == "paper" else "dark"]
    base, gain = (0.05, 0.34) if mode == "paper" else (0.08, 0.52)
    out = []
    for r in range(rows):
        for c in range(cols):
            h = float(z[r, c])
            u, v = (c + .5) / cols, (r + .5) / rows
            fade = smooth((u - 0.08) / 0.62) * smooth(v / 0.18) * smooth((1 - v) / 0.18)
            op = (base + gain * h ** 2.2) * fade
            if op < 0.03:
                continue
            rad = STEP * (0.07 + 0.17 * h ** 1.3)
            col = "#%02x%02x%02x" % tuple(L.cmap(h, stops))
            out.append(f'<circle cx="{STEP * (c + .5):g}" cy="{STEP * (r + .5):g}" r="{rad:.2f}" fill="{col}" '
                       f'fill-opacity="{op:.2f}"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
            f'aria-hidden="true">{"".join(out)}</svg>')


if __name__ == "__main__":
    site = Path(sys.argv[1])
    for name, mode in (("punktfeld.svg", "paper"), ("punktfeld-dark.svg", "night")):
        svg = pattern(mode)
        (site / "assets/logo" / name).write_text(svg)
        print(f"assets/logo/{name}: {len(svg) // 1024} KB, {svg.count('<circle')} dots")
