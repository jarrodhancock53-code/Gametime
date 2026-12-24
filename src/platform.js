// Everything that touches the outside world: saving, sharing, ads, purchases.
const Store = (() => {
  const KEY = 'holychowder.v1', fresh = () => ({ v: 1, name: '', coins: 0, raw: 0, up: { crew: 0, dmg: 0, rate: 0, grill: 0, recipe: 0, net: 0 }, level: 1, runs: 0, wins: 0, best: {}, bestEndless: 0, daily: { day: '', best: 0 }, board: [], skin: 'sailor', skins: ['sailor'], noAds: false, starter: false, mute: false, last: 0, freeRun: 0, earned: 0, seen: {} });
  let d = fresh(), works = true;
  try { const s = localStorage.getItem(KEY); if (s) { const o = JSON.parse(s), f = fresh(); d = Object.assign(f, o); d.up = Object.assign(fresh().up, o.up); d.daily = Object.assign(fresh().daily, o.daily); if (!Array.isArray(d.board)) d.board = []; if (!SKINS[d.skin]) d.skin = 'sailor'; } } catch (e) { works = false; }
  return { get d() { return d; }, get works() { return works; }, save() { d.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(d)); works = true; } catch (e) { works = false; } }, wipe() { d = fresh(); this.save(); } };
})();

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
  const provider = { showRewarded: place => UI.demoAd(place), purchase: sku => UI.demoBuy(products[sku]) };
  let busy = false; const once = async f => { if (busy) return false; busy = true; try { return !!(await f()); } catch (e) { return false; } finally { busy = false; } };
  return {
    products, ready: runs => runs >= CFG.adsFromRun,
    rewarded: place => Store.d.noAds ? Promise.resolve(true) : once(() => provider.showRewarded(place)),
    async buy(sku) { const d = Store.d, q = products[sku]; if (!(await once(() => provider.purchase(sku)))) return false;
      if (sku === 'noads') d.noAds = true; if (sku === 'starter') { d.starter = true; d.coins += 250; if (!d.skins.includes('chef')) d.skins.push('chef'); d.skin = 'chef'; } if (q.skin) { if (!d.skins.includes(q.skin)) d.skins.push(q.skin); d.skin = q.skin; } Store.save(); return true; },
  };
})();

const Share = {
  link(code) { let base = CFG.shareUrl; try { const l = window.top === window ? location : null; if (l && /^https?:$/.test(l.protocol)) base = l.origin + l.pathname; } catch (e) {} return base ? base + '#' + code : ''; },
  // share sheet, then clipboard, then 'manual' (the text is on screen and selectable)
  async send(text, url) {
    if (navigator.share) { try { await navigator.share(url ? { text, url } : { text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; } }
    return this.copy(url ? text + ' ' + url : text);
  },
  async copy(t) { try { await navigator.clipboard.writeText(t); return 'copied'; } catch (e) {} try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; a.readOnly = true; document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length); const ok = document.execCommand('copy'); a.remove(); if (ok) return 'copied'; } catch (e) {} return 'manual'; },
};
