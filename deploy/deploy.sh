#!/usr/bin/env bash
# Markadan bagimsiz sablon deploy — lokalden calistirilir.
# Derlemeyi seçili işçi bilgisayarda yapar (lola-site-derle), kaynağı ve hazır çıktıyı VPS'e gönderir, PM2 ile (re)start eder.
#
# Slug ve portlar proje.json'dan; VPS bilgileri .secrets/credentials.env'den okunur.
#
#   ./deploy/deploy.sh                # full deploy (backend + admin + frontend)
#   ./deploy/deploy.sh backend        # sadece backend
#   ./deploy/deploy.sh admin          # sadece admin panel
#   ./deploy/deploy.sh --media-access # yalnız Nginx medya erişimini kurar, süreçleri yenilemez
#   ./deploy/deploy.sh frontend       # sadece frontend
#   ./deploy/deploy.sh backend admin  # birden fazla hedef
#   ./deploy/deploy.sh --yalniz-derle # derler, sunucuya hiçbir şey göndermez
#   ./deploy/deploy.sh --seed         # backend deploy + db:seed:nodrop (ilk kurulum)
#   ./deploy/deploy.sh --fresh-seed   # backend + DROP+seed (DIKKAT: prod data silinir)
#
export LC_ALL=C.UTF-8
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CRED="$ROOT/.secrets/credentials.env"
[[ -f "$CRED" ]] || { echo "❌ $CRED bulunamadi. deploy/credentials.env.example'i kopyalayip doldurun."; exit 1; }
# shellcheck disable=SC1090
set -a; source "$CRED"; set +a

# ─── proje.json'dan slug + portlar ──────────────────────────────────────────────
read_json() { python3 -c "import json,sys;d=json.load(open('$ROOT/proje.json'));print($1)"; }
SLUG="$(read_json "d['name']")"
BACKEND_PORT="$(read_json "d.get('ports',{}).get('backend','')")"
ADMIN_PORT="$(read_json "d.get('ports',{}).get('admin','')")"
FRONTEND_PORT="$(read_json "d.get('ports',{}).get('frontend','')")"

: "${VPS_USER:?credentials.env icinde VPS_USER yok}"
: "${VPS_HOST:?credentials.env icinde VPS_HOST yok}"
: "${SSH_KEY:?credentials.env icinde SSH_KEY yok}"
DEPLOY_PATH="${DEPLOY_PATH:-/var/www/$SLUG}"
BUN_BIN="${BUN_BIN:-/usr/local/bin/bun}"

SSH_TARGET="${VPS_USER}@${VPS_HOST}"
SSH_KEY_PATH="${SSH_KEY/#\~/$HOME}"
SSH_OPTS=(-i "$SSH_KEY_PATH" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10)

remote()    { ssh "${SSH_OPTS[@]}" "$SSH_TARGET" "$@"; }
remote_sh() { ssh "${SSH_OPTS[@]}" "$SSH_TARGET" 'bash -s'; }
say() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
ok()  { printf '   \033[1;32m✓\033[0m %s\n' "$*"; }

# ─── Argumanlar ─────────────────────────────────────────────────────────────────
MEDIA_ONLY=0
TARGETS=()
SEED_MODE=""
for arg in "$@"; do
  case "$arg" in
    backend|admin|frontend) TARGETS+=("$arg") ;;
    --media-access) MEDIA_ONLY=1 ;;
    all) TARGETS=(backend admin frontend) ;;
    --yalniz-derle) export YALNIZ_DERLE=1 ;;
    --seed)        SEED_MODE="nodrop" ;;
    --fresh-seed)  SEED_MODE="fresh" ;;
    *) echo "Bilinmeyen arguman: $arg"; exit 2 ;;
  esac
done
if (( MEDIA_ONLY && $# != 1 )); then echo "Use --media-access alone"; exit 2; fi
[[ ${#TARGETS[@]} -eq 0 ]] && TARGETS=(backend admin frontend)
has() { for t in "${TARGETS[@]}"; do [[ "$t" == "$1" ]] && return 0; done; return 1; }

# ─── 0. Tek kaynak: yalnız temiz ve GitHub ile aynı origin/main yayınlanır (K-004) ──────
# Kök neden (2026-12-19): betik yerel çalışma ağacını kopyalıyordu; canlıya git'te olmayan
# kod (c3db4d4) ve ayrı tutulan packages/ gitti. Artık commit'ten arşiv çıkarılır, REVISION yazılır.
git -C "$ROOT" fetch -q origin main
[[ "$(git -C "$ROOT" branch --show-current)" == main ]] || { echo "❌ Yalnız main yayımlanır"; exit 1; }
[[ -z "$(git -C "$ROOT" status --porcelain --untracked-files=no)" ]] || { echo "❌ Commit'lenmemiş değişiklik var"; exit 1; }
SHA="$(git -C "$ROOT" rev-parse HEAD)"
[[ "$SHA" == "$(git -C "$ROOT" rev-parse origin/main)" ]] || { echo "❌ HEAD origin/main ile aynı değil (önce push)"; exit 1; }
# Aynı sunucuya aynı anda tek yayın yapılır; kilit bu oturumda olmalıdır (K-041).
[[ "${YALNIZ_DERLE:-0}" == 1 ]] || "$ROOT/../calisma-plani/yayin-kapisi" "${LOLA_ARAC:?LOLA_ARAC gerekli}" "$SSH_TARGET" >/dev/null
SRC="$(mktemp -d "${TMPDIR:-/tmp}/woody-yayin.XXXXXX")"
trap 'rm -rf "$SRC"' EXIT
git -C "$ROOT" archive "$SHA" | tar -x -C "$SRC"
echo "$SHA" > "$SRC/REVISION"

echo "Proje: $SLUG → $SSH_TARGET:$DEPLOY_PATH  (hedefler: ${TARGETS[*]}, commit ${SHA:0:12})"

apply_media_access() {
  remote "python3 - '$DEPLOY_PATH' 'www-data'" < "$SRC/deploy/media-access.py"
}
if (( MEDIA_ONLY )); then
  [[ "${YALNIZ_DERLE:-0}" != 1 ]] || exit 2
  apply_media_access
  ok "Medya erişimi kuruldu ($SHA)"
  exit 0
fi

say "Derleme (işçi bilgisayarlar): ${TARGETS[*]}"
# ─── 0b. Derleme ─ işçide, çalışan sürüme ve koda dokunmadan ─────────────────────
# Sunucu 2026-12-24'e kadar kendisi derliyordu; derleme düşerse artık sunucuda hiçbir şey değişmez.
cd "$ROOT"
# Site sayfaları herkese açık API'den dolar; adres sunucudaki ayardan okunur, koda alan adı yazılmaz.
site="$(remote "sed -nE 's/^NEXT_PUBLIC_SITE_URL=\"?(https:[^\" ]+[^\"\/ ]).*/\1/p' '$DEPLOY_PATH/frontend/.env' '$DEPLOY_PATH/frontend/.env.local' 2>/dev/null | tail -n 1")"
api=(--genel "$BACKEND_PORT=$site" --kapali "$FRONTEND_PORT" --kapali "$ADMIN_PORT")
build() { lola-site-derle "$SSH_TARGET" "$DEPLOY_PATH" "$SHA" "$@" -- "$command"; }
# Yerel adresle derlenen site canonical, hreflang ve sitemap'te onu gösterir (8 Eylül 2026 olayı). Böyle bir çıktı alınmaz.
next='bun run build && if grep -rqE "\"https?://(localhost|127\.0\.0\.1)(:[0-9]+)?\"\.trim\(\)" .next/server/chunks .next/server/app; then echo "Derlemeye site adresi olarak yerel adres gömülmüş" >&2; exit 1; fi'
# İşler birbirinden bağımsızdır, boş işçilere paralel dağılır.
jobs=()
if has backend;  then command="bun run build" build backend/dist dist.yeni & jobs+=($!); fi
if has admin; then
  # The worker must use the server's public path, even if the caller has a local override.
  unset ADMIN_ASSET_PREFIX
  command="$next" build admin_panel/.next .next.yeni --env ADMIN_ASSET_PREFIX "${api[@]}" & jobs+=($!)
fi
if has frontend; then command="$next" build frontend/.next .next.yeni "${api[@]}" & jobs+=($!); fi
failed=0; for j in "${jobs[@]}"; do wait "$j" || failed=1; done
[[ "$failed" == 0 ]] || { echo "❌ Derleme başarısız, sunucu değişmedi"; exit 1; }
[[ "${YALNIZ_DERLE:-0}" != 1 ]] || { ok "Yalnız derlendi, sunucu değişmedi"; exit 0; }

if has admin; then
  remote "cd '$DEPLOY_PATH/admin_panel' && NODE_ENV=production node -" < "$SRC/deploy/verify-admin-assets.cjs"
fi

# ─── 1. Repo → VPS rsync ─────────────────────────────────────────────────────────
# --delete sunucuda yerelde olmayan her şeyi siler. Sunucuda üretilen yedekler (/backups)
# ve yerel araç çıktıları (/output, /.playwright-cli) hariç tutulur: 2026-09-26'da bir
# deploy, sunucudaki .next geri dönüş yedeklerini sildi.
say "Repo senkronizasyonu (rsync → $DEPLOY_PATH)"
remote "mkdir -p '$DEPLOY_PATH'"
rsync -avz --no-group --no-owner --no-perms --executability --delete \
  --exclude='.git/' \
  --exclude='node_modules/' \
  --exclude='/packages/' \
  --exclude='/node_modules' \
  --exclude='/docs' \
  --exclude='/backups' \
  --exclude='/output' \
  --exclude='/.playwright-cli' \
  --exclude='.next/' \
  --exclude='.next.previous/' \
  --exclude='.next.yeni/' \
  --exclude='dist.yeni/' \
  --exclude='.build-*/' \
  --exclude='dist/' \
  --exclude='.env' \
  --exclude='.env.local' \
  --exclude='.secrets/' \
  --exclude='*.private.json' \
  --exclude='backend/uploads/' \
  --exclude='frontend/public/media/' \
  --exclude='_referans/' \
  --exclude='*.log' \
  --exclude='*.tsbuildinfo' \
  --exclude='.DS_Store' \
  -e "ssh ${SSH_OPTS[*]}" \
  "$SRC/" "$SSH_TARGET:$DEPLOY_PATH/"
# Kaynak calisma dizininin modu (ornegin mktemp worktree 0700) rsync ile hedef
# kokune tasinabilir. Nginx'in /media ve /uploads aliaslarina ulasabilmesi icin
# deploy kokunun her senaryoda gecilebilir kalmasini garanti et.
remote "chmod 755 '$DEPLOY_PATH'"
apply_media_access
ok "Senkronize edildi"

# ─── 2. Paketler ─ çalışan sürümün yanında kilitten temiz kurulur ────────────────
# Ortak kaynak (packages/) da onlarla taşınır. Yeni backend'in modülleri geçişten önce sunucuda yüklenerek denenir.
say "Paketler"
BUN_BIN="$BUN_BIN" lola-paketler "$SSH_TARGET" "$DEPLOY_PATH" "$SHA"
if has backend; then remote "BUN_BIN='$BUN_BIN' bash '$DEPLOY_PATH/.paketler/tasi.sh' dene backend dist.yeni"; fi

# ─── 2b. Referans medyasını CDN'den DOĞRUDAN sunucuya indir (git/rsync'te yok) ────
if has frontend || has backend; then
say "Medya cekiliyor (CDN → VPS, fetch-media.sh)"
remote_sh <<BASH
set -uo pipefail
cd "$DEPLOY_PATH"
bash deploy/fetch-media.sh || echo "UYARI: bazı medya indirilemedi (tekrar deploy ile denenir)"
BASH
ok "Medya hazir"
fi

start_app() {
  local suffix="$1" port="$2"
  remote_sh <<BASH
set -euo pipefail
cd "$DEPLOY_PATH"
pm2 delete "${SLUG}-${suffix}" 2>/dev/null || true
BUN_BIN="$BUN_BIN" pm2 start ecosystem.config.cjs --only "${SLUG}-${suffix}" --update-env
pm2 save
# Port acilana kadar ~60sn bekle (buyuk backend/Next build'leri 3sn'de bind etmez — yanlis-negatif onlenir)
ok_port=0
for i in \$(seq 1 30); do
  sleep 2
  if ss -ltnp 2>/dev/null | grep -q ":${port}"; then ok_port=1; break; fi
  # PM2 process erkenden cokerse (errored/stopped) beklemeden cik
  st=\$(pm2 jlist 2>/dev/null | python3 -c "import json,sys;d=json.load(sys.stdin);print(next((a['pm2_env']['status'] for a in d if a['name']=='${SLUG}-${suffix}'),'?'))" 2>/dev/null || echo '?')
  if [ "\$st" = "errored" ] || [ "\$st" = "stopped" ]; then break; fi
done
if [ "\$ok_port" -ne 1 ]; then echo "❌ ${suffix} portu ${port} 60sn icinde acilmadi (durum: \${st:-?})"; pm2 logs "${SLUG}-${suffix}" --lines 40 --nostream; exit 1; fi
echo "  → port ${port} OK"
BASH
}

# ─── 2c. Geçiş ─ bundan sonra bir adım düşerse çıktılar ve paketler birlikte geri konur ──
roll_back() {
  local code=$?
  rm -rf "$SRC"
  [[ "$code" != 0 ]] || return 0
  echo "❌ Yayın tamamlanamadı, önceki sürüme dönülüyor"
  remote_sh <<BASH || echo "❌ Önceki sürüm açılmadı, hemen bakılmalı"
set -euo pipefail
cd "$DEPLOY_PATH"
bash .paketler/tasi.sh geri
put_back() { if [ -d "\$1.previous" ]; then rm -rf "\${1:?}"; mv "\$1.previous" "\$1"; fi; }
put_back backend/dist; put_back admin_panel/.next; put_back frontend/.next
bash .paketler/tasi.sh temizle
for s in backend admin frontend; do
  pm2 delete "${SLUG}-\$s" >/dev/null 2>&1 || true
  BUN_BIN="$BUN_BIN" pm2 start ecosystem.config.cjs --only "${SLUG}-\$s" --update-env >/dev/null
done
pm2 save >/dev/null
for port in $BACKEND_PORT $ADMIN_PORT $FRONTEND_PORT; do
  curl -sS --retry 30 --retry-delay 1 --retry-connrefused -m 20 -o /dev/null "http://127.0.0.1:\$port/"
done
echo "  önceki sürüm çalışıyor"
BASH
  exit "$code"
}
trap roll_back EXIT
remote "cd '$DEPLOY_PATH' && rm -rf backend/dist.previous admin_panel/.next.previous frontend/.next.previous && bash .paketler/tasi.sh gec"

# ─── 3. Backend ──────────────────────────────────────────────────────────────────
if has backend; then
  say "Backend devreye alma"
  remote_sh <<BASH
set -euo pipefail
cd "$DEPLOY_PATH/backend"
test -n "\$(ls -A dist.yeni)"
if [ -d dist ]; then mv dist dist.previous; fi
mv dist.yeni dist
$BUN_BIN scripts/apply-commerce-refund-ledger.ts
$BUN_BIN scripts/apply-lead-followups.ts
BASH
  ok "Backend çıktısı yerinde"

  if [[ "$SEED_MODE" == "fresh" ]]; then
    say "DB seed (FRESH — DROP + recreate)"
    remote_sh <<BASH
set -euo pipefail
cd "$DEPLOY_PATH/backend"
ALLOW_DROP=true $BUN_BIN run db:seed
BASH
    ok "DB fresh seed tamam"
  elif [[ "$SEED_MODE" == "nodrop" ]]; then
    say "DB seed (no-drop)"
    remote_sh <<BASH
set -euo pipefail
cd "$DEPLOY_PATH/backend"
$BUN_BIN run db:seed:nodrop
BASH
    ok "DB seed tamam"
  fi

  say "PM2 (re)start — backend"
  start_app backend "$BACKEND_PORT"
  ok "Backend calisiyor"
fi

# ─── 4. Admin panel ──────────────────────────────────────────────────────────────
if has admin; then
  say "Panel devreye alma"
  remote_sh <<BASH
set -euo pipefail
bash "$DEPLOY_PATH/deploy/activate-next.sh" "$DEPLOY_PATH" admin_panel "${SLUG}-admin" "$BUN_BIN"
BASH
  ok "Panel çıktısı yerinde"
  say "PM2 (re)start — admin"
  start_app admin "$ADMIN_PORT"
  ok "Admin calisiyor"
fi

# ─── 5. Frontend ─────────────────────────────────────────────────────────────────
if has frontend; then
  say "Site devreye alma"
  remote_sh <<BASH
set -euo pipefail
bash "$DEPLOY_PATH/deploy/activate-next.sh" "$DEPLOY_PATH" frontend "${SLUG}-frontend" "$BUN_BIN"
BASH
  ok "Site çıktısı yerinde"
  say "PM2 (re)start — frontend"
  start_app frontend "$FRONTEND_PORT"
  ok "Frontend calisiyor"
fi

# ─── 6. Sonuc ─ yanıtlar doğrulanır, sonra önceki sürüm silinir ─────────────────
say "Canlı denetim"
remote "set -e; curl -fsS --retry 10 --retry-all-errors -m 20 -o /dev/null http://127.0.0.1:$BACKEND_PORT/api/health
curl -fsSL --retry 10 --retry-all-errors -m 20 -o /dev/null http://127.0.0.1:$FRONTEND_PORT/
curl -fsSL --retry 10 --retry-all-errors -m 20 -o /dev/null http://127.0.0.1:$ADMIN_PORT/"
trap 'rm -rf "$SRC"' EXIT
remote "cd '$DEPLOY_PATH' && rm -rf backend/dist.previous admin_panel/.next.previous frontend/.next.previous && bash .paketler/tasi.sh temizle"
ok "Sağlam"
say "PM2 listesi"
remote 'pm2 list' || true
echo
echo "✅ Deploy tamam: $SLUG"
echo "   Production .env / domain ayarlari nginx + her app'in .env'i ile yonetilir (deploy/README.md)."
