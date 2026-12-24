# Getting Holy Chowder into the stores

The app projects are in `app/`. GitHub builds and tests them on every change (**Actions > Build and test apps**).

## Decide before the first upload
**App ID:** `com.holychowder.game`. Neither store lets you change it after the first upload. It is set in `app/capacitor.config.json`, `app/android` and `app/ios`.
**Name:** nobody has checked "Holy Chowder" for trademarks or existing apps.

## Try the Android app now
Open the latest **Build and test apps** run, download **android-test-app**, and install the file on an Android phone. It is a test build and cannot be updated by the store version, so remove it later.

## When your accounts exist
Add these under **Settings > Secrets and variables > Actions** in this repository. Never put them in a file here: this repository is public.

| Secret | What it is |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Your upload key file, as base64 text |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` | Its password and name |
| `APPLE_TEAM_ID` | From your Apple developer account |
| `APPLE_KEY_ID`, `APPLE_ISSUER_ID`, `APPLE_KEY_P8` | An App Store Connect API key with the Admin role. `APPLE_KEY_P8` is the text of the .p8 file |

Then run **Actions > Release apps**:
- **Android** gives you a signed `.aab` file. Upload it in Play Console.
- **iPhone** signs the app and sends it to TestFlight. Create the app in App Store Connect first, with the same App ID.

The Android signing step is tested on every build with a throwaway key. **The iPhone signing and upload step has never run**, because it needs a real Apple account. Expect to fix something the first time.

## Order
1. Check the name. Open both accounts.
2. Turn on GitHub Pages (steps in `README.md`), so the privacy policy has a public address.
3. Fill in the forms from `app/store/listing.md`.
4. Google: closed test with at least 12 people opted in for 14 days in a row, if yours is a new personal account.
5. Apple: TestFlight at the same time.
6. Fix what testers find, then submit both.

## Differences from the web version
No ads, shop or purchases. Outfits are only the two you can earn. Friend challenges send a code without a link. Progress is also kept in the phone's own storage. Vibration, a settings screen and the privacy policy are app only.
