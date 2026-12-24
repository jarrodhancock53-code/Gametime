#!/usr/bin/env bash
# debug build: full checks. release build (shrunk and signed): starts, draws, saves.
set -uo pipefail
adb install -r android/app/build/outputs/apk/debug/app-debug.apk && node test-android.mjs; A=$?
adb uninstall com.holychowder.game; adb logcat -c
adb install android/app/build/outputs/apk/release/app-release.apk || exit 1
adb shell am start -W -n com.holychowder.game/.MainActivity; sleep 12; adb exec-out screencap -p > shots/android-release.png
adb shell input keyevent 3; sleep 4; adb root; sleep 3
B=0; adb shell cat /data/data/com.holychowder.game/shared_prefs/CapacitorStorage.xml | grep -q holychowder.v1 && echo "ok   release build saves natively" || { echo "FAIL release build did not save"; B=1; }
if adb logcat -d | grep -E "FATAL EXCEPTION|E Capacitor"; then echo "FAIL release build crashed"; B=1; fi
exit $((A | B))
