# TakeHealth mobile

The TakeHealth app for iOS and Android, built with React Native and Expo SDK 58. It runs in Expo Go.

## Install it on an Android phone

Open [the latest release](https://github.com/Sbjoel84/takehealth-app/releases/latest) on the phone,
download `TakeHealth.apk` and open it. Android asks once for permission to install from your browser.

To build a new one, push a tag such as `v1.0.1`. GitHub runs the tests, builds the APK and publishes it
under Releases in about 20 minutes. Installing it over the old version keeps people signed in.

These are test builds, signed with Android's shared debug key. Google Play needs a private key, which
EAS Build can create and look after.

## Run it from your computer

You need Node.js 22.13 or newer (24.3 or newer on version 24).

1. Install **Expo Go** from the App Store or Google Play.
2. In the project folder, run:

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

## The server

The app shares its server with the TakeHealth website (`backend/` in the `takehealth-wellness-team`
repository). Everything a signed-in person records is saved on the phone, then sent there, where the
team reviews it under **Admin > App inbox**. New sign-ups appear under **Admin > Registrations**.

Guest mode uses fictional data and sends nothing.

To use a server on your computer, start the app with its address. A phone can't reach `localhost`, so
use the computer's Wi-Fi address:

```sh
EXPO_PUBLIC_API_URL=http://192.168.0.10:5000 npm start
```

In PowerShell, run `$env:EXPO_PUBLIC_API_URL="http://192.168.0.10:5000"` first, then `npm start`.

## Services and prices

The Products tab loads services, plans and prices from the server, so a change there needs no new build.
`src/data/products.ts` holds the copy shown until the first load. Prices of single treatments and the
"More about this service" text are only in that file, so change those there too.

Signed-in people can buy a plan: they transfer the money and send the receipt under **Profile > Plan
orders**. The team checks it under **Admin > Plan orders**. Other requests arrive in **Admin > App inbox**.

## Shared with the website

- **Visits** the team arranges on the website appear under Appointments. Only the team can change them.
- **Profile:** details given when registering on the website fill the app's profile. Once someone edits
  their profile in the app, the app's answers win.
- **Messages and documents** under Profile are the same ones as in the website's client portal.

## Verified facilities

`/directory` lists the facilities TakeHealth has approved, and needs no account. Signed-in people can book
a free time, pay, buy a plan and add insurance under **Profile > Verified facilities**. These screens keep
nothing on the phone: the server holds the same records the website shows, and the website's
`plans/facility-ecosystem.md` describes them. They need a server that has the facility update.

Payment is by bank transfer: the app shows TakeHealth's account, the person sends their receipt, and the
payment counts once an administrator confirms the money under **Admin > Payments and plans**. If the server
is given a Paystack key, paying opens Paystack in the browser instead. "Register your facility" opens the website at the server's `FRONTEND_URL`.

The map needs the internet: it loads Leaflet from unpkg.com and tiles from OpenStreetMap. "Near me" sends
the server a position rounded to about 100 metres, which isn't stored.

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

| Path             | What it holds                                               |
| ---------------- | ----------------------------------------------------------- |
| `src/app`        | Screens. Each file is a route (Expo Router).                |
| `src/components` | Shared interface pieces. `icons.ts` lists the icons in use. |
| `src/lib`        | Facility matching, saved data, server sync, formatting.     |
| `src/data`       | Types and the fictional demo data.                          |
| `src/theme.ts`   | Brand colours, fonts and corner sizes.                      |

## Before a real release

- **Facilities:** the matches on the Find care tab are fictional. The team picks the real provider when
  confirming a visit. Only the "Verified facilities" screens show real ones.
- **Plans sold in the app:** check Apple's and Google's in-app payment rules before a store release.
- **Map tiles:** OpenStreetMap's public tiles are for light use. Choose a paid tile service if many people
  use the map.
- **Health data on the phone:** it is in the app's private storage but isn't encrypted by the app.
  Sign-in tokens are kept in the phone's secure storage.
- **Emergency rules:** the safety questions and the 112 number need clinical review.
- **Password reset:** the server doesn't send emails yet, so the app asks people to contact the team.
- **Store builds:** use EAS Build with a private signing key, and confirm the `ng.takehealth.app` identifier in `app.json` first.
  It can't be changed after publishing.
