#!/usr/bin/env bash
# Starts the app on an iPhone simulator, checks it runs and saves, and takes pictures.
set -uo pipefail
APP=$1; ID=com.holychowder.game; mkdir -p shots; F=0
ok() { if [ "$1" = 0 ]; then echo "ok   $2"; else echo "FAIL $2"; F=1; fi; }
DEV=$(xcrun simctl list devices available | grep -E 'iPhone .*Pro Max' | tail -1 | grep -oE '[0-9A-F-]{36}'); xcrun simctl list devices | grep "$DEV"
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b > /dev/null; xcrun simctl install "$DEV" "$APP"; ok $? "installs"
xcrun simctl launch "$DEV" $ID; ok $? "launches"; for i in 1 2 3; do sleep 8; xcrun simctl io "$DEV" screenshot shots/ios-$i.png; done
xcrun simctl spawn "$DEV" launchctl list | grep -q $ID; ok $? "still running after 24 seconds"
xcrun simctl launch "$DEV" com.apple.Preferences; sleep 5
DATA=$(xcrun simctl get_app_container "$DEV" $ID data); saved() { plutil -convert xml1 -o - "$DATA/Library/Preferences/$ID.plist" 2>/dev/null; }
saved | grep -q 'holychowder.v1'; ok $? "saves natively when you leave the app"
# wipe the web copy, plant a known save natively, reopen: the game must pick it up
xcrun simctl terminate "$DEV" $ID; sleep 1; rm -rf "$DATA/Library/WebKit"
xcrun simctl spawn "$DEV" defaults write $ID CapacitorStorage.holychowder.v1 -string '{"v":1,"coins":4321,"level":4,"runs":5,"last":4102444800000,"skins":["sailor","guard"],"skin":"guard"}'
xcrun simctl launch "$DEV" $ID; sleep 9; xcrun simctl io "$DEV" screenshot shots/ios-4-restored.png
xcrun simctl launch "$DEV" com.apple.Preferences; sleep 5; xcrun simctl spawn "$DEV" defaults read $ID | grep -oE 'coins[^,]{0,12}' ; xcrun simctl spawn "$DEV" defaults read $ID | grep -qE 'coins[^0-9]{1,4}4321.*level[^0-9]{1,4}4'; ok $? "progress survives losing web storage"
exit $F
