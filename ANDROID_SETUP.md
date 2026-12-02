# CHARIT.AI Android

This repository is preparing an Android shell around the existing CHARIT.AI web application.

## Current approach

- App name: **CHARIT.AI**
- Android application ID: `com.charitai.app`
- Existing web app: `https://charit-ai.onrender.com`
- Native wrapper: Capacitor 7 (keeps compatibility with the repository's Node.js 20 runtime).
- Existing web identity and logo remain owned by the current web UI. The Android launcher icon and native splash artwork must be generated from the approved CHARIT.AI logo before release.

The current configuration loads the hosted app over HTTPS. This means the first version requires an internet connection and uses the existing account/session system. It is not an offline bundle.

## Generate the Android project

On a computer with Node.js 20+, Android Studio, and the Android SDK installed:

```bash
npm install
npm run android:add
npm run android:sync
npm run android:open
```

Then run it on an Android device or emulator from Android Studio.

## Branding checklist

- Keep the CHARIT.AI logo and wordmark in the top home header.
- Use the same approved logo centered on the native launch/splash screen.
- Use the same logo as the Android launcher icon, with Android adaptive-icon safe margins.
- Keep the existing dark visual identity (`#080808` background).
- Do not substitute a generic Capacitor icon.

## Advertising status

Unity Ads is **not yet integrated**. The Unity Game ID is a project identifier, not sufficient proof that ads are ready. Before adding ads, implement and test the native Unity Ads SDK and server-verified rewarded callbacks. The app's audience/age settings and applicable privacy requirements must be settled first. Never grant message credits from a client-side button alone.

## Release blockers

- Generate and commit the native `android/` project.
- Create launcher and splash assets from the approved logo.
- Add a native navigation/back-button policy and offline/error screen.
- Test sign-in, session persistence, chat, uploads, and notifications on real Android devices.
- Complete age, privacy, consent, and store-policy review.
- Integrate and test rewarded ads only after those checks.
- Produce and sign an Android App Bundle (AAB) for Play distribution.
