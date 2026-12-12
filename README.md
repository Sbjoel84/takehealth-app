# TakeHealth mobile

The TakeHealth app for iOS and Android, built with React Native and Expo SDK 58. It runs in Expo Go.

This folder is separate from the web app in the repository root. Lovable syncs the root, so keep the
mobile app in here with its own `package.json`.

## Run it on your phone

You need Node.js 22.13 or newer (24.3 or newer on version 24).

1. Install **Expo Go** from the App Store or Google Play.
2. In this folder, run:

   ```sh
   npm install
   npm start
   ```

3. Keep the phone and computer on the same Wi-Fi.
   - **Android:** open Expo Go and scan the QR code.
   - **iPhone:** run `npx expo login` on the computer and sign in to the same account in Expo Go, then
     scan the QR code with the Camera app.

If the phone can't connect, run `npx expo start --tunnel`.

Expo Go from the stores supports one SDK version at a time. When it moves past SDK 58, run
`npx expo install expo@latest --fix` to catch up.

## Checks

```sh
npm run typecheck
npm test
npm run doctor
```

On Windows, if tests fail with "Preset jest-expo not found", install the
[Microsoft Visual C++ Redistributable (x64)](https://aka.ms/vs/17/release/vc_redist.x64.exe). Jest's
native resolver needs it.

## Where things are

| Path             | What it holds                                                   |
| ---------------- | --------------------------------------------------------------- |
| `src/app`        | Screens. Each file is a route (Expo Router).                    |
| `src/components` | Shared interface pieces. `icons.ts` lists the icons in use.     |
| `src/lib`        | Facility matching, the on-device store, formatting, summaries.  |
| `src/data`       | Types and the fictional demo data.                              |
| `src/theme.ts`   | Colours, fonts and corner sizes, matched to the web app.        |

## Before a real release

This is a prototype with fictional facilities and no backend.

- **Accounts:** they exist only on the device, and passwords are neither checked nor stored.
- **Health data:** it is kept in the app's private storage but isn't encrypted by the app. Encrypt it
  before real patients use this.
- **Emergency rules:** the safety questions and the 112 number need clinical review.
- **Appointments, sharing and sync:** these are simulated. Nothing is sent to a facility.
- **Store builds:** use EAS Build, and confirm the `ng.takehealth.app` identifier in `app.json` first.
  It can't be changed after publishing.
