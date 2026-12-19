#!/bin/bash
# hole.sh ZIELVERZEICHNIS BASIS-URL datei1 datei2 ...  -> laedt per curl, protokolliert HTTP-Code und Groesse
set -u
ziel="$1"; basis="$2"; shift 2
mkdir -p "$ziel"
for f in "$@"; do
  o="$ziel/$(basename "$f")"
  r=$(curl -sS -m 120 --retry 2 -o "$o" -w '%{http_code} %{size_download}' "$basis/$f" 2>&1)
  echo "$r  $f"
done
