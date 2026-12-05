#!/usr/bin/env bash
# Veroeffentlicht die J.A.R.-Landingpage auf dem bestehenden Server unter :8081.
#
# Quelle ist der Repo-Klon /root/sites/jar-medical.tech (Branch website). Das
# ist die lokale Website: was hier liegt, geht raus. /root/sites/jar-konzept ist
# nur noch der Arbeitsordner, in dem entworfen wird; er wird nicht mehr
# ausgeliefert, damit es keine zwei Wahrheiten gibt.
#
# Die alten Unterseiten, Sonderordner und die 404 bleiben unangetastet - sie
# liegen bereits im Publish-Verzeichnis und werden nicht ueberschrieben.
# Kein git push, kein GitHub-Pages-Deploy.
set -euo pipefail

SRC=/root/sites/jar-medical.tech
PUB=/root/sites/jar-medical.tech-publish

# 1) Startseite und ihre Assets in das Publish-Verzeichnis spiegeln
cp "$SRC/index.html" "$PUB/index.html"
mkdir -p "$PUB/assets/fonts" "$PUB/assets/img" "$PUB/assets/video" "$PUB/assets/logos"

for f in site.css drum.css mittel.css mittel.js diagramm.html; do
  [ -e "$SRC/assets/$f" ] && cp "$SRC/assets/$f" "$PUB/assets/$f"
done

cp "$SRC"/assets/logos/* "$PUB/assets/logos/"
cp "$SRC"/assets/fonts/*.woff2 "$PUB/assets/fonts/"
cp "$SRC"/assets/img/*.webp "$PUB"/assets/img/ 2>/dev/null || true
cp "$SRC"/assets/img/*.jpg  "$PUB"/assets/img/ 2>/dev/null || true
cp "$SRC"/assets/video/*    "$PUB"/assets/video/

# 2) Vollstaendigkeit pruefen: jede referenzierte Datei muss existieren
missing=0
while read -r u; do
  [ -e "$PUB/$u" ] || { echo "FEHLT: $u"; missing=$((missing+1)); }
done < <(grep -oE 'assets/[A-Za-z0-9._/-]+' "$PUB/index.html" | sort -u)
[ "$missing" -eq 0 ] || { echo "Abbruch: $missing fehlende Assets"; exit 1; }

# 3) Dienst neu starten. Reload scheitert, weil in der Caddyfile `admin off` steht.
systemctl restart caddy-jar-medical.service
sleep 3
systemctl is-active --quiet caddy-jar-medical.service || { echo "Dienst nicht aktiv"; exit 1; }

# 4) Kurzpruefung
for p in / /presse.html /impressum.html /assets/video/hero-1440.mp4 \
         /assets/logos/unternehmertum.svg /assets/logos/gymnasium-neubiberg.svg; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:8081$p")
  printf '%-42s %s\n' "$p" "$code"
  [ "$code" = "200" ] || echo "  WARNUNG: erwartet 200"
done
echo "veroeffentlicht auf :8081"
