# CHARIT.AI Android

This repository is preparing an Android shell around the existing CHARIT.AI web application.

## Current approach

- App name: **CHARIT.AI**
- Android application ID: `com.charitai.app`
- Existing web app: `https://charit-ai.onrender.com`
- Native wrapper: Capacitor 7 (Node.js 20+).
- Android launcher icon source: the approved official `public/icons/charit-ai-icon.svg` asset.
- Native splash artwork: generated from the same official icon on a black background.
- Web loading screen: uses the CHARIT.AI header logo on a full-screen black background.

The current configuration loads the hosted app over HTTPS. This means the first version requires an internet connection and uses the existing account/session system. It is not an offline bundle.

## Android build

The GitHub Actions workflow creates PNG icon/splash source assets from the official SVG, generates Android launcher/splash resources with Capacitor Assets, creates the native Android project, and builds a debug APK artifact.

For a local build on a computer with Node.js 20+, Android Studio, and the Android SDK:

```bash
npm install
mkdir -p resources
# Create resources/icon.png and resources/splash.png from public/icons/charit-ai-icon.svg
npx capacitor-assets generate --android
npm run android:add
npm run android:sync
npm run android:open
```

Then run it on an Android device or emulator from Android Studio.

## Remaining validation

- Confirm the Android launcher icon and splash artwork on multiple screen densities.
- Add a native navigation/back-button policy and offline/error screen.
- Test sign-in, session persistence, chat, uploads, and notifications on real Android devices.
- Complete age, privacy, consent, and store-policy review.
- Integrate and test rewarded ads only after those checks.
- Produce and sign an Android App Bundle (AAB) for Play distribution.

## Advertising status

Unity Ads is **not yet integrated**. The Unity Game ID is a project identifier, not sufficient proof that ads are ready. Before adding ads, implement and test the native Unity Ads SDK and server-verified rewarded callbacks. The app's audience/age settings and applicable privacy requirements must be settled first. Never grant message credits from a client-side button alone.
