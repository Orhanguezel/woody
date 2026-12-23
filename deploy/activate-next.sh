#!/usr/bin/env bash
# Hazır .next.yeni çıktısını devreye alır. Bir adım düşerse önceki sürüm geri konur.
export LC_ALL=C
set -euo pipefail
root="$1" app="$2" process="$3" bun_bin="$4"
cd "$root/$app"
test -s .next.yeni/BUILD_ID
broken="$(find .next.yeni -xtype l -print -quit)"
[[ -z "$broken" ]] || { echo "❌ Çıktıda kurulu olmayan pakete bağlantı var: $broken" >&2; exit 1; }
activating=0
cleanup() {
  code=$?
  if [[ "$code" -ne 0 && "$activating" -eq 1 && -d "$root/$app/.next.previous" ]]; then
    rm -rf "$root/$app/.next"
    mv "$root/$app/.next.previous" "$root/$app/.next"
    pm2 restart "$process" || true
  fi
  exit "$code"
}
trap cleanup EXIT
rm -rf .next.previous
pm2 stop "$process" || true
if [[ -d .next ]]; then mv .next .next.previous; fi
activating=1
mv .next.yeni .next
cd "$root"
BUN_BIN="$bun_bin" pm2 start ecosystem.config.cjs --only "$process" --update-env
activating=0
