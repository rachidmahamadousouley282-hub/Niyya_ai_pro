# CHARIT.AI iOS

## iOS platform

- App name: **CHARIT.AI**
- Bundle identifier: `com.charitai.app`
- Native wrapper: Capacitor 7
- Minimum supported iOS version: iOS 14 or newer (Capacitor 7 baseline)
- Frontend: bundled from `public/` into the app
- Backend and AI: `https://charit-ai.onrender.com` (internet required)

The iOS app shares the same bundled web interface and backend as Android. It is not a separate SwiftUI rewrite.

## Build on a Mac

Install Node.js 20+, Xcode, and CocoaPods (if required by the installed Capacitor tooling).

```bash
npm install
npm run android:assets
npm run ios:add
npx capacitor-assets generate --ios
npm run ios:sync
npm run ios:open
```

Select an iPhone simulator in Xcode and run the App scheme.

## Automated simulator build

GitHub Actions runs on macOS and creates an **unsigned iOS Simulator .app**, packaged as `charit-ai-ios-simulator`. This artifact is for the Xcode iOS Simulator only. It cannot be installed directly on a physical iPhone.

## Installing on a real iPhone

A physical-device build must be signed with an Apple development/distribution certificate and a matching provisioning profile. The practical distribution route is TestFlight or a properly signed development build. This requires access to a Mac/Xcode and an Apple Developer account; account ownership, signing credentials, payment, and publishing should be handled by the account's adult owner/guardian where required.

An unsigned simulator build or a renamed APK/IPA is not installable on an iPhone.

## Quick visual check on the iPhone

Until a signed native iOS build is available, open `https://charit-ai.onrender.com` in Safari, tap Share, then **Add to Home Screen**. This is the hosted web/PWA experience, not the bundled native iOS app. It is useful for checking layout and touch interactions on the iPhone screen.

## Validation before release

- Test on an iPhone running iOS 16.7.16 or later, including safe areas, keyboard, scrolling, navigation, and media uploads.
- Test sign-in/session persistence, chat, characters, community media, and weak-network behavior.
- Verify the production backend has the native app CORS/session changes deployed before relying on cross-origin API calls.
- Complete privacy, age-appropriate experience, moderation, consent, and App Store policy checks.
- Ads are not integrated; do not add ad SDKs until account ownership, age suitability, privacy disclosures, and consent requirements are reviewed.
