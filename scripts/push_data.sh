#!/bin/bash
# データを保存する。直前も「データ更新」なら上書きし、古いデータの履歴をためない
set -e
git add data docs
git diff --cached --quiet && exit 0
git fetch -q origin main
if [ "$(git log -1 --format=%s)" = "データ更新" ] && [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ]; then
  git commit -q --amend --reset-author -m "データ更新"; git push -q --force-with-lease origin HEAD:main
else
  git commit -qm "データ更新"; git pull -q --rebase origin main; git push -q origin HEAD:main
fi
