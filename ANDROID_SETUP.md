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

The Android app packages the frontend from `public/` inside the APK. Capacitor does not open the hosted website as its main screen. The app still needs an internet connection for sign-in, characters, chat, community content, uploads, and other server-backed features.

The bundled Android origin is `https://localhost`. API calls are sent to `https://charit-ai.onrender.com/api`; the website continues to use its same-origin `/api` routes. The server allows credentialed CORS requests only from the explicit native origin configured by `CAPACITOR_APP_ORIGINS` (default: `https://localhost`). Production session cookies use `SameSite=None; Secure` so the Android WebView can send them to the API. Do not add wildcard CORS origins.

The bundled frontend is still the existing web UI running inside Capacitor's Android WebView, not a separately rewritten native Jetpack Compose interface.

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
- Test sign-in, session persistence (including third-party cookie behavior), chat, community media, uploads, live community events, and notifications on real devices.
- Verify offline and weak-network behavior. The hosted app requires connectivity for server-backed features.
- Complete age-appropriate experience, privacy, consent, moderation, and store-policy reviews.
- Prepare a signed Android App Bundle (AAB) with a protected release key before Play distribution.

## Advertising status

Unity Ads is **not integrated**. A Unity Game ID alone does not enable ads. Before adding rewarded ads, implement and test the native SDK and server-verified reward callbacks. Never grant credits from a client-side button alone. Audience and age settings must accurately reflect the actual audience, and privacy requirements must be reviewed before release.
