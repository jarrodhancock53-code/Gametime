// Drives the installed debug app on an emulator with real taps, and checks the parts a browser cannot. Run by .github/workflows/apps.yml
import { execSync } from 'child_process'; import fs from 'fs';
const sh = (c, o = {}) => execSync(c, { encoding: 'utf8', maxBuffer: 5e7, ...o }), w = t => new Promise(r => setTimeout(r, t)), PK = 'com.holychowder.game', out = 'shots'; fs.mkdirSync(out, { recursive: true });
let fails = 0, ws, id = 0; const wait = new Map(), errs = [];
const ok = (n, v, x = '') => { if (!v) fails++; console.log((v ? 'ok   ' : 'FAIL ') + n, x); }, shot = n => fs.writeFileSync(`${out}/android-${n}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 5e7 }));
const ev = async code => { const r = await new Promise((res, rej) => { const i = ++id, t = setTimeout(() => rej(new Error('no answer: ' + code)), 20000); wait.set(i, v => { clearTimeout(t); res(v); }); ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true } })); }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
const until = async (code, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(code)) return true; } catch (e) {} await w(250); } return false; };
async function launch() {
  sh(`adb shell am start -W -n ${PK}/.MainActivity`); const t = Date.now();
  while (Date.now() - t < 60000) { try { const pid = sh(`adb shell pidof ${PK}`).trim(); sh(`adb forward tcp:9222 localabstract:webview_devtools_remote_${pid}`); const l = await (await fetch('http://127.0.0.1:9222/json')).json(), p = l.find(p => /localhost/.test(p.url)); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d); wait.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errs.push(JSON.stringify(d.params).slice(0, 300)); }; ws.send(JSON.stringify({ id: ++id, method: 'Runtime.enable' })); break; } } catch (e) {} await w(500); }
  if (!await until('!!(window.__game && __game.ui.S)', 40000)) throw new Error('game never started');
}
let offY = 0; // height of the strip above the game on old WebViews
const tap = async sel => { const p = await ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [(r.x + r.width / 2) * devicePixelRatio, (r.y + r.height / 2) * devicePixelRatio]; })()`); p[1] += offY; sh(`adb shell input tap ${p.map(Math.round).join(' ')}`); await w(900); };
const back = async () => { sh('adb shell input keyevent 4'); await w(1200); }, top = () => sh('adb shell dumpsys activity activities').split('\n').filter(l => /ResumedActivity/.test(l)).join(' ');

try {
  sh('adb shell settings put global hide_error_dialogs 1'); await launch(); await w(6000); shot('1-first-run');
  const [PW, PH] = sh('adb shell wm size').match(/(\d+)x(\d+)\s*$/).slice(1).map(Number);
  const focus = () => (sh('adb shell dumpsys window').match(/mCurrentFocus=.*/) || [''])[0], note = /ImmersiveModeConfirmation/.test(focus()); console.log('window in front:', focus());
  if (note) { const a = await ev('__game.ui.S.t'); await w(1500); shot('1b-notice'); ok("run waits behind Android's one-time full screen notice", (await ev('__game.ui.S.t')) === a, a + ' -> ' + await ev('__game.ui.S.t') + ' covered ' + await ev('window.HolyWindow && HolyWindow.isCovered()') + ' ' + focus()); for (const y of [.207, .264]) if (/Immersive/.test(focus())) { sh(`adb shell input tap ${.857 * PW | 0} ${y * PH | 0}`); await w(1500); } ok('and goes on after Got it', await ev('__game.ui.S.t') > a && /MainActivity/.test(focus()), focus()); }
  ok('runs as a native app', await ev('__game.Native.on && __game.CFG.app')); ok('first launch starts a run', await ev("__game.ui.scr === 'run'"));
  ok('draws with WebGL 2', await ev("!!document.querySelector('#c').getContext('webgl2')")); const [W, H] = await ev('[innerWidth * devicePixelRatio, innerHeight * devicePixelRatio]');
  const wv = +(await ev("(navigator.userAgent.match(/Chrome\\/(\\d+)/) || [])[1]"));
  // before WebView 140 Capacitor keeps the page below the camera cutout; the strip above is painted sky blue
  offY = Math.max(0, PH - Math.round(H));
  ok('fills the screen', Math.abs(W - PW) < 4 && H > PH * (wv >= 140 ? .995 : .93), `${Math.round(W)}x${Math.round(H)} of ${PW}x${PH}, WebView ${wv}`); console.log('insets', await ev("getComputedStyle(document.documentElement).getPropertyValue('--st') + ' | ' + document.querySelector('#hud').getBoundingClientRect().top"));
  const x0 = await ev('__game.ui.S.x'); sh(`adb shell input swipe ${W * .5 | 0} ${H * .8 | 0} ${W * .75 | 0} ${H * .8 | 0} 400`); await w(400); const x1 = await ev('__game.ui.S.x'); ok('a real swipe steers', x1 > x0 + .5, `${x0.toFixed(2)} -> ${x1.toFixed(2)}`); ok('sound starts on touch', await ev("__game.Snd.state === 'running'"));
  ok('vibration call accepted', await ev("Promise.resolve(Capacitor.Plugins.Haptics.impact({ style: 'LIGHT' })).then(() => true)"));
  await back(); ok('back button pauses a run', await ev('__game.ui.paused'), await ev('__game.ui.scr') + ' ' + focus() + ' ' + sh('adb logcat -d').split('\n').filter(l => /backButton/i.test(l)).slice(-3).join(' / ')); shot('2-paused'); await back(); ok('back again goes home', await ev("__game.ui.scr === 'ready'")); await w(500); shot('3-home');
  await tap('[data-a=settings]'); shot('4-settings'); await tap('[data-a=buzz]'); ok('vibration switch saved', await ev('__game.Store.d.noBuzz === true')); await tap('[data-a=buzz]'); await tap('[data-a=privacy]'); ok('privacy policy opens', await ev("document.querySelector('.scroll').textContent.includes('Google AdMob')")); shot('5-privacy'); await back();
  const events = () => sh('adb logcat -d -s HolyNative').split('\n').filter(l => /event /.test(l)), logs = re => sh('adb logcat -d -s HolyNative').split('\n').filter(l => re.test(l)).map(l => l.replace(/.*HolyNative: /, '')).join(' / ');
  ok('no ads before the third run', await ev("__game.Ads.state === 'none' && !__game.Ads.offered"), logs(/consent|measurement/));
  await ev("(() => { const G = __game, d = G.ui.d; d.runs = 5; d.level = 5; d.coins = 0; G.ui.begin({ mode: 'level', level: 5, seed: G.levelSeed(5), load: { crew: 0, dmg: 0, rate: 0 } }); let i = 0; while (i++ < 20000 && G.ui.S.state !== 'dead') { G.ui.S.tx = 4; G.simStep(G.ui.S); G.ui.S.ev.length = 0; } })()");
  ok('run ends in results', await until("__game.ui.scr === 'over'")); await w(700); shot('6-results'); ok('optional ad offered after the third run, still no shop', await ev("!!document.querySelector('[data-a=revive]') && !document.querySelector('[data-a=shop]')"));
  const got = await until("__game.Ads.state === 'ready'", 90000); ok('test ad loads', got, logs(/ad /));
  if (got) {
    await tap('[data-a=revive]'); let up = false; for (let i = 0; i < 20 && !(up = /AdActivity/.test(top())); i++) await w(1000); ok('ad opens when asked for', up, top().trim().slice(0, 120)); await w(8000); shot('6b-ad');
    // wait for the reward, then leave. The ad's own close button moves around, so use Back.
    for (let i = 0; i < 8 && /AdActivity/.test(top()); i++) { await w(8000); sh('adb shell input keyevent 4'); await w(1500); } shot('6c-after-ad');
    ok('reward given: the run goes on', await until("__game.ui.S.revived && ['run', 'over'].includes(__game.ui.scr)", 8000), await ev('__game.ui.scr')); ok('next ad gets loaded', await until("__game.Ads.state === 'ready'", 60000));
    await ev("(() => { const G = __game; let i = 0; while (i++ < 20000 && G.ui.S.state !== 'dead') { G.ui.S.tx = 4; G.simStep(G.ui.S); G.ui.S.ev.length = 0; } })()"); if (await ev('__game.ui.paused')) await tap('[data-a=resume]'); ok('back at results', await until("__game.ui.scr === 'over'")); await w(700);
  }
  { const e = events().join('\n'); ok('play stats counted', /run_end/.test(e) && /offer_shown/.test(e) && /offer_used/.test(e), events().length + ' events, last: ' + (events().pop() || '').replace(/.*event /, '')); ok('no name in the stats', !/OTTER|name=/i.test(e)); }
  await tap('[data-a=challenge]'); ok('share text has a code and no dead link', await ev("/[0-9A-Z]{5}-/.test(document.querySelector('#ctext').textContent) && __game.Share.link('X') === ''")); await tap('[data-a=send]'); await w(2500); shot('7-share'); ok('phone share menu opens', /Chooser|Resolver/i.test(top()), top().trim().slice(0, 160)); await back(); await until("document.hasFocus()"); shot('8-after-share');
  // stats switch: off means nothing is sent
  await ev("__game.ui.home()"); await w(600); await tap('[data-a=settings]'); await tap('[data-a=stats]'); { const n = events().length; await ev("__game.Track.log('probe', {})"); await w(600); ok('stats switch stops counting', await ev('__game.Store.d.noStats === true') && events().length === n); } shot('8b-settings'); await tap('[data-a=stats]'); await ev("__game.Track.log('probe', {})"); await w(600); ok('and starts it again', events().some(l => /probe/.test(l)));
  // saving: wipe the web copy, kill the app, reopen
  await ev("(() => { const S = __game.Store; S.d.coins = 4321; S.d.raw = 0; S.save(); })()"); await w(1200); ok('native copy written', await ev("Capacitor.Plugins.Preferences.get({ key: 'holychowder.v1' }).then(r => JSON.parse(r.value).coins === 4321)"));
  await ev("localStorage.clear(); Storage.prototype.setItem = () => {}"); ws.close(); await w(1500); sh(`adb shell am force-stop ${PK}`); await launch(); const c = await ev('__game.Store.d.coins'); ok('progress survives losing web storage', c >= 4321 && c < 4400, c); { const t = Date.now(); let kb = 0; do { await w(1000); shot('9-relaunched'); kb = fs.statSync(`${out}/android-9-relaunched.png`).size / 1024; } while (kb < 120 && Date.now() - t < 30000); ok('picture comes back after reopening', kb >= 120, `${kb.toFixed(0)} KB after ${((Date.now() - t) / 1000).toFixed(0)}s (a plain splash is far smaller)`); }
  // pretend to be in Europe: stats stay off and a consent form comes before any ad
  { await ev("Capacitor.Plugins.Holy.begin({ stats: true, europe: true })"); await w(6000); const n = events().length; await ev("__game.Track.log('probe', {})"); await w(600); ok('Europe: no stats without consent rules cleared', events().length === n && await ev('!__game.Ads.stats'), logs(/consent status/)); await w(4000); shot('9b-europe'); const f = await ev('HolyWindow.isCovered()'); console.log('consent form on screen:', f, logs(/consent form/)); if (f) { ws.close(); sh(`adb shell am force-stop ${PK}`); await launch(); await w(2500); } }
  if (await ev("__game.ui.scr !== 'ready'")) { await ev('__game.ui.home()'); await w(500); }
  await back(); await w(1200); ok('back on the home screen leaves the app', !top().includes(PK), top().trim().slice(0, 160));
  ok('no page errors', !errs.length, errs.join(' | '));
} catch (e) { fails++; console.log('FAIL', e.stack); try { shot('error'); } catch (_) {} }
// Capacitor logs the safe area message once if it runs before the page exists, then tries again. [object Object] is the share menu being cancelled.
const crash = sh(`adb logcat -d`).split('\n').filter(l => /FATAL EXCEPTION|E Capacitor/.test(l) && !/Error injecting safe area CSS|Msg: \[object Object\]/.test(l)); ok('no crashes in the log', !crash.length, crash.slice(0, 5).join('\n')); process.exit(fails ? 1 : 0);
