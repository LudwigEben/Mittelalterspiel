#!/bin/bash
# Listet den Dateibaum eines oeffentlichen GitHub-Repositorys ohne Blobs (partial clone, kein Checkout).
# Aufruf: baum.sh owner/repo  -> schreibt baeume/owner__repo.txt
set -u
P=/tmp/claude-0/s/338938882480/scratchpad/exp/proben/bild
r="$1"; host="${2:-https://github.com}"; d="$P/baeume/${r//\//__}"
if [ ! -d "$d/.git" ] && [ ! -f "$d/HEAD" ]; then
  timeout 300 git clone -q --filter=blob:none --no-checkout --depth 1 --bare "$host/$r" "$d" 2>&1 | tail -2
fi
if [ -f "$d/HEAD" ]; then
  git --git-dir="$d" ls-tree -r --name-only HEAD > "$P/baeume/${r//\//__}.txt" 2>/dev/null
  echo "$r: $(wc -l < "$P/baeume/${r//\//__}.txt") Dateien, HEAD $(git --git-dir="$d" rev-parse --short HEAD)"
else
  echo "$r: FEHLER (kein Zugriff oder nicht vorhanden)"
fi
