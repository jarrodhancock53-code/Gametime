// Everything that touches the outside world: saving, sharing, vibration, ads, purchases.
// Native: the Android and iPhone apps (see app/). In a browser `on` is false and none of this runs.
const Native = (() => {
  const C = () => window.Capacitor, on = !!(CFG.app && C() && C().isNativePlatform && C().isNativePlatform()), plug = n => C().Plugins[n];
  let lastHit = 0; const quiet = q => { try { if (q && q.catch) q.catch(() => {}); } catch (e) {} };
  // Android can cover the game with its own window (the one-time "Viewing full screen" notice). Web pages are not told, so MainActivity.java reports it.
  // The run holds still while covered. A touch on the game always releases it, so a wrong report can never freeze a run.
  let touched = false; if (on) document.addEventListener('pointerdown', () => { touched = true; }, true);
  const front = () => { if (!on || !window.HolyWindow) return true; if (!window.HolyWindow.isCovered()) { touched = false; return true; } return touched; };
  return { on, plug, get front() { return front(); },
    buzz(style, gap = 60) { if (!on || Store.d.noBuzz) return; const t = performance.now(); if (t - lastHit < gap) return; lastHit = t; try { quiet(plug('Haptics').impact({ style })); } catch (e) {} },
    async load(k) { if (!on) return null; try { return (await plug('Preferences').get({ key: k })).value; } catch (e) { return null; } },
    store(k, v) { if (on) try { quiet(plug('Preferences').set({ key: k, value: v })); } catch (e) {} },
    onBack(f) { if (on) try { plug('App').addListener('backButton', f); } catch (e) {} }, leave() { if (on) quiet(plug('App').minimizeApp()); },
  };
})();
const Store = (() => {
  const KEY = 'holychowder.v1', fresh = () => ({ v: 1, name: '', coins: 0, raw: 0, up: { crew: 0, dmg: 0, rate: 0, grill: 0, recipe: 0, net: 0 }, level: 1, runs: 0, wins: 0, best: {}, bestEndless: 0, daily: { day: '', best: 0 }, board: [], skin: 'sailor', skins: ['sailor'], noAds: false, starter: false, mute: false, last: 0, freeRun: 0, earned: 0, seen: {} });
  let d = fresh(), works = true;
  const read = s => { const o = JSON.parse(s), f = fresh(); d = Object.assign(f, o); d.up = Object.assign(fresh().up, o.up); d.daily = Object.assign(fresh().daily, o.daily); if (!Array.isArray(d.board)) d.board = []; if (!SKINS[d.skin]) d.skin = 'sailor'; };
  try { const s = localStorage.getItem(KEY); if (s) read(s); } catch (e) { works = false; }
  return { get d() { return d; }, get works() { return works; }, save() { d.last = Date.now(); const s = JSON.stringify(d); try { localStorage.setItem(KEY, s); works = true; } catch (e) { works = false; } Native.store(KEY, s); },
    // The phone can clear web storage when space runs low, so the apps also keep a native copy and use whichever is newer.
    async hydrate() { const s = await Native.load(KEY); if (s) try { if (!d.last || JSON.parse(s).last > d.last) read(s); } catch (e) {} }, wipe() { d = fresh(); this.save(); } };
})();

// Real ads and play measurement in the apps (app/plugins/holy). Does nothing in a browser.
const Ads = (() => {
  let ad = 'none', choices = false, stats = false, wanted = false; const H = () => Native.plug('Holy'), take = s => { if (s) { ad = s.ad; choices = s.choices; stats = s.stats; } };
  return {
    get offered() { return wanted && ad !== 'none'; }, get choices() { return choices; }, get stats() { return stats; }, get state() { return ad; },
    begin() { if (!Native.on) return; try { H().addListener('state', take); H().begin({ stats: !Store.d.noStats }).catch(() => {}); } catch (e) {} },
    start() { if (!Native.on || wanted) return; wanted = true; ad = 'loading'; try { H().startAds().catch(() => { ad = 'none'; }); } catch (e) { ad = 'none'; } },
    // true only if the ad was watched to the reward. Waits a few seconds if one is still on its way.
    async show() {
      for (let i = 0; i < 24 && ad === 'loading'; i++) { if (!i) UI.toast('Getting an ad...'); await new Promise(r => setTimeout(r, 250)); }
      Snd.pause(); let r = null; try { r = await H().showAd(); } catch (e) {} Snd.resume();
      if (!r || !r.shown) UI.toast('No ad available right now'); return !!(r && r.earned);
    },
    async review() { try { await H().adChoices(); } catch (e) { UI.toast('Not available right now'); } },
    setStats(on) { if (Native.on) try { H().setStats({ on }).catch(() => {}); } catch (e) {} },
  };
})();
// What we count: runs, upgrades, ad offers and shares. Never the player's name or anything they type.
const Track = { log(name, params) { if (Native.on && !Store.d.noStats) try { Native.plug('Holy').log({ name, params: Object.assign({ runs: Store.d.runs, pier: Store.d.level }, params) }).catch(() => {}); } catch (e) {} } };

// THE MONEY INTERFACE. To go live, replace the two functions in `provider` with real SDK calls. Nothing else changes.
//   showRewarded(placement) -> Promise<boolean>   true only if the player earned the reward
//   purchase(sku)           -> Promise<boolean>   true only if the store confirmed payment
const Money = (() => {
  const products = {
    starter: { name: 'Starter Crate', desc: '250 coins and the Head Chef outfit', price: '$2.99' },
    noads: { name: 'Skip All Ads', desc: 'Every ad reward is instant, forever', price: '$4.99' },
    pirate: { name: 'Buccaneer outfit', desc: 'Looks only, no power', price: '$1.99', skin: 'pirate' },
    gold: { name: 'Golden King outfit', desc: 'Looks only, no power', price: '$3.99', skin: 'gold' },
  };
  const provider = { showRewarded: place => CFG.app ? Ads.show() : UI.demoAd(place), purchase: sku => UI.demoBuy(products[sku]) };
  let busy = false; const once = async f => { if (busy) return false; busy = true; try { return !!(await f()); } catch (e) { return false; } finally { busy = false; } };
  return {
    products, shop: runs => !CFG.app && runs >= CFG.adsFromRun, ready: runs => runs >= CFG.adsFromRun && (!CFG.app || Ads.offered),
    async rewarded(place) { if (Store.d.noAds) return true; const got = await once(() => provider.showRewarded(place)); Track.log('offer_used', { place, got: got ? 1 : 0 }); return got; },
    async buy(sku) { const d = Store.d, q = products[sku]; if (!(await once(() => provider.purchase(sku)))) return false;
      if (sku === 'noads') d.noAds = true; if (sku === 'starter') { d.starter = true; d.coins += 250; if (!d.skins.includes('chef')) d.skins.push('chef'); d.skin = 'chef'; } if (q.skin) { if (!d.skins.includes(q.skin)) d.skins.push(q.skin); d.skin = q.skin; } Store.save(); return true; },
  };
})();

const Share = {
  link(code) { if (CFG.app) return ''; let base = CFG.shareUrl; try { const l = window.top === window ? location : null; if (l && /^https?:$/.test(l.protocol)) base = l.origin + l.pathname; } catch (e) {} return base ? base + '#' + code : ''; },
  // share sheet, then clipboard, then 'manual' (the text is on screen and selectable)
  async send(text, url) {
    if (Native.on) { try { await Native.plug('Share').share({ text, dialogTitle: 'Challenge a friend' }); return 'shared'; } catch (e) { if (/cancel/i.test(e && e.message)) return 'cancelled'; } }
    if (navigator.share) { try { await navigator.share(url ? { text, url } : { text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; } }
    return this.copy(url ? text + ' ' + url : text);
  },
  async copy(t) { try { await navigator.clipboard.writeText(t); return 'copied'; } catch (e) {} try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; a.readOnly = true; document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length); const ok = document.execCommand('copy'); a.remove(); if (ok) return 'copied'; } catch (e) {} return 'manual'; },
};
