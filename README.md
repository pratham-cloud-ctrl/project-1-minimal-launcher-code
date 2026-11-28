# Minimal Launcher

A text-first Android launcher built to make phone use more intentional. The interface replaces an icon grid with a quiet home screen, searchable app list, and configurable pauses before opening selected apps.

Created by Pratham using Android Studio and Gemini for development assistance. The interface uses React, TypeScript, and Tailwind CSS; Capacitor connects it to a native Java launcher plugin.

[Google Play](https://play.google.com/store/apps/details?id=com.pratham.launcher.minimal)

## Screenshots

Captured from a debug build of this source running on an Android 15 / API 35 emulator. These are emulator screenshots, not photographs or generated mockups. The app list reflects apps installed on the emulator.

Usage access was left disabled during capture, so the screen-time view shows an empty state. The original focus-timer and screen-time screens have a header that overlaps the app's custom status row on this emulator; the screenshots preserve that existing layout issue.

| Home | App list | Settings |
| --- | --- | --- |
| ![Minimal Launcher home screen](docs/screenshots/home.png) | ![Searchable app list](docs/screenshots/app-list.png) | ![Launcher settings](docs/screenshots/settings.png) |

| Onboarding | Focus timer | Screen time |
| --- | --- | --- |
| ![First-run onboarding](docs/screenshots/onboarding.png) | ![Focus session timer](docs/screenshots/focus-timer.png) | ![Screen-time analytics](docs/screenshots/screen-time.png) |

## Features

- Text shortcuts and a searchable app drawer, with per-app pinning and hiding.
- Optional breathing delays, hold-to-launch delays, mental-math challenges, and timed blocks for launches made through this launcher.
- Focus sessions and screen-time views.
- Adjustable typography and a guided onboarding flow.
- Native integration for launching installed apps, checking the default launcher, reading battery and Wi-Fi status, and requesting Android usage access.
- Preferences stored locally on the device.

The browser preview includes sample apps and app simulations. Android uses the installed app list and native launch intents. Screen-time data requires usage-access permission; an emulator without usage history may show little or no data. The notification-vault interface is present, but this source does not include an Android notification-listener service to intercept other apps' notifications. System-wide grayscale needs permissions unavailable to an ordinary app, so its settings fallback depends on the device. App-launch friction operates inside this launcher and is not an operating-system-wide app lock.

## Run locally

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No Gemini API key is needed for the launcher interface; `.env.example` is retained from the original AI Studio scaffold.

```sh
npm run lint
npm run build
```

`lint` runs the TypeScript checker. `build` checks TypeScript and creates the web assets in `dist/`.

## Run on Android

Install Android Studio, Android SDK Platform 36, and JDK 21. Set `ANDROID_HOME` or configure the SDK location in Android Studio.

```sh
npm ci
npm run android:build
npm run android:open
```

Open the **android/** project in Android Studio and run the `app` debug configuration on an emulator or device. Capacitor sync generates the copied web assets and Cordova compatibility project; these generated files are intentionally ignored by Git.

For a command-line debug build after syncing:

```sh
cd android
./gradlew assembleDebug
```

On Windows, use `gradlew.bat assembleDebug`. Android 7.0 / API 24 is the minimum supported version; the project targets API 36. Optional default-launcher and usage-access prompts can be dismissed to explore the interface.

## Project layout

```text
src/                    React interface, onboarding, settings, and feature screens
android/app/src/main/   Android manifest, Java plugin, activity, and resources
capacitor.config.ts     App identity and web-output configuration
docs/screenshots/       Screenshots captured from the running Android app
```

The old repository contained only an early Android wrapper at the root. This update restores the complete local project and places the native project under `android/`, as expected by Capacitor.

## Release provenance

Android application ID: `com.pratham.launcher.minimal`
Version name: **3.4.1** · Version code: **24**

On 28 November 2026, the original production AAB downloaded from Google Play Console was compared with the laptop's `android/app/build/outputs/bundle/release/app-release.aab`. Both were 3,173,753 bytes and had this SHA-256 checksum:

```text
549a00bd52ffd789c4c55d003d7f5dce795a309c546d5418a75733f92a36a13e
```

That check proves the saved local release artifact matches the uploaded production artifact. The screenshots and build checks here use a fresh debug build of the restored source; they do not claim a byte-for-byte reproduction of the signed production build or device-wide release qualification.

Signing keys, `key.properties`, environment secrets, local SDK paths, dependencies, and built APK/AAB files are excluded. A signed release requires the owner's existing upload key and a private `android/key.properties` file. Keep signing material outside version control.

## Checks performed

Checked on 28 November 2026:

- `npm ci`, `npm run lint`, and `npm run build` completed successfully.
- `npx cap sync android` and `gradlew.bat --no-daemon assembleDebug` completed successfully with JDK 21 and SDK 36.
- The debug APK installed and launched on an Android 15 / API 35 emulator. Onboarding, home, app list, shortcut pinning, settings, focus-timer, and screen-time views were inspected.
- The React and native Java application sources were checked against the laptop copy; only trailing whitespace was normalized. The npm package version was aligned with Android's `3.4.1` version name.

These checks cover building and basic navigation. They do not establish the effectiveness of the focus features or validate every permission-dependent feature on physical devices.
