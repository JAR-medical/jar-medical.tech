# Logo-Dateien erzeugen

Alle Logo-Dateien in `assets/logo/` und `assets/favicon.svg` entstehen aus diesen Skripten. Grundlage ist
Alex' Wellenflaeche mit Farbverlauf aus dem Markenpaket; die Wortmarke ist Archivo aus `assets/fonts/`.

Benoetigt Python mit `numpy`, `fonttools` und `brotli` (fuer die woff2-Schrift). Aufruf vom Repo-Wurzelordner:

    python tools/logo/logo_v2.py build . C        # eckige Marke: jar-logo*.svg, jar-icon.svg, favicon.svg
    python tools/logo/logo_round.py build . R5    # runde Marke mit J: jar-mark-rund*.svg, jar-logo-rund*.svg, jar-icon-rund.svg
    python tools/logo/logo_round.py standard . R5 # runde Marke als Standard: jar-logo*.svg, jar-icon.svg, favicon.svg
    python tools/logo/logo_muster.py .            # Hintergrund-Punktfeld: punktfeld.svg, punktfeld-dark.svg

`sheet <out.html> .` statt `build` erzeugt jeweils eine Vergleichsseite der Varianten.

Seit Dezember 2026 ist die runde Marke (R5) das Logo der Website: `standard` ueberschreibt die Dateien, auf die alle
Seiten verweisen. Die PNG-Favicons danach mit `tools/logo/favicons.mjs` neu rendern.
