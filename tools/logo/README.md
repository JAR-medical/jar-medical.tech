# Logo-Dateien erzeugen

**Das Logo der Website kommt aus Alex' Markenpaket** (Nextcloud: `03 Medien/Logo/Current JAR Medical Logo`, Stand 7.12.2026,
9x9-Punktraster mit J und Plus). Uebernommen wird es mit

    python tools/logo/markenpaket.py "<Pfad zu Current JAR Medical Logo>" .

Das schreibt `jar-logo*.svg`, `jar-icon.svg`, `favicon.svg` und die PNG-Favicons; danach dieselben Dateien nach
`website-preview/assets/` kopieren.

Die Skripte unten sind die frueheren eigenen Entwuerfe. `logo_v2.py build` wuerde die Dateien des Markenpakets
ueberschreiben, also nicht mehr aufrufen; die runde Marke und das Punktfeld liegen unter eigenen Dateinamen. Grundlage ist
Alex' Wellenflaeche mit Farbverlauf aus dem Markenpaket; die Wortmarke ist Archivo aus `assets/fonts/`.

Benoetigt Python mit `numpy`, `fonttools` und `brotli` (fuer die woff2-Schrift). Aufruf vom Repo-Wurzelordner:

    python tools/logo/logo_v2.py build . C        # eckige Marke: jar-logo*.svg, jar-icon.svg, favicon.svg
    python tools/logo/logo_round.py build . R5    # runde Marke mit J: jar-mark-rund*.svg, jar-logo-rund*.svg, jar-icon-rund.svg
    python tools/logo/logo_muster.py .            # Hintergrund-Punktfeld: punktfeld.svg, punktfeld-dark.svg

`sheet <out.html> .` statt `build` erzeugt jeweils eine Vergleichsseite der Varianten.
