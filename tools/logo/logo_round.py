"""Rounded J.A.R. mark: the same wave dot field as logo_v2, clipped to a circle, with the dots rising into an
almost complete letter J (the tail of the hook fades back into the field).

  python logo_round.py sheet <out.html> <site-dir>     comparison sheet of variants
  python logo_round.py build <site-dir> <variant>      write assets/logo/jar-mark-rund*.svg + lockups
  python logo_round.py standard <site-dir> <variant>   make the round mark the site's logo: overwrite jar-logo*.svg,
                                                       jar-icon.svg and favicon.svg (the files every page links to)
"""
import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import logo_v2 as L  # noqa: E402  (field, cmap, STOPS, ALPHA, text_path, ROLE)


def _seg_dist(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)))
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy)), t


def j_strength(x, y, J):
    """0..1: how strongly the point (unit square, y down) belongs to the J stroke, with the tail fading out."""
    sx, top, bottom = J["stem_x"], J["top"], J["bottom"]
    cx, r = sx - J["hook_r"], J["hook_r"]
    stem_len = bottom - top
    arc_len = r * math.radians(J["sweep"])
    total = stem_len + arc_len
    # stem
    d_stem, t = _seg_dist(x, y, sx, top, sx, bottom)
    s_stem = t * stem_len
    # hook: arc around (cx, bottom) from angle 0 (the stem's foot) clockwise through the bottom to `sweep` degrees
    ang = math.degrees(math.atan2(y - bottom, x - cx))  # 0 = right, 90 = down (y down)
    if 0 <= ang <= J["sweep"]:
        d_arc = abs(math.hypot(x - cx, y - bottom) - r)
        s_arc = stem_len + r * math.radians(ang)
    else:
        end = math.radians(J["sweep"])
        ex, ey = cx + r * math.cos(end), bottom + r * math.sin(end)
        d_arc, s_arc = math.hypot(x - ex, y - ey), total
    d, s = (d_stem, s_stem) if d_stem <= d_arc else (d_arc, s_arc)
    w0, w1 = J["w0"], J["w1"]
    core = 1.0 if d <= w0 else max(0.0, 1.0 - (d - w0) / (w1 - w0))
    u = s / total  # 0 at the top of the stem, 1 at the tail
    fade = 1.0
    if u > J["fade_from"]:
        fade = 1.0 - (1.0 - J["tail"]) * (u - J["fade_from"]) / (1.0 - J["fade_from"])
    if u < J["top_soft"]:
        fade *= 0.75 + 0.25 * u / J["top_soft"]
    return core * fade


J_DEFAULT = dict(stem_x=0.62, top=0.18, bottom=0.60, hook_r=0.20, sweep=170, w0=0.035, w1=0.10,
                 fade_from=0.72, tail=0.25, top_soft=0.08)

VARIANTS = {
    "R5": dict(n=13, gain=1.2, field=0.55, jlo=0.78,
               J=dict(J_DEFAULT, stem_x=0.654, top=0.19, bottom=0.58, hook_r=0.23, sweep=165, w0=0.03, w1=0.09,
                      fade_from=0.78, tail=0.5)),
    "R6": dict(n=15, gain=1.25, field=0.55, jlo=0.78,
               J=dict(J_DEFAULT, stem_x=0.633, top=0.17, bottom=0.58, hook_r=0.24, sweep=165, w0=0.03, w1=0.08,
                      fade_from=0.78, tail=0.5)),
    "R7": dict(n=13, gain=1.2, field=0.62, jlo=0.74,
               J=dict(J_DEFAULT, stem_x=0.654, top=0.19, bottom=0.58, hook_r=0.23, sweep=165, w0=0.03, w1=0.09,
                      fade_from=0.7, tail=0.3)),
    "R8": dict(n=11, gain=1.15, field=0.55, jlo=0.78,
               J=dict(J_DEFAULT, stem_x=0.636, top=0.2, bottom=0.56, hook_r=0.25, sweep=160, w0=0.035, w1=0.1,
                      fade_from=0.78, tail=0.5)),
}


def rund_dots(x0, y0, size, v, mode):
    V = VARIANTS[v]
    n, J = V["n"], V["J"]
    z = L.field(n)
    step = size / n
    out = []
    R = 0.5
    for r in range(n):
        for c in range(n):
            ux, uy = (c + .5) / n, (r + .5) / n
            rr = math.hypot(ux - .5, uy - .5)
            if rr > R - 0.25 / n:
                continue
            js = j_strength(ux, uy, J)
            zf = float(z[r, c])
            # field dots stay in the grey half of the palette, J dots sit in the cobalt half and keep the wave texture
            h = max(V["field"] * zf, js * (V["jlo"] + (1 - V["jlo"]) * zf))
            rad = step * (0.13 + 0.30 * h ** 1.1) * V["gain"]
            rad = min(rad, step * 0.48)
            edge = min(1.0, max(0.55, (R - rr) / (1.6 / n)))  # dots shrink a little towards the rim
            rad *= edge
            cx, cy = x0 + step * (c + .5), y0 + step * (r + .5)
            if mode in ("ink", "white"):
                col, op = ("#000000" if mode == "ink" else "#FFFFFF"), min(1, (120 + 135 * h) / 255)
            else:
                col = "#%02x%02x%02x" % tuple(L.cmap(h, L.STOPS[mode]))
                a, b = L.ALPHA[mode]
                op = min(1, (a + b * h) / 255)
            out.append(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{rad:.2f}" fill="{col}" fill-opacity="{op:.2f}"/>')
    return "".join(out)


def mark(v, mode, bg=None, pad=0.0, title=True):
    S = 100.0
    inner = S * (1 - 2 * pad)
    back = f'<circle cx="50" cy="50" r="50" fill="{bg}"/>' if bg else ""
    t = "<title>JAR medical</title>" if title else ""
    role = 'role="img"' if title else 'aria-hidden="true"'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512" {role}>'
            f'{t}{back}{rund_dots(S * pad, S * pad, inner, v, mode)}</svg>')


def lockup(site, v, mode, title="JAR medical"):
    H, size, gap = 100.0, 46.0, 24.0
    words, end = L.text_path(site, [("JAR medical", 500, L.ROLE[mode]["main"])], H + gap, 50 + size * 0.355,
                             size, -0.025)
    W = round(end + 2, 1)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H:g}" width="{W * 4:g}" height="{H * 4:g}" '
            f'role="img"><title>{title}</title>{rund_dots(0, 0, H, v, mode)}{words}</svg>')


def sheet(out, site):
    rows = []
    for v in ["C", *VARIANTS]:
        cells = []
        for mode, bg in [("light", "#f4f4ee"), ("dark", "#0e1013")]:
            if v == "C":
                svg = L.mark("C", mode)
                lk = L.lockup(site, "C", mode)
            else:
                svg = mark(v, mode)
                lk = lockup(site, v, mode)
            big = svg.replace('width="512" height="512"', 'width="220" height="220"')
            sm = svg.replace('width="512" height="512"', 'width="48" height="48"')
            lk = lk.replace('width="', 'style="height:44px;width:auto" data-w="', 1)
            cells.append(f'<div class="c" style="background:{bg}">{big}<div>{sm}</div><div>{lk}</div></div>')
        icon = mark(v, "dark", "#0E1013", .1) if v != "C" else L.mark("C", "dark", "#0E1013", .14, 22)
        icon = icon.replace('width="512" height="512"', 'width="64" height="64"')
        rows.append(f'<h2>{v}{" (current square)" if v == "C" else ""}</h2><div class="r">{"".join(cells)}'
                    f'<div class="c" style="background:#fff">{icon}</div></div>')
    Path(out).write_text(f"""<!doctype html><meta charset="utf-8"><style>
body{{margin:0;padding:20px;font:13px system-ui;background:#e9e9e3;width:1300px}}h2{{margin:14px 0 6px;font-size:14px}}
.r{{display:grid;grid-template-columns:1fr 1fr 140px;gap:10px}}.c{{padding:18px;border-radius:6px;display:flex;gap:22px;align-items:center}}
</style>{''.join(rows)}""")


def build(site, v):
    site = Path(site)
    Lg = site / "assets/logo"
    files = {
        "jar-mark-rund.svg": mark(v, "light"),
        "jar-mark-rund-dark.svg": mark(v, "dark"),
        "jar-icon-rund.svg": mark(v, "dark", "#0E1013", .1),
        "jar-logo-rund.svg": lockup(site, v, "light"),
        "jar-logo-rund-dark.svg": lockup(site, v, "dark"),
    }
    for name, svg in files.items():
        (Lg / name).write_text(svg)
        print(f"assets/logo/{name}: {len(svg) // 1024} KB")


def standard(site, v):
    site = Path(site)
    Lg = site / "assets/logo"
    files = {
        "jar-logo.svg": lockup(site, v, "light"),
        "jar-logo-dark.svg": lockup(site, v, "dark"),
        "jar-logo-film.svg": lockup(site, v, "film"),
        "jar-logo-mono.svg": lockup(site, v, "ink"),
        "jar-icon.svg": mark(v, "dark", "#0E1013", .1),
    }
    for name, svg in files.items():
        (Lg / name).write_text(svg)
        print(f"assets/logo/{name}: {len(svg) // 1024} KB")
    (site / "assets/favicon.svg").write_text(mark(v, "light", "#FFFFFF", .08))
    print("assets/favicon.svg")


if __name__ == "__main__":
    cmd = {"sheet": sheet, "build": build, "standard": standard}.get(sys.argv[1])
    if cmd is None:
        sys.exit(f"unknown command {sys.argv[1]!r}: use sheet, build or standard")
    cmd(sys.argv[2], sys.argv[3])
