# CHARIT.AI Android

## Configuration

- App name: **CHARIT.AI**
- Android application ID: `com.charitai.app`
- Hosted application: `https://charit-ai.onrender.com`
- Native wrapper: Capacitor 7
- Required Node.js: 20 or newer
- Launcher icon source: `public/icons/charit-ai-icon.svg`
- Native splash source: generated from the official icon on a black background
- Web loading screen: uses `public/images/charit-ai-logo.svg`

The current Capacitor configuration opens the hosted application over HTTPS. An internet connection is required for sign-in, chat, uploads, and other server-backed features. The Android app is not an offline copy of the website.

## Build locally

Install Node.js 20+, Android Studio, and the Android SDK first.

```bash
npm install
npm run android:add
npm run android:assets
npm run android:sync
npm run android:open
```

Run the app on an Android emulator or a connected device from Android Studio.

To build a debug APK from the command line:

```bash
cd android
./gradlew assembleDebug
```

The APK is created at `android/app/build/outputs/apk/debug/app-debug.apk`.

## Automated build

The GitHub Actions workflow builds a debug APK for the open Android pull request. The artifact is named `charit-ai-android-debug` and is retained for 14 days. A successful debug build is for testing only; it is not a signed Play Store release.

## Validation still required before release

- Test the launcher icon and splash screen on real Android devices and different screen densities.
- Validate Android hardware-back navigation and external-link handling.
- Test sign-in, session persistence, chat, uploads, and notifications on real devices.
- Verify offline and weak-network behavior. The hosted app requires connectivity for server-backed features.
- Complete age-appropriate experience, privacy, consent, moderation, and store-policy reviews.
- Prepare a signed Android App Bundle (AAB) with a protected release key before Play distribution.

## Advertising status

Unity Ads is **not integrated**. A Unity Game ID alone does not enable ads. Before adding rewarded ads, implement and test the native SDK and server-verified reward callbacks. Never grant credits from a client-side button alone. Audience and age settings must accurately reflect the actual audience, and privacy requirements must be reviewed before release.
