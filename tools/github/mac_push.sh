#!/bin/sh
# 在 Mac 本機把 github 分支推到 GitHub 私人存放處的 main（Claude 工作區的網路不准推送）。
# 由 launchd 每 5 分鐘叫一次；沒有新版本就什麼都不做。紀錄在 .git/github_push.log。
cd "$(dirname "$0")/../.." || exit 1
L="$(git rev-parse --absolute-git-dir)/github_push.log"
loc=$(git rev-parse -q --verify refs/heads/github) || exit 0
rem=$(git rev-parse -q --verify refs/remotes/github/main 2>/dev/null)
[ "$loc" = "$rem" ] && exit 0
if out=$(git push -q github refs/heads/github:refs/heads/main 2>&1); then
  echo "$(date '+%F %T')	推送成功	$loc" >> "$L"
else
  echo "$(date '+%F %T')	推送失敗	$loc	$(echo "$out" | tail -1)" >> "$L"; exit 1
fi
