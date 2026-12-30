#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
cd "$(dirname "$0")/.."
mode=${1:-preview}
case "$mode" in preview|publish|rollback) ;; *) exit 2 ;; esac
source .secrets/credentials.env
target="$VPS_USER@$VPS_HOST"
../calisma-plani/yayin-kapisi "${LOLA_ARAC:?}" "$target" >&2
test "$(git branch --show-current)" = main
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)"
git diff --quiet HEAD -- deploy/song-lesson.sh backend/src/scripts/woodyLessonPlan.ts
git show origin/main:backend/src/scripts/woodyLessonPlan.ts |
  ssh -T -o BatchMode=yes -o StrictHostKeyChecking=yes -i "${SSH_KEY/#\~/$HOME}" "$target" \
    "export LC_ALL=C; cd /var/www/woody/backend && SONG_RELEASE=$mode bun -"

