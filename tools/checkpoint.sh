#!/usr/bin/env bash
# Puncte de restaurare pentru modificările făcute în proiect.
#   tools/checkpoint.sh save "descriere"   -> salvează starea curentă
#   tools/checkpoint.sh list               -> listează punctele
#   tools/checkpoint.sh undo               -> revine la ultimul punct COMPLET (starea de dinainte de ultima modificare)
#   tools/checkpoint.sh restore <id>       -> revine la punctul <id>
# Restaurarea își face singură un punct "inainte-de-restore", deci și ea poate fi anulată.
# Un punct e complet doar dacă are .desc (se scrie ultimul). Cele incomplete și alte foldere din .checkpoints
# (ex. png-backup-…) nu se restaurează niciodată: restaurarea ar șterge fișierele care lipsesc din ele.
set -e -o pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STORE="$ROOT/.checkpoints"
DIRS="app/src docs"
EXT='\.(js|css|html|kt|xml|json|md|kts|pro|properties)$'
cd "$ROOT"

files() { for d in $DIRS; do if [ -d "$d" ]; then find "$d" -type f | grep -E "$EXT"; fi; done; }

complete() { [[ "$1" =~ ^[0-9]{8}-[0-9]{6}$ ]] && [ -f "$STORE/$1/.desc" ]; }
points() { ls -1 "$STORE" 2>/dev/null | while read -r id; do if complete "$id"; then echo "$id"; fi; done; }

save() {
  local id dir keep; keep="$2"
  mkdir -p "$STORE"
  id="$(date +%Y%m%d-%H%M%S)"
  until mkdir "$STORE/$id" 2>/dev/null; do sleep 1; id="$(date +%Y%m%d-%H%M%S)"; done
  dir="$STORE/$id"
  files | tar -cf - -T - | tar -xpf - -C "$dir"
  echo "${1:-fara descriere}" > "$dir/.desc"
  # păstrăm doar ultimele 30 de puncte complete (niciodată nu ștergem punctul care se restaurează acum)
  points | head -n -30 | while read -r old; do if [ "$old" != "$keep" ]; then rm -rf "${STORE:?}/$old"; fi; done
  echo "$id"
}

list() {
  ls -1 "$STORE" 2>/dev/null | while read -r d; do
    if complete "$d"; then echo "$d  $(cat "$STORE/$d/.desc")"; else echo "$d  [ignorat: incomplet sau nu e punct de restaurare]"; fi
  done
}

restore() {
  local id dir; id="$1"; dir="$STORE/$id"
  [ -n "$id" ] && [ -d "$dir" ] || { echo "Punct inexistent: $id"; exit 1; }
  complete "$id" || { echo "Punct incomplet, nu îl restaurez (ar șterge fișiere): $id"; exit 1; }
  save "inainte-de-restore $id" "$id" >/dev/null
  # șterge fișierele create după punct
  files | while read -r f; do [ -f "$dir/$f" ] || rm -f "$f"; done
  # restaurează fișierele din punct
  (cd "$dir" && find . -type f ! -name .desc) | while read -r f; do mkdir -p "$(dirname "$f")"; cp -p "$dir/$f" "$f"; done
  echo "Restaurat: $id"
}

case "$1" in
  save) save "$2" ;;
  list) list ;;
  undo) last="$(points | tail -n 1)"; [ -n "$last" ] || { echo "Niciun punct complet"; exit 1; }; restore "$last" ;;
  restore) restore "$2" ;;
  *) sed -n 2,7p "$0" ;;
esac
