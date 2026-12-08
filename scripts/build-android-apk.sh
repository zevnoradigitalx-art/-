#!/usr/bin/env bash
set -euo pipefail

echo "=== Building EyeCare 20:20 Web Bundle ==="
npm install
npm run build

echo "=== Installing Capacitor 7 Android ==="
npm install --no-save @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7

if [ ! -d "android" ]; then
  npx cap add android
fi
npx cap sync android

echo "=== Compiling Real Android Debug APK ==="
cd android
chmod +x gradlew
./gradlew assembleDebug --no-daemon
cd ..

APK_SRC="android/app/build/outputs/apk/debug/app-debug.apk"
if [ ! -f "$APK_SRC" ]; then
  echo "ERROR: APK not found at $APK_SRC"
  exit 1
fi

mkdir -p .build-outputs APK_DOWNLOAD
cp "$APK_SRC" .build-outputs/app-debug.apk
cp "$APK_SRC" APK_DOWNLOAD/app-debug.apk

echo "=== Done! Real APK copied to: ==="
ls -lh .build-outputs/app-debug.apk APK_DOWNLOAD/app-debug.apk
