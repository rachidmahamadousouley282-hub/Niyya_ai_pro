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

## Unity Ads rewarded videos (Android)

The feature branch adds a native Unity Ads Android bridge using SDK **4.22.0**. The rewarded placement is configured in test mode:

- Android Game ID: `800484890`
- Rewarded Ad Unit ID: `e76a17e4-0673-4d65-babb-bf58aacba5cc`
- Dashboard label: `BP_Rewarded_Android`
- Test mode: enabled in the app code
- Reward: the existing server-side quota function grants 10 messages per verified completed ad, up to 5 ads per user per UTC day.

The website does not show Unity Ads; this integration is Android-native only.

**Reward security:** the Android completion callback never grants messages by itself. The app sends the user's ID as Unity's server ID, and the backend grants the reward only after a signed Unity server-to-server callback has been verified. Unity S2S callbacks are not enabled by default: the publisher must request activation from Unity Ads Support and receive its callback signing secret. Configure that secret on Render as `UNITYADS_S2S_SECRET`. The callback endpoint is:

```
https://charit-ai.onrender.com/api/ads/unity/s2s
```

Do not switch test mode off until the callback is enabled, the signature has been verified in a real test, and the ad placement is approved for the app's audience.

The app flags under-18 profiles as non-behavioral. A complete consent-management flow for regions and privacy frameworks requiring opt-in or opt-out is not yet implemented. Keep test mode enabled until the applicable privacy rules, Unity audience settings, app-store disclosures, and consent requirements have been reviewed and implemented.

## Account approval email

When the global AI ceiling is reached, new account registrations are marked `pending`. The member must finish the normal profile onboarding; the existing Dashboard > Profils à examiner queue then shows the email and lets an admin approve or reject the account. Pending accounts cannot start or send AI conversations.

To send the approval email automatically, configure these Render environment variables with a verified sender:

- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`

If they are missing, the dashboard still approves the account but reports that the email was not sent.

## Global AI capacity

Migration `0036_global_ai_daily_limit.sql` adds an atomic platform-wide limit of **10,000 AI responses per UTC day**. It counts free and VIP responses; failed generations release their reservation. Apply this migration to Neon before deploying the application changes. The limit resets automatically at 00:00 UTC.

## Signed public release

The debug APK workflow is for testing only. For a signed release, run the manual GitHub Actions workflow **CHARIT.AI Android signed release** after the release-signing secrets have been configured in the repository:

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

The workflow builds both a signed Android App Bundle (`.aab`) and a signed APK, then uploads them as a 14-day artifact. It does not publish to Google Play automatically.

Keep the release keystore private and backed up securely. The publication account and signing key should be managed by the adult who is legally responsible for the app. Never put the keystore or its passwords in source control, issues, or chat.

A signed package is not by itself launch approval: finish the age-appropriate experience, privacy policy, consent-management flow, Unity audience settings, real-device tests, and store disclosures first.
