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
DATA=$(xcrun simctl get_app_container "$DEV" $ID data)
# prints one field of the save the app itself wrote natively, or "none"
field() { python3 - "$DATA/Library/Preferences/$ID.plist" "$1" <<'PY'
import json, plistlib, sys
try: print(json.loads(plistlib.load(open(sys.argv[1], 'rb'))['CapacitorStorage.holychowder.v1'])[sys.argv[2]])
except Exception as e: print('none')
PY
}
R1=$(field runs); C1=$(field coins); L1=$(field last); echo "native save: runs $R1, coins $C1, saved at $L1"
[ "$R1" = 1 ]; ok $? "the finished run is saved natively"
# Delete the web copy for real, reopen, leave again. A lost save would come back as 0 runs.
xcrun simctl terminate "$DEV" $ID; sleep 2
echo "web storage files before: $(find "$DATA" -path '*LocalStorage*' -type f | wc -l)"; rm -rf "$DATA/Library/WebKit" "$DATA/Library/Caches"; N=$(find "$DATA" -path '*LocalStorage*' -type f | wc -l); [ "$N" -eq 0 ]; ok $? "web copy deleted"
xcrun simctl launch "$DEV" $ID; sleep 10; xcrun simctl io "$DEV" screenshot shots/ios-4-restored.png
xcrun simctl launch "$DEV" com.apple.Preferences
for i in $(seq 15); do sleep 3; [ "$(field last)" != "$L1" ] && break; done # saving on the way out takes a while on a slow simulator
R2=$(field runs); C2=$(field coins); L2=$(field last); echo "after reopening: runs $R2, coins $C2, saved at $L2"
[ "$R2" = 1 ] && [ "$L2" != "$L1" ]; ok $? "progress survives losing web storage"
xcrun simctl spawn "$DEV" log show --last 6m --style compact --predicate 'eventMessage CONTAINS "HolyNative"' | grep HolyNative | sed 's/.*HolyNative/HolyNative/' | tee holy.txt | head -20
grep -q "consent status" holy.txt; ok $? "consent check runs"; grep -q "event run_end" holy.txt; ok $? "play stats counted"
# Four runs in, ads may load. Then start once more with a made-up Firebase project, to prove that does not stop the app.
xcrun simctl terminate "$DEV" $ID; P="$APP/GoogleService-Info.plist"
for kv in GOOGLE_APP_ID=1:123456789012:ios:0123456789abcdef GCM_SENDER_ID=123456789012 API_KEY=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA PROJECT_ID=made-up BUNDLE_ID=$ID; do plutil -replace "${kv%%=*}" -string "${kv#*=}" "$P"; done
python3 - "$DATA/Library/Preferences/$ID.plist" <<'PY'
import json, plistlib, sys
p = plistlib.load(open(sys.argv[1], 'rb')); d = json.loads(p['CapacitorStorage.holychowder.v1']); print('runs before last start:', d['runs'])
PY
xcrun simctl install "$DEV" "$APP"; xcrun simctl launch "$DEV" $ID; sleep 25; xcrun simctl io "$DEV" screenshot shots/ios-5-firebase.png
xcrun simctl spawn "$DEV" launchctl list | grep -q $ID; ok $? "starts with a Firebase project"
xcrun simctl spawn "$DEV" log show --last 1m --style compact --predicate 'eventMessage CONTAINS "HolyNative measurement"' | grep "measurement on" | grep -vq "no Firebase"; ok $? "Firebase switched on"
exit $F
