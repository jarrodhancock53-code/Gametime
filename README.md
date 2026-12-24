# Holy Chowder

A portrait, one-thumb lane shooter. Steer a squad of otters down a pier, pick gates, shoot seafood, sink a boss, then cook and sell the catch to upgrade the squad.

**Play:** open `index.html`. It is one file and makes no network requests.

| Path | What it is |
|---|---|
| `src/config.js` | Every balance number |
| `src/sim.js` | The rules. No drawing, seeded, same input gives the same run |
| `src/view.js`, `gl.js`, `models.js` | Drawing (own WebGL2 renderer, all art made in code) |
| `src/dock.js` | The kitchen: catch in, coins out |
| `src/platform.js` | Saving, sharing, ads and purchases |
| `src/code.js` | Friend challenge codes |
| `src/ui.js` | Screens, input, main loop |
| `app/` | The Android and iPhone apps (Capacitor). See [STORES.md](STORES.md) |

## Commands
- `node build.mjs` builds `index.html` and `privacy.html`; `node build.mjs --app` builds the version inside the apps
- `node tools/bots.mjs 40` plays over a thousand bot runs and prints win rates (latest: `docs/bot-results.txt`)
- `node tools/seeds.mjs` picks a layout for each pier that matches the difficulty targets. Run it after changing balance numbers
- `PPTR=<folder with puppeteer-core> node tools/e2e.mjs win|lose|friend|sys` runs real-touch browser tests

## Real ads and payments
The apps use Google's optional ads through `app/plugins/holy` (setup in [STORES.md](STORES.md)). Purchases are still a demo in the web version only: they would plug in at `purchase` in `src/platform.js`.

## Turn on GitHub Pages
1. Open the repository on github.com and tap **Settings**.
2. Tap **Pages** in the side menu.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Tap **Actions**, then **Deploy to GitHub Pages**, then **Run workflow**, then the green **Run workflow** button.

The game then lives at `https://jarrodhancock53-code.github.io/Gametime/`.

Friend scores can be faked: see [LEADERBOARD.md](LEADERBOARD.md). Font: Lilita One, SIL Open Font License (`src/lilita-one.LICENSE.txt`).
