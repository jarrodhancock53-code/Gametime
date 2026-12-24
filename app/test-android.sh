#!/usr/bin/env bash
# debug build: full checks. release build (shrunk and signed): starts, draws, saves.
set -uo pipefail
# The emulator draws in software: use a smaller screen and let the phone finish starting up first.
adb shell wm size 720x1600; adb shell wm density 280; adb shell settings put global hide_error_dialogs 1
for i in $(seq 24); do L=$(adb shell cat /proc/loadavg | cut -d. -f1); [ "$i" -gt 6 ] && [ "${L:-9}" -lt 4 ] && break; sleep 5; done; echo "phone settled, load $L"; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null
adb install -r android/app/build/outputs/apk/debug/app-debug.apk && node test-android.mjs; A=$?
adb uninstall com.holychowder.game; adb logcat -c
adb install android/app/build/outputs/apk/release/app-release.apk || exit 1
adb shell am start -W -n com.holychowder.game/.MainActivity; sleep 15; adb exec-out screencap -p > shots/android-release.png
adb shell input keyevent 3; sleep 4; adb root; sleep 3
adb logcat -d -s HolyNative | grep "measurement on" | grep -vq "no Firebase" && echo "ok   release build starts with a Firebase project" || { echo "FAIL release build: Firebase"; adb logcat -d -s HolyNative; C=1; }
B=${C:-0}; adb shell cat /data/data/com.holychowder.game/shared_prefs/CapacitorStorage.xml | grep -q holychowder.v1 && echo "ok   release build saves natively" || { echo "FAIL release build did not save"; B=1; }
if adb logcat -d | grep -E "FATAL EXCEPTION|E Capacitor" | grep -v "Error injecting safe area CSS"; then echo "FAIL release build crashed"; adb logcat -d -s AndroidRuntime | tail -40; B=1; fi
exit $((A | B))
