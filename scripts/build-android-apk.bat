@echo off
setlocal enabledelayedexpansion

echo === Building EyeCare 20:20 Web Bundle ===
call npm install || exit /b 1
call npm run build || exit /b 1

echo === Installing Capacitor 7 Android ===
call npm install --no-save @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7 || exit /b 1

if not exist "android" (
  call npx cap add android || exit /b 1
)
call npx cap sync android || exit /b 1

echo === Compiling Real Android Debug APK ===
cd android
call gradlew.bat assembleDebug --no-daemon || exit /b 1
cd ..

set APK_SRC=android\app\build\outputs\apk\debug\app-debug.apk
if not exist "%APK_SRC%" (
  echo ERROR: APK not found at %APK_SRC%
  exit /b 1
)

if not exist ".build-outputs" mkdir ".build-outputs"
if not exist "APK_DOWNLOAD" mkdir "APK_DOWNLOAD"
copy /Y "%APK_SRC%" ".build-outputs\app-debug.apk" >nul
copy /Y "%APK_SRC%" "APK_DOWNLOAD\app-debug.apk" >nul

echo === Done! Real APK copied to .build-outputs\app-debug.apk and APK_DOWNLOAD\app-debug.apk ===
dir APK_DOWNLOAD\app-debug.apk
