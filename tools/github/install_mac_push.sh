#!/bin/sh
# 在 Mac 終端機執行一次：裝好「每 5 分鐘推送 GitHub」的系統排程（launchd），並立刻推第一次。
# 移除：launchctl bootout gui/$(id -u)/tw.daozang.gitpush; 再刪 LaunchAgents 裡的同名 plist。
set -e
R="$(cd "$(dirname "$0")/../.." && pwd)"
LA="$HOME/Library/LaunchAgents"; P="$LA/tw.daozang.gitpush.plist"
mkdir -p "$LA"
cat > "$P" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>tw.daozang.gitpush</string>
<key>ProgramArguments</key><array><string>/bin/sh</string><string>$R/tools/github/mac_push.sh</string></array>
<key>StartInterval</key><integer>300</integer>
<key>RunAtLoad</key><true/>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string></dict>
</dict></plist>
PL
launchctl bootout "gui/$(id -u)/tw.daozang.gitpush" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$P"
echo "node：$(node -v 2>/dev/null || echo 沒裝)"
sleep 8
tail -1 "$R/.git/github_push.log" 2>/dev/null || echo "還沒有推送紀錄，稍等再看"
