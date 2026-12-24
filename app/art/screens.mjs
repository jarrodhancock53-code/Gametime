// Store screenshots, taken from the real app build. PPTR=<folder with puppeteer-core> node art/screens.mjs [ios|android]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const app = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), pp = createRequire(process.env.PPTR + '/x.js')('puppeteer-core'), w = t => new Promise(r => setTimeout(r, t));
const SIZE = { ios: [440, 956, 3], android: [360, 640, 3] };
await Promise.all((process.argv[2] ? [process.argv[2]] : ['ios', 'android']).map(async k => {
  const [W, H, d] = SIZE[k], dir = `${app}/store/${k}`; fs.mkdirSync(dir, { recursive: true });
  const b = await pp.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), g = await b.newPage(); await g.setViewport({ width: W, height: H, deviceScaleFactor: d, isMobile: true, hasTouch: true });
  await g.goto('file://' + app + '/www/index.html'); await g.waitForFunction('window.__game&&__game.ui.S'); let n = 0; const shot = async name => g.screenshot({ path: `${dir}/${++n}-${name}.png` });
  // play a real run quickly up to the moment worth showing
  const run = (lv, load, when, crew) => g.evaluate((lv, load, when, crew) => { const G = __game, u = G.ui, f = new Function('S', 'return ' + when); u.d.runs = 9; u.d.seen = { neg: 1, mul: 1, urchin: 1, barrel: 1, cage: 1, brute: 1 }; u.begin({ mode: 'level', level: lv, seed: G.levelSeed(lv), load: { crew: load, dmg: load, rate: load } }); const S = u.S; let i = 0; while (i++ < 20000 && !f(S)) { S.n = Math.max(S.n, crew); const q = S.ents.find(e => e.at - S.dist > 1); S.tx = S.boss ? (S.zones[0] ? -Math.sign(S.zones[0].x || 1) * 3 : S.boss.x) : q ? q.x : 0; G.simStep(S); S.ev.length = 0; } return [S.state, i]; }, lv, load, when, crew);
  const settle = ms => w(ms); console.log(k, await run(4, 5, "S.ents.some(e=>e.g==='mul'&&e.at-S.dist<21)", 45)); await settle(1100); await shot('gates');
  console.log(k, await run(9, 9, "S.ents.filter(e=>e.k==='mob'&&e.at-S.dist<30).length>9", 120)); await settle(1000); await shot('horde');
  console.log(k, await run(5, 6, "S.boss&&S.boss.on&&S.boss.hp<S.boss.hp0*.6", 90)); await settle(900); await shot('boss');
  await g.evaluate(() => { const d = __game.ui.d; d.coins = 640; d.raw = 900; d.level = 6; d.up = { crew: 6, dmg: 5, rate: 5, grill: 4, recipe: 3, net: 2 }; __game.ui.dock(); }); await settle(3500); await shot('dock');
  await g.evaluate(() => __game.ui.home()); await settle(900); await shot('home'); await b.close();
}));
