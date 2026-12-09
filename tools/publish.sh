#!/usr/bin/env bash
# Veroeffentlicht die J.A.R.-Website auf diesem Server unter :8081.
#
# Quelle ist der Repo-Klon /root/sites/jar-medical.tech (was hier liegt, geht
# raus). Ziel ist /root/sites/jar-medical.tech-publish, der Caddy-Root fuer
# :8081 und :8082. Kein git push, kein GitHub-Pages-Deploy.
#
# Gespiegelt wird die ganze Website, nicht nur die Startseite: seit dem Umbau
# gibt es neue Seiten (lagebild.html, sprachmodell.html) und neue Ordner
# (assets/video/ablauf/, assets/img/system/), die sonst fehlen wuerden.
#
# OHNE --delete. Im Publish-Verzeichnis liegen Dateien, die es im Repo nicht
# (mehr) gibt; die koennen von Unterseiten noch gebraucht werden, und ein
# Loeschen waere nicht rueckgaengig zu machen. Was dazukommt oder sich
# aendert, wird ueberschrieben - was nur dort liegt, bleibt liegen.
set -euo pipefail

SRC=/root/sites/jar-medical.tech
PUB=/root/sites/jar-medical.tech-publish

# 1) Website spiegeln, ohne Werkzeug und ohne Git
rsync -a \
  --exclude='.git/' --exclude='node_modules/' --exclude='.github/' \
  --exclude='tests/' --exclude='test-results/' --exclude='playwright-report/' \
  --exclude='*.mjs' --exclude='package.json' --exclude='package-lock.json' \
  --exclude='.DS_Store' --exclude='*.zip' \
  "$SRC"/ "$PUB"/

# 2) Vollstaendigkeit: jede lokal referenzierte Datei der Startseite und der
#    neuen Unterseiten muss im Publish-Verzeichnis liegen.
missing=0
for page in index.html lagebild.html sprachmodell.html team.html \
            katastrophenschutz.html rettungsdienst.html krankenhaus.html \
            pflegedienst.html mitmachen.html; do
  [ -e "$PUB/$page" ] || { echo "FEHLT: $page"; missing=$((missing+1)); continue; }
  while read -r u; do
    case "$u" in http*|"#"*|mailto:*|tel:*|data:*) continue ;; esac
    u="${u%%\?*}"; u="${u%%#*}"
    [ -z "$u" ] && continue
    [ -e "$PUB/${u#/}" ] || { echo "FEHLT ($page): $u"; missing=$((missing+1)); }
  done < <(grep -oE '(src|href|poster|data-hd|data-sd)="[^"]+"' "$PUB/$page" \
           | sed -E 's/^[a-z-]+="//; s/"$//' | sort -u)
done
[ "$missing" -eq 0 ] || { echo "Abbruch: $missing fehlende Verweise"; exit 1; }

# 3) Dienst neu starten. Reload scheitert, weil in der Caddyfile `admin off` steht.
systemctl restart caddy-jar-medical.service
sleep 3
systemctl is-active --quiet caddy-jar-medical.service || { echo "Dienst nicht aktiv"; exit 1; }

# 4) Kurzpruefung ueber beide Ports
for port in 8081 8082; do
  for p in / /lagebild.html /sprachmodell.html /presse.html /team.html \
           /katastrophenschutz.html /rettungsdienst.html /krankenhaus.html \
           /pflegedienst.html /mitmachen.html \
           /assets/video/hero-portrait-1152.mp4 /assets/video/hero-3840.mp4 \
           /assets/video/hero-1920-hq.mp4 /assets/video/ablauf/1-sprechen-1920.mp4 \
           /assets/logos/unternehmertum.svg; do
    code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port$p")
    printf '%-6s %-44s %s\n' ":$port" "$p" "$code"
    [ "$code" = "200" ] || echo "  WARNUNG: erwartet 200"
  done
done
echo "veroeffentlicht auf :8081 und :8082"
