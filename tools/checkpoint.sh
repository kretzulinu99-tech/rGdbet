#!/usr/bin/env bash
# Puncte de restaurare pentru modificările făcute în proiect.
#   tools/checkpoint.sh save "descriere"   -> salvează starea curentă
#   tools/checkpoint.sh list               -> listează punctele
#   tools/checkpoint.sh undo               -> revine la ultimul punct (starea de dinainte de ultima modificare)
#   tools/checkpoint.sh restore <id>       -> revine la punctul <id>
# Restaurarea își face singură un punct "inainte-de-restore", deci și ea poate fi anulată.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STORE="$ROOT/.checkpoints"
DIRS="app/src docs"
EXT='\.(js|css|html|kt|xml|json|md|kts|pro|properties)$'
cd "$ROOT"

files() { for d in $DIRS; do [ -d "$d" ] && find "$d" -type f | grep -E "$EXT"; done; }

save() {
  local id dir; id="$(date +%Y%m%d-%H%M%S)"
  dir="$STORE/$id"; mkdir -p "$dir"
  files | while read -r f; do mkdir -p "$dir/$(dirname "$f")"; cp -p "$f" "$dir/$f"; done
  echo "${1:-fara descriere}" > "$dir/.desc"
  # păstrăm doar ultimele 30
  ls -1 "$STORE" | head -n -30 | while read -r old; do rm -rf "$STORE/$old"; done
  echo "$id"
}

list() { for d in $(ls -1 "$STORE" 2>/dev/null); do echo "$d  $(cat "$STORE/$d/.desc")"; done; }

restore() {
  local id dir; id="$1"; dir="$STORE/$id"
  [ -d "$dir" ] || { echo "Punct inexistent: $id"; exit 1; }
  save "inainte-de-restore $id" >/dev/null
  # șterge fișierele create după punct
  files | while read -r f; do [ -f "$dir/$f" ] || rm -f "$f"; done
  # restaurează fișierele din punct
  (cd "$dir" && find . -type f ! -name .desc) | while read -r f; do mkdir -p "$(dirname "$f")"; cp -p "$dir/$f" "$f"; done
  echo "Restaurat: $id"
}

case "$1" in
  save) save "$2" ;;
  list) list ;;
  undo) last="$(ls -1 "$STORE" | tail -n 1)"; [ -n "$last" ] || { echo "Niciun punct"; exit 1; }; restore "$last" ;;
  restore) restore "$2" ;;
  *) sed -n 2,7p "$0" ;;
esac
