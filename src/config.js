// ALL balance numbers live here. Units: metres, seconds.
const CFG = {
  name: 'Holy Chowder',
  shareUrl: '',            // filled by the build: where the game lives when it cannot know its own address
  app: false,              // the build sets this to true for the Android and iPhone apps
  privacy: '',             // filled by the build from src/privacy.txt
  step: 1 / 60,
  road: 4.5,               // half width of the boardwalk
  speed: 7.6,              // scroll speed
  spawnZ: 58,              // how far ahead things appear
  maxCrew: 240,

  squad: { moveSpeed: 19, ease: 0.34, radius: 0.27, maxRadius: 2.35 },
  gun: { base: 4.2, crewPow: 0.8, volleys: 4, maxVolleys: 11, bulletSpeed: 40, range: 35, frenzyTime: 5, frenzyRate: 1.8, frenzyDmg: 1.4 },

  // Squad upgrades. cost = base * growth^level
  up: {
    crew:  { name: 'More otters',  base: 14, growth: 1.42, start: 1, recruit: 0.05, max: 30 },
    dmg:   { name: 'Sharper harpoons', base: 16, growth: 1.40, per: 0.13, max: 30 },
    rate:  { name: 'Faster reload', base: 16, growth: 1.42, per: 0.09, max: 30 },
    grill: { name: 'More grills',  base: 12, growth: 1.52, per: 0.45, max: 20 },
    recipe:{ name: 'Better recipe', base: 22, growth: 1.60, per: 0.22, max: 20 },
    net:   { name: 'Bigger nets',  base: 24, growth: 1.58, per: 0.12, max: 20 },
  },
  dock: { cook: 5, price: 1, offlineCap: 1500 },

  // Per level. d = how much of the squad's possible damage each wave asks for.
  diff: [0.25, 0.56, 0.69, 0.78, 0.81, 0.80, 0.83, 0.85, 0.84, 0.83, 0.82, 0.82],
  bossSecs: [10, 11, 11.5, 12, 12.5, 12.5, 12, 13.5, 14, 14.5, 15, 15.5],
  beats: [8, 9, 10, 10, 10, 11, 11, 11, 11, 12, 12, 12],
  bossHurt: [0.09, 0.22, 0.28, 0.36, 0.38, 0.40, 0.42, 0.44, 0.45, 0.46, 0.47, 0.48],
  levels: 12,
  beatGap: 35,
  firstBeat: 27,           // first choice arrives about 3.5 seconds in
  parPerLevel: 0.75,       // upgrade level each stat is expected to have gained per level
  loot: lv => 26 + 13 * (lv - 1),
  std: { level: 5, load: { crew: 4, dmg: 4, rate: 4 } }, // Daily Challenge: same for everyone
  endless: { startLevel: 4, par: { crew: 5, dmg: 5, rate: 5 } }, // fixed difficulty curve, so upgrades carry you further

  horde: { base: 9, perOtter: 0.5, max: 56, bite: 0.6 }, // wave size, and the share of the squad a whole wave can take
  gate: { add: [0.42, 0.18], small: 0.32, neg: 0.45, negTop: 1.25, negTime: 5.6, rate: [30, 14] }, // gate values as a share of the expected squad
  seeds: [136192, 25440, 200217, 97182, 194789, 238377, 158493, 63175, 222518, 188936, 78184, 90904],             // hand-checked layout per level (tools/seeds.mjs)
  boss: { z: 21, enrage: 24, cd: 1.45, warn: 1.15 },
  score: { fish: 5, grunt: 10, runner: 15, brute: 120, urchin: 80, crate: 60, cage: 80, barrel: 30, boss: 1000, bossTime: 25, crew: 6 },
  revive: { min: 12, frac: 0.55, shield: 2.2 },
  adsFromRun: 3,           // no ads, offers or shop before this run has finished
  freeUpgradeEvery: 3,     // runs between free-upgrade offers
};
const upCost = (k, lv) => Math.round(CFG.up[k].base * Math.pow(CFG.up[k].growth, lv));
