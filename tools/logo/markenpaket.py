"""Copy the logo files from Alex' brand kit (Nextcloud: 03 Medien/Logo/Current JAR Medical Logo) into the site.

The kit's SVGs already have the wordmark outlined, so they work as <img>. This script only adds role/title,
trims the empty margin around the horizontal lockups (so the logo fills the header height) and rounds numbers.

  python tools/logo/markenpaket.py <kit-dir> <site-dir>
"""
import re
import shutil
import sys
from pathlib import Path

kit, site = Path(sys.argv[1]), Path(sys.argv[2])
L, I, F = "01_Primary_Horizontal_Logos", "03_Icons_App_And_Avatars", "04_Web_Favicons"


def small(svg):
    return re.sub(r'="(-?\d+\.\d{3,})"', lambda n: f'="{float(n[1]):.2f}"', svg)


def build(src, dst, title=None, viewbox=None):
    svg = (kit / src).read_text()
    for bad in ("<script", "<text", "@import", "href=", "url(http"):
        if bad in svg:
            raise SystemExit(f"{src}: contains {bad!r}, check the file")
    svg = re.sub(r"<\?xml[^>]*>\s*", "", svg)
    if viewbox:
        x, y, w, h = viewbox
        svg = re.sub(r'viewBox="[^"]*"', f'viewBox="{x} {y} {w} {h}"', svg, count=1)
        svg = re.sub(r'(<svg[^>]*?)\swidth="[^"]*"', rf'\1 width="{w}"', svg, count=1)
        svg = re.sub(r'(<svg[^>]*?)\sheight="[^"]*"', rf'\1 height="{h}"', svg, count=1)
    if title:
        if "<title>" in svg:
            svg = re.sub(r"<title>[^<]*</title>", f"<title>{title}</title>", svg, count=1)
        else:
            svg = re.sub(r"(<svg[^>]*>)", rf"\1<title>{title}</title>", svg, count=1)
        if 'role="img"' not in svg:
            svg = svg.replace("<svg ", '<svg role="img" ', 1)
    svg = small(svg)
    (site / dst).write_text(svg)
    print(f"{dst}: {len(svg) // 1024} KB")


# Measured by rendering the 1500x420 lockup in Chrome: ink spans x 76..1311, y 59..356; a 4-unit margin keeps
# the dots' antialiasing intact.
CROP = (72, 55, 1243, 305)
build(f"{L}/jar-medical-horizontal-transparent-light.svg", "assets/logo/jar-logo.svg", "JAR medical", CROP)
build(f"{L}/jar-medical-horizontal-transparent-dark.svg", "assets/logo/jar-logo-dark.svg", "JAR medical", CROP)
build(f"{L}/jar-medical-horizontal-transparent-dark.svg", "assets/logo/jar-logo-film.svg", "JAR medical", CROP)
build(f"{L}/jar-medical-horizontal-mono-black.svg", "assets/logo/jar-logo-mono.svg", "JAR medical", CROP)
build(f"{I}/jar-icon-dark.svg", "assets/logo/jar-icon.svg", "JAR medical")
build(f"{F}/favicon.svg", "assets/favicon.svg")
for a, b in [("favicon-32x32.png", "favicon-32.png"), ("android-chrome-192x192.png", "favicon-192.png"),
             ("apple-touch-icon-180x180.png", "apple-touch-icon.png")]:
    shutil.copyfile(kit / F / a, site / "assets" / b)
    print(f"assets/{b}: copied")
