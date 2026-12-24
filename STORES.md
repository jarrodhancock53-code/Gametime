# Getting Holy Chowder into the stores

The app projects are in `app/`. GitHub builds and tests them on every change (**Actions > Build and test apps**).

## Decide before the first upload
**App ID:** `com.holychowder.game`. You approved it. Neither store lets you change it after the first upload. It is set in `app/capacitor.config.json`, `app/android` and `app/ios`.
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

## Ads and play stats
Everything is built in, but it earns and records nothing until you connect your accounts. Until then the app shows Google's test ads.

**Ads (AdMob)**
1. Open an account at admob.google.com. Add two apps, Android and iPhone, not yet in a store.
2. In each, create one **Rewarded** ad unit. Copy the app ID (has a `~`) and the ad unit ID (has a `/`) into `app/monetization.json`. They are not secrets.
3. Under **Privacy & messaging**, publish the European consent message for both apps. Without it, players in Europe get no ads, and the app may not be able to tell that stats are allowed elsewhere.
4. In **Release apps**, leave **Use your own ad IDs** off for testers and turn it on for the public release. Never tap your own real ads: Google closes accounts for that.
5. After launch, AdMob asks for an `app-ads.txt` file on your developer website.

**Play stats (Firebase)**
1. Create a project at console.firebase.google.com with Google Analytics on. Add both apps with the ID `com.holychowder.game`.
2. Put the two files it gives you in `app/firebase/` (`google-services.json` and `GoogleService-Info.plist`). They hold no passwords.
3. Do this before the 14-day test, or it will not be measured.

| Event | What it tells you |
|---|---|
| `run_end` | Where players lose, how long runs last, how many they play |
| `offer_shown`, `offer_used` | Which ad offers people take |
| `upgrade` | What they spend coins on |
| `challenge_sent` | Whether friends' codes spread the game |

Firebase counts returning players and countries by itself. Players can switch stats off, and nothing is recorded where consent rules like Europe's apply, so the numbers will be a little low.

## Order
1. Check the name. Open both accounts.
2. Turn on GitHub Pages (steps in `README.md`), so the privacy policy has a public address.
3. Connect Firebase, and AdMob when you can.
4. Fill in the forms from `app/store/listing.md`.
5. Google: closed test with at least 12 people opted in for 14 days in a row, if yours is a new personal account.
6. Apple: TestFlight at the same time.
7. Fix what testers find, then submit both.

## Differences from the web version
Real optional ads instead of demo ones, no shop or purchases. Outfits are only the two you can earn. Friend challenges send a code without a link. Progress is also kept in the phone's own storage. Vibration, play stats, a settings screen and the privacy policy are app only.
