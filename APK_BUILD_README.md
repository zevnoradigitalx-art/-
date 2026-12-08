# EyeCare 20:20 — Permanent APK & Offline Build Guide

Because this AI Studio web workspace does not include Java/Android SDK compilers, no fake or 0-byte `.apk` file is placed in the repository. Instead, all build configuration and automation files are ready inside this downloaded ZIP:

- `capacitor.config.json` — Android app packaging configuration (`com.eyecare.twenty`)
- `.github/workflows/build-apk.yml` — Automatic cloud APK builder (GitHub Actions)
- `scripts/build-android-apk.bat` — One-click Windows APK build script
- `scripts/build-android-apk.sh` — One-click macOS/Linux APK build script

---

## Option 1: Free Cloud APK Build (No Android Studio Needed)

1. Extract this downloaded ZIP and upload the files to a new **GitHub** repository.
2. Open the **Actions** tab in your GitHub repository and run **Build EyeCare 20:20 Android Debug APK**.
3. Wait ~3 minutes for Gradle to compile the real APK.
4. Download **`EyeCare-20-20-debug-apk`** (`app-debug.apk`) directly from the **Artifacts** section and install it on your Android phone.

---

## Option 2: Build Real APK on Your Computer

Requirements: **Node.js 20+**, **Java JDK 21**, and **Android Studio / Android SDK (API 35)**.

- **Windows:** Double-click or run `scripts\build-android-apk.bat`
- **macOS / Linux:** Run `bash scripts/build-android-apk.sh`

The compiled real APK (> 1 MB) will be generated and copied automatically to:
- `.build-outputs/app-debug.apk`
- `APK_DOWNLOAD/app-debug.apk`

---

## Option 3: Permanent Offline PWA Without APK

1. Run `npm install && npm run build` to create the `dist/` folder.
2. Drag and drop `dist/` onto **Netlify Drop** (`https://app.netlify.com/drop`).
3. Open your permanent URL in Android Chrome and tap **Install App**—it runs offline via Service Worker with zero server dependency.
