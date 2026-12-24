// Screens, input, and the main loop.
const $ = s => document.querySelector(s), ui = $('#ui'), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = v => Math.floor(v).toLocaleString('en-US');
const SV = (b, vb = 64) => `<svg viewBox="0 0 ${vb} ${vb}" fill="none" stroke="#22304a" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${b}</svg>`;
const I = {
  crew: SV('<circle cx="10" cy="23" r="5" fill="#7a4a2c"/><circle cx="54" cy="23" r="5" fill="#7a4a2c"/><ellipse cx="32" cy="32" rx="25" ry="20" fill="#a06a42"/><g stroke="none"><ellipse cx="24" cy="40" rx="12" ry="8.500" fill="#fbe7c6"/><ellipse cx="40" cy="40" rx="12" ry="8.500" fill="#fbe7c6"/><circle cx="21" cy="27" r="3.500" fill="#22304a"/><circle cx="43" cy="27" r="3.500" fill="#22304a"/><ellipse cx="32" cy="34" rx="6.500" ry="4.500" fill="#22304a"/></g><path d="m17 39-13-2M17 42 5 46M47 39l13-2M47 42l12 4" stroke-width="2"/>'),
  dmg: SV('<path d="M10 54 40 24" stroke-width="10"/><path d="M10 54 40 24" stroke="#f5a524" stroke-width="4"/><path d="M34 14 56 8 50 30 44 24Z" fill="#dbe6f5"/>'),
  rate: SV('<path d="M37 5 14 36h15l-5 23 26-33H34z" fill="#ffd23c"/>'),
  grill: SV('<rect x="8" y="28" width="48" height="20" rx="6" fill="#46566b"/><path d="M16 48v9M48 48v9"/><path d="M20 20c-4-5 4-7 0-13M32 20c-4-5 4-7 0-13M44 20c-4-5 4-7 0-13" stroke="#f0801f"/>'),
  recipe: SV('<path d="M8 30h48c0 14-10 24-24 24S8 44 8 30Z" fill="#fff"/><path d="M12 30c4-9 36-9 40 0" fill="#ffb35c"/><path d="M24 14c-3-4 3-5 0-10M38 14c-3-4 3-5 0-10"/>'),
  net: SV('<path d="M12 10h40l-7 34a13 13 0 0 1-26 0Z" fill="#c9ecff"/><path d="m16 24 32 14M48 24 16 38M32 10v46" stroke-width="3"/>'),
  coin: '<svg class="ic" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="#ffc928" stroke="#22304a" stroke-width="5"/><circle cx="32" cy="32" r="15" fill="none" stroke="#e39a12" stroke-width="5"/></svg>',
  fish: '<svg class="ic" viewBox="0 0 64 64" aria-hidden="true" stroke="#22304a" stroke-width="4.5" stroke-linejoin="round"><path d="M16 32 4 20v24Z" fill="#2fbdf5"/><ellipse cx="36" cy="32" rx="23" ry="15" fill="#2fbdf5"/><circle cx="48" cy="28" r="3" fill="#22304a"/></svg>',
  star: '<svg class="ic" viewBox="0 0 64 64" aria-hidden="true"><path d="m32 5 8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 25l20-2z" fill="#ffe05a" stroke="#22304a" stroke-width="4" stroke-linejoin="round"/></svg>',
  dock: SV('<path d="M8 26h48v30H8z" fill="#fff"/><path d="M5 26 11 9h42l6 17z" fill="#ef4444"/><path d="M22 9l-3 17M42 9l3 17"/><path d="M8 40h48v16H8z" fill="#1f9cf0"/>'),
  daily: SV('<rect x="8" y="12" width="48" height="44" rx="8" fill="#fff"/><path d="M8 26h48V20a8 8 0 0 0-8-8H16a8 8 0 0 0-8 8z" fill="#f0483e"/><path d="M20 6v10M44 6v10"/><path d="m32 31 3 7 7 .6-5.500 5 1.700 7L32 47l-6 3.600 1.600-7-5.500-5L29 38z" fill="#ffc928" stroke-width="3"/>'),
  friends: SV('<circle cx="22" cy="22" r="10" fill="#8ad46a"/><circle cx="44" cy="24" r="8" fill="#ffb61a"/><path d="M4 54c0-12 8-18 18-18s18 6 18 18z" fill="#8ad46a"/><path d="M42 38c10 0 17 5 17 16H42" fill="#ffb61a"/>'),
  shop: SV('<path d="M10 24h44l-4 33H14z" fill="#b98cff"/><path d="M22 30V18a10 10 0 0 1 20 0v12"/>'),
  play: '<svg class="ic" viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="10" width="56" height="44" rx="9" fill="#fff"/><path d="m26 21 18 11-18 11z" fill="#8a4df0"/></svg>',
  on: SV('<path d="M8 24h11l15-13v42L19 40H8z" fill="#1f9cf0"/><path d="M43 22c6 6 6 14 0 20M50 14c11 11 11 25 0 36"/>'), off: SV('<path d="M8 24h11l15-13v42L19 40H8z" fill="#c4ccd8"/><path d="m44 24 14 16M58 24 44 40" stroke="#f0483e"/>'), pause: SV('<path d="M22 14v36M42 14v36" stroke-width="10"/>'), close: SV('<path d="m16 16 32 32M48 16 16 48" stroke-width="8"/>'), back: SV('<path d="M40 12 18 32l22 20" stroke-width="8"/>'),
  gear: SV('<path d="M32 6v52M6 32h52M14 14l36 36M50 14 14 50" stroke-width="11"/><circle cx="32" cy="32" r="17" fill="#c4ccd8"/><circle cx="32" cy="32" r="6" fill="#fff"/>'),
  hand: '<svg viewBox="0 0 64 64" fill="#fff" stroke="#22304a" stroke-width="4" stroke-linejoin="round" aria-hidden="true"><path d="M24 60c-4-8-13-16-14-21-1-4 4-6 7-3l6 6V11c0-6 9-6 9 0v17c1-4 8-4 8 1 2-3 8-2 8 2 2-2 7-1 7 4 0 12-2 18-6 25z"/></svg>',
};
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dailySeed = s => { let h = 2166136261; for (const c of 'chowder' + s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ (h >>> 13)) & 0xFFFFF; };

const UI = (() => {
  let S = null, scr = 'ready', cur = null, acc = 0, lastT = 0, paused = false, drag = null, overT = 0, hudC = {}, handT = 0, passed = false, res = null, uiT = 0, pend = null, guard = 0, hintT = 0, lastUp = null;
  const D = () => Store.d, snap = () => { const u = D().up; return { crew: u.crew, dmg: u.dmg, rate: u.rate }; };
  const adsOK = () => Money.ready(D().runs), offered = {}, offer = place => { const k = place + D().runs; if (!offered[k]) { offered[k] = 1; Track.log('offer_shown', { place }); } };
  const canBuy = k => D().up[k] < CFG.up[k].max && D().coins >= upCost(k, D().up[k]);
  const allDone = () => D().level > CFG.levels;
  const mainRun = () => allDone() ? { mode: 'endless', level: CFG.endless.startLevel, seed: (Math.random() * 0xFFFFF) | 0, load: snap() } : { mode: 'level', level: D().level, seed: levelSeed(D().level), load: snap() };
  const dailyRun = () => ({ mode: 'daily', level: CFG.std.level, seed: dailySeed(today()), load: Object.assign({}, CFG.std.load) });
  const runName = o => o.mode === 'daily' ? 'Daily Challenge' : o.mode === 'endless' ? 'Endless Tide' : 'Pier ' + o.level;
  const themeOf = o => o.mode === 'daily' ? o.seed % 4 : Math.floor((o.level - 1) / 2);
  const key = o => o.mode + ':' + o.seed + ':' + o.level + ':' + [o.load.crew, o.load.dmg, o.load.rate].join('.');

  function begin(o, live = true) {
    cur = o; const par = o.mode === 'endless' ? CFG.endless.par : o.load; S = createRun({ mode: o.mode, level: o.level, seed: o.seed, load: o.load, par });
    View.start(S, D().skin, themeOf(o)); acc = 0; overT = 0; passed = false; res = null; paused = false; hudC = {}; scr = live ? 'run' : 'ready'; drag = null; Snd.setMode(live ? 1 : 0); live ? hud() : ready(); if (live && o.mode !== 'daily' && !o.target) { const u = snap(), t = u.crew + u.dmg + u.rate; if (lastUp !== null && t > lastUp) { tip('Squad upgraded!'); View.power(); } lastUp = t; }
  }
  function hud() {
    ui.innerHTML = `<div id="vig"></div><div id="hud"><div id="prog"><i></i><b></b></div><div class="r"><button class="rnd" data-a="mute" aria-label="Sound">${D().mute ? I.off : I.on}</button><button class="rnd" data-a="pause" aria-label="Pause">${I.pause}</button></div><div id="stat"><span class="pill">${I.star}<span id="sc">0</span></span><span class="pill">${I.fish}<span id="ca">0</span></span>${cur.target ? `<span class="pill" id="target">Beat ${esc(cur.target.name)}: ${num(cur.target.score)}</span>` : cur.mode === 'daily' && D().daily.day === today() && D().daily.best ? `<span class="pill" id="target">Your best: ${num(D().daily.best)}</span>` : ''}</div></div><div id="tip" class="out"></div>${D().runs === 0 ? `<div id="hand" class="out">${I.hand}Drag</div>` : ''}`; handT = 0;
  }
  const targetScore = () => cur.target ? cur.target.score : cur.mode === 'daily' && D().daily.day === today() ? D().daily.best : 0;
  const tip = t => { const e = $('#tip'); if (e) { e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); } };
  function ready() {
    const o = cur, n = ['crew', 'dmg', 'rate', 'grill', 'recipe', 'net'].filter(canBuy).length, b = BOSS_INFO[S.stageData.boss.kind];
    ui.innerHTML = `<div id="ready"><span class="pill tl">${I.coin}<span id="coins">${num(D().coins)}</span></span><div class="tr"><button class="rnd" data-a="mute" aria-label="Sound">${D().mute ? I.off : I.on}</button>${CFG.app ? `<button class="rnd" data-a="settings" aria-label="Settings">${I.gear}</button>` : ''}</div><h1 class="out">Holy<br>Chowder</h1><div class="lv out">${runName(o)}<small>${o.mode === 'endless' ? 'Best ' + num(D().bestEndless) : 'Boss: ' + b.name}</small></div><div class="nav"><button data-a="dock">${I.dock}Dock${n ? `<span class="dot">${n}</span>` : ''}</button><button data-a="daily">${I.daily}Daily</button><button data-a="friends">${I.friends}Friends</button>${Money.shop(D().runs) ? `<button data-a="shop">${I.shop}Shop</button>` : CFG.app && D().skins.length > 1 ? `<button data-a="shop">${I.shop}Outfits</button>` : ''}</div></div><div id="hand" class="out">${I.hand}Drag to start</div>`;
  }
  function home() { begin(mainRun(), false); }

  // ---- end of a run
  function finish() {
    const d = D(), win = S.state === 'win', first = S.banked === undefined; scr = 'over';
    const got = Math.round(S.catch * Dock.net()) - (S.banked || 0); S.banked = (S.banked || 0) + got; d.raw += got; if (first) d.runs++;
    const sc = shareScore(S); let best = 0, isBest = false;
    if (cur.mode === 'daily') { if (cur.seed === dailySeed(today())) { if (d.daily.day !== today()) d.daily = { day: today(), best: 0 }; best = d.daily.best; isBest = sc > best; d.daily.best = Math.max(best, sc); } } else if (cur.mode === 'endless' && !cur.target) { best = d.bestEndless; isBest = sc > best; d.bestEndless = Math.max(best, sc); } else if (!cur.target) { best = d.best[cur.level] || 0; isBest = sc > best; d.best[cur.level] = Math.max(best, sc); }
    let unlocked = ''; if (win && cur.mode === 'level' && !cur.target && cur.level === d.level) { d.level++; d.wins++; if (d.level === 6 && !d.skins.includes('guard')) { d.skins.push('guard'); d.skin = 'guard'; unlocked = 'Lifeguard outfit unlocked!'; } if (d.level > CFG.levels) unlocked = 'Endless Tide unlocked!'; }
    if (cur.target || cur.mode === 'daily') addBoard(cur, d.name || 'YOU', sc, true);
    if (!win && cur.mode === 'level') { S.bestProg = runProgress(S); }
    guard = performance.now() + 280; Store.save(); res = { win, sc, best, isBest, got, unlocked, doubled: res ? res.doubled : false }; Track.log('run_end', { mode: cur.target ? 'friend' : cur.mode, level: cur.level, win: win ? 1 : 0, secs: S.t, score: sc, revived: S.revived ? 1 : 0 }); if (d.runs >= CFG.adsFromRun) Ads.start(); results();
  }
  const how = () => S.boss ? .74 + .26 * (1 - S.boss.hp / S.boss.hp0) : runProgress(S) * .74;
  function lossLine() {
    if (S.boss) { const p = Math.max(1, Math.ceil(S.boss.hp / S.boss.hp0 * 100)); return [p <= 20 ? 'So close!' : p < 60 ? 'Almost!' : 'Good fight!', `${BOSS_INFO[S.boss.kind].name} had ${p}% health left`]; }
    if (cur.mode === 'endless') return ['Washed out!', `You sank ${S.bossKills} boss${S.bossKills === 1 ? '' : 'es'}`];
    const p = Math.round(runProgress(S) * 100); return [p > 70 ? 'So close!' : 'Washed out!', `${p}% of the way to the boss`];
  }
  const upName = { crew: 'More otters', dmg: 'More power', rate: 'Faster fire', grill: 'More grills', recipe: 'Better recipe', net: 'Bigger nets' };
  const upEff = k => { const l = D().up[k], pc = CFG.up[k].per * 100; return k === 'crew' ? `Start with ${1 + l + 1}` : k === 'grill' ? `+${Math.round(45 / (1 + l * .45))}% cooking` : `+${Math.round(k === 'recipe' ? 22 / (1 + l * .22) : k === 'net' ? 12 / (1 + l * .12) : k === 'dmg' ? 13 / (1 + l * .13) : 9 / (1 + l * .09))}% ${k === 'dmg' ? 'damage' : k === 'rate' ? 'speed' : k === 'recipe' ? 'coins' : 'catch'}`; };
  const upCard = (k, free) => { const l = D().up[k], c = upCost(k, l), mx = l >= CFG.up[k].max; return `<button class="up ${free ? 'free can' : ''}" data-a="${free ? 'freeup' : 'buy'}" data-k="${k}"><span style="display:contents">${I[k].replace('<svg', '<svg class="k"')}</span><span>${upName[k]}</span><em>${mx ? 'Max' : upEff(k)}</em><span class="c">${mx ? 'MAX' : free ? I.play + 'Free' : I.coin + num(c)}</span><span class="f"><i></i></span></button>`; };
  function results() {
    const r = res, [h, sub] = r.win ? [cur.mode === 'level' ? 'Pier cleared!' : 'Challenge cleared!', r.unlocked || (r.isBest && r.best ? 'New best score!' : `${S.n} otters made it`)] : lossLine();
    let vs = ''; if (cur.target) { const df = r.sc - cur.target.score; vs = df > 0 ? `You beat ${esc(cur.target.name)} by ${num(df)}!` : df === 0 ? `Dead even with ${esc(cur.target.name)}!` : `${esc(cur.target.name)} leads by ${num(-df)}`; }
    const canRev = !r.win && !S.revived && adsOK() && !cur.target && cur.mode !== 'daily', dbl = adsOK() && !r.doubled && r.got > 0; if (canRev) offer('revive'); if (dbl) offer('double_catch');
    const again = cur.target || cur.mode === 'daily' ? 'Play again' : r.win ? (allDone() ? 'Endless Tide' : 'Next pier') : 'Try again';
    ui.innerHTML = `<div class="big out">${h}<small>${vs || sub}</small></div><div class="sheet" id="res">${!r.win && cur.mode !== 'endless' ? `<div class="how" aria-hidden="true"><i style="width:${how() * 100}%"></i><b style="left:74%"></b><span>Boss</span></div>` : ''}<div class="nums"><div>${num(r.sc)}<small>Score</small></div><div>${num(Math.max(r.best, r.sc))}<small>Best</small></div><div>${I.fish} ${num(S.banked * (r.doubled ? 2 : 1))}<small>Catch</small></div></div>
<div class="coinbar"><span id="next"></span><span class="pill">${I.coin}<span id="coins">0</span></span></div><div class="ups">${['crew', 'dmg', 'rate'].map(k => upCard(k)).join('')}</div>
${canRev || dbl ? `<div class="row">${canRev ? `<button class="btn ad" data-a="revive">${I.play}Revive</button>` : ''}${dbl ? `<button class="btn ad" data-a="double">${I.play}Double catch</button>` : ''}</div>` : ''}
<button class="btn go" data-a="again">${again}</button><div class="row"><button class="btn pale" data-a="dock">Dock</button><button class="btn gold" data-a="challenge" style="flex:1.7">Challenge a friend</button></div></div>`; live();
  }
  // refresh coins, costs and "how close" bars several times a second
  function live() {
    const c = $('#coins'); if (c) c.textContent = num(D().coins);
    ui.querySelectorAll('.up').forEach(b => { if (b.classList.contains('free')) return; const k = b.dataset.k, l = D().up[k], cost = upCost(k, l), can = canBuy(k); b.classList.toggle('can', can); const i = b.querySelector('.f i'); if (i) i.style.transform = `scaleX(${l >= CFG.up[k].max ? 1 : Math.min(1, D().coins / cost)})`; });
    const n = $('#next'); if (n) { const k = ['crew', 'dmg', 'rate'].filter(k => D().up[k] < CFG.up[k].max).sort((a, b) => upCost(a, D().up[a]) - upCost(b, D().up[b]))[0]; const need = k ? upCost(k, D().up[k]) - D().coins : 0; n.textContent = !k ? 'Squad fully upgraded' : need <= 0 ? 'Upgrade ready!' : D().raw >= 1 ? `Cooking your catch: ${num(D().raw)} left` : `${num(Math.ceil(need))} coins to next upgrade`; }
    const q = $('#rawn'); if (q) q.textContent = D().raw >= 1 ? `${Dock.dish()} · ${(Dock.rate()).toFixed(0)} a second · tap to cook faster` : 'Grill is empty. Go catch more!';
  }
  // ---- dock
  function dock() {
    const free = adsOK() && D().runs - D().freeRun >= CFG.freeUpgradeEvery ? ['crew', 'dmg', 'rate', 'grill', 'recipe', 'net'].filter(k => D().up[k] < CFG.up[k].max).sort((a, b) => upCost(a, D().up[a]) - upCost(b, D().up[b]))[0] : null;
    if (free) offer('free_upgrade'); scr = 'dock'; Snd.setMode(0); ui.innerHTML = `<div class="tl"><button class="rnd" data-a="home" aria-label="Back">${I.back}</button></div><div class="tr"><span class="pill" style="font-size:24px">${I.coin}<span id="coins"></span></span></div><div class="sheet" style="animation:none"><p class="sub"><span id="rawn"></span></p><div class="ups">${['crew', 'dmg', 'rate', 'grill', 'recipe', 'net'].map(k => upCard(k, k === free)).join('')}</div><button class="btn go" data-a="play">${allDone() ? 'Endless Tide' : 'Play Pier ' + D().level}</button></div>`; live();
  }
  function buy(k, free) { const d = D(); if (d.up[k] >= CFG.up[k].max) return; if (!free) { if (!canBuy(k)) { Snd.no(); toast(`${num(Math.ceil(upCost(k, d.up[k]) - d.coins))} more coins needed`); return; } d.coins -= upCost(k, d.up[k]); } else d.freeRun = d.runs; d.up[k]++; Track.log('upgrade', { kind: k, to: d.up[k], free: free ? 1 : 0 }); Snd.buy(); Store.save(); if (scr === 'dock') dock(); else if (scr === 'over') { const b = ui.querySelector(`.up[data-k="${k}"]`); if (b) b.outerHTML = upCard(k); live(); } }
  // ---- friends
  function addBoard(o, name, score, me) { const d = D(), k = key(o); let g = d.board.find(g => g.k === k); if (!g) { g = { k, o: { mode: o.mode, seed: o.seed, level: o.level, load: o.load }, day: o.mode === 'daily' && o.seed === dailySeed(today()) ? today() : '', s: [] }; d.board.unshift(g); } else { d.board = [g].concat(d.board.filter(x => x !== g)); } const e = g.s.find(e => me ? e.me : !e.me && e.n === name); if (e) { e.v = Math.max(e.v, score); if (me) e.n = name; } else g.s.push({ n: name, v: score, me: me ? 1 : 0 }); g.s.sort((a, b) => b.v - a.v); g.s.length = Math.min(g.s.length, 20); d.board.length = Math.min(d.board.length, 25); Store.save(); }
  function friends(msg) {
    scr = 'menu'; ui.innerHTML = `<div class="shade" data-a="home"></div><div class="sheet" style="height:84%"><button class="rnd x" data-a="home" aria-label="Close">${I.close}</button><h2>Friends</h2><label>Got a code? Paste it here<input id="code" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCDE-FGHJK-..."></label><button class="btn" data-a="usecode">Play their level</button><p class="sub" id="cmsg">${msg || 'Same level, same otters, same power.'}</p><div class="scroll">${D().board.length ? D().board.map((g, i) => `<div class="grp"><h3><span>${runName(g.o)}${g.day ? ' · ' + g.day : ''}</span><button class="btn" data-a="board" data-i="${i}">Play</button></h3>${g.s.map((e, j) => `<p class="${e.me ? 'me' : ''}"><span>${j + 1}. ${esc(e.me ? 'You' : e.n)}</span><span>${num(e.v)}</span></p>`).join('')}</div>`).join('') : '<div class="grp"><p>No scores yet. Finish a run, then tap Challenge a friend.</p></div>'}</div></div>`;
  }
  const toRun = c => ({ mode: c.mode, seed: c.seed, level: c.level, load: c.load, target: { name: c.name, score: c.score } });
  function useCode(str) { const c = decodeCode(str); if (!c) return false; addBoard(c, c.name, c.score, false); pend = toRun(c); intro(); return true; }
  function intro() { const c = pend; begin(c, false); scr = 'menu'; ui.innerHTML = `<div class="mid"><h2>${esc(c.target.name)} challenged you!</h2><div class="card"><div class="m">${runName(c)}</div><div class="s">${num(c.target.score)}</div><div class="m">Score to beat</div></div><p>You get the same level and the same power they had.</p><button class="btn go" data-a="accept">Beat it</button><button class="link" data-a="home">Not now</button></div>`; }
  let shareData = null;
  function challenge() {
    addBoard(cur, D().name || 'YOU', res.sc, true); scr = 'menu'; ui.innerHTML = `<div class="shade" data-a="backres"></div><div class="sheet"><button class="rnd x" data-a="backres" aria-label="Close">${I.close}</button><h2>Beat this!</h2><div class="card"><div class="m">${runName(cur)}</div><div class="s">${num(res.sc)}</div><div class="m" id="cwho"></div></div><label>Your name<input id="name" maxlength="8" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="OTTER" value="${esc(D().name)}"></label><div class="code" id="ctext"></div><button class="btn go" data-a="send">Send challenge</button><p class="sub" id="cmsg">They play the same level with the same power.</p></div>`; mkShare(); $('#name').addEventListener('input', mkShare);
  }
  function mkShare() { const n = cleanName($('#name').value); D().name = n; const code = encodeCode({ mode: cur.mode, seed: cur.seed, level: cur.level, load: cur.load, score: res.sc, name: n }), url = Share.link(code); shareData = { code, url, text: `I scored ${num(res.sc)} on Holy Chowder (${runName(cur)}). Beat me! Code: ${code}` }; $('#ctext').textContent = code; $('#cwho').textContent = (n || 'OTTER') + (S.bossKills ? ` · ${S.bossKills} boss${S.bossKills > 1 ? 'es' : ''} sunk` : ''); }
  // ---- shop
  function shop() {
    scr = 'menu'; const d = D(), P = Money.products, it = (ic, n, s, b) => `<div class="item">${ic}<div>${n}<small>${s}</small></div>${b}</div>`, pb = (sku, own) => own ? '<span class="sub">Owned</span>' : `<button class="btn gold" data-a="sku" data-k="${sku}">${P[sku].price}</button>`;
    const sk = (id, how) => { const own = d.skins.includes(id), pic = I.crew.replace(/#a06a42/g, SKINS[id].shirt); return it(pic, SKINS[id].name, own ? 'Looks only' : how, own ? `<button class="btn ${d.skin === id ? 'pale' : ''}" data-a="wear" data-k="${id}">${d.skin === id ? 'Wearing' : 'Wear'}</button>` : id === 'pirate' || id === 'gold' ? pb(id, false) : '<span class="sub">Locked</span>'); };
    if (CFG.app) { ui.innerHTML = `<div class="shade" data-a="home"></div><div class="sheet"><button class="rnd x" data-a="home" aria-label="Close">${I.close}</button><h2>Outfits</h2><div class="scroll">${sk('sailor', '')}${sk('guard', 'Clear pier 5 to unlock')}</div></div>`; return; }
    ui.innerHTML = `<div class="shade" data-a="home"></div><div class="sheet" style="height:84%"><button class="rnd x" data-a="home" aria-label="Close">${I.close}</button><h2>Shop</h2><p class="sub">Demo shop. Nothing here charges you.</p><div class="scroll">${it(I.dock, P.starter.name, P.starter.desc, pb('starter', d.starter))}${it(I.rate, P.noads.name, P.noads.desc, pb('noads', d.noAds))}${sk('sailor', '')}${sk('guard', 'Clear pier 5 to unlock')}${sk('chef', 'Comes in the Starter Crate')}${sk('pirate', 'Looks only, no power')}${sk('gold', 'Looks only, no power')}</div></div>`;
  }
  // ---- settings and privacy (the apps only)
  function settings() { scr = 'menu'; ui.innerHTML = `<div class="shade" data-a="home"></div><div class="sheet"><button class="rnd x" data-a="home" aria-label="Close">${I.close}</button><h2>Settings</h2><div class="item">${I.rate}<div>Vibration<small>A light buzz on gates and hits</small></div><button class="btn ${D().noBuzz ? 'pale' : ''}" data-a="buzz">${D().noBuzz ? 'Off' : 'On'}</button></div><div class="item">${I.star.replace('class="ic" ', '')}<div>Share play stats<small>Helps us tune the game. Never your name</small></div><button class="btn ${D().noStats ? 'pale' : ''}" data-a="stats">${D().noStats ? 'Off' : 'On'}</button></div>${Ads.choices ? '<button class="btn pale" data-a="adchoices">Ad privacy choices</button>' : ''}<button class="btn pale" data-a="privacy">Privacy policy</button></div>`; }
  function privacy() { scr = 'menu'; ui.innerHTML = `<div class="shade" data-a="settings"></div><div class="sheet" style="height:84%"><button class="rnd x" data-a="settings" aria-label="Close">${I.close}</button><h2>Privacy policy</h2><div class="scroll">${CFG.privacy.split('\n').map(l => l[0] === '#' ? `<h3 style="font-weight:400;font-size:21px;margin:8px 0 -4px">${esc(l.slice(2))}</h3>` : `<p class="sub" style="text-align:left">${esc(l)}</p>`).join('')}</div></div>`; }
  function back() { if (scr === 'run') { paused ? home() : pause(true); } else if (scr === 'ready') Native.leave(); else if (scr === 'menu' && $('[data-a=backres]')) { scr = 'over'; results(); } else home(); }
  // ---- demo ad and demo purchase (what the Money provider calls)
  const modal = html => { const m = document.createElement('div'); m.style.cssText = 'inset:0;pointer-events:auto;z-index:8'; m.innerHTML = `<div class="shade" style="position:absolute"></div><div class="mid" style="position:absolute">${html}</div>`; ui.appendChild(m); return m; };
  function demoAd(place) { return new Promise(done => { const m = modal(`<h2>Ad placeholder</h2><p>Demo only. A real 15 to 30 second ad would play here.</p><div class="adbar"><i style="transform:scaleX(0)"></i></div><p id="adn">Reward in 3</p><button class="link">Skip, no reward</button>`), t0 = performance.now(), bar = m.querySelector('i'), n = m.querySelector('#adn'); let on = true; const end = v => { if (!on) return; on = false; m.remove(); done(v); }; m.querySelector('.link').addEventListener('click', () => end(false)); (function f() { if (!on) return; const u = (performance.now() - t0) / 3000; bar.style.transform = `scaleX(${Math.min(1, u)})`; n.textContent = 'Reward in ' + Math.max(1, Math.ceil(3 - u * 3)); u >= 1 ? end(true) : setTimeout(f, 50); })(); }); }
  function demoBuy(q) { return new Promise(done => { const m = modal(`<h2>${q.name}</h2><p>${q.desc}</p><p>Demo purchase. You will not be charged ${q.price}.</p><button class="btn go">Get it free (demo)</button><button class="link">Cancel</button>`); const end = v => { m.remove(); done(v); }; m.querySelector('.go').addEventListener('click', () => end(true)); m.querySelector('.link').addEventListener('click', () => end(false)); }); }
  function toast(t) { let e = $('#toast'); if (e) e.remove(); e = document.createElement('div'); e.id = 'toast'; e.innerHTML = '<span></span>'; e.firstChild.textContent = t; ui.appendChild(e); setTimeout(() => e.remove(), 2200); }
  function pause(v) { if (scr !== 'run' || paused === v) return; paused = v; drag = null; const o = $('#pz'); if (o) o.remove(); if (v) { const m = modal(`<h2>Paused</h2><button class="btn go" data-a="resume">Resume</button><div class="row"><button class="btn pale" data-a="restart">Restart</button><button class="btn pale" data-a="home">Quit run</button></div>`); m.id = 'pz'; } else lastT = performance.now(); }

  const ACT = {
    mute(b) { D().mute = !D().mute; Snd.mute(D().mute); b.innerHTML = D().mute ? I.off : I.on; Store.save(); }, pause: () => pause(true), resume: () => pause(false), restart: () => begin(cur), home,
    again() { begin(cur.target || cur.mode === 'daily' ? cur : mainRun()); }, play: () => begin(mainRun()), dock, daily: () => begin(dailyRun()), friends: () => friends(), shop, settings, privacy, stats() { D().noStats = !D().noStats; Store.save(); Ads.setStats(!D().noStats); settings(); }, adchoices: () => Ads.review(), buzz() { D().noBuzz = !D().noBuzz; Store.save(); Native.buzz('MEDIUM', 0); settings(); }, challenge, accept: () => begin(pend), backres() { scr = 'over'; results(); },
    buy: b => buy(b.dataset.k), async freeup(b) { const k = b.dataset.k; if (await Money.rewarded('free_upgrade')) buy(k, true); },
    async revive() { if (await Money.rewarded('revive')) { reviveRun(S); overT = 0; scr = 'run'; hud(); View.revive(); Snd.setMode(S.boss ? 2 : 1); lastT = performance.now(); acc = 0; } },
    async double() { if (res.doubled) return; if (await Money.rewarded('double_catch')) { res.doubled = true; D().raw += S.banked; Store.save(); Snd.power(); results(); toast(`+${num(S.banked)} catch`); } },
    usecode() { if (!useCode($('#code').value)) { Snd.no(); $('#cmsg').textContent = 'That code does not look right. Check it and try again.'; } }, board(b) { const g = D().board[+b.dataset.i], top = g.s.find(e => !e.me) || g.s[0]; begin(Object.assign({}, g.o, { target: { name: top.me ? 'YOUR BEST' : top.n, score: top.v } })); },
    async send() { addBoard(cur, D().name || 'YOU', res.sc, true); const r = await Share.send(shareData.text, shareData.url), m = $('#cmsg'); Track.log('challenge_sent', { how: r, mode: cur.mode }); if (m) m.textContent = r === 'shared' ? 'Sent!' : r === 'copied' ? 'Copied. Paste it to your friend.' : r === 'manual' ? 'Press and hold the code to copy it.' : 'They play the same level with the same power.'; if (r === 'copied') toast('Copied!'); },
    async sku(b) { if (await Money.buy(b.dataset.k)) { Snd.buy(); shop(); toast('Demo purchase added'); } }, wear(b) { D().skin = b.dataset.k; Store.save(); shop(); },
  };
  ui.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || performance.now() < guard) return; Snd.init(); if (!['buy', 'usecode'].includes(b.dataset.a)) Snd.tap(); ACT[b.dataset.a](b); });

  // ---- steering: drag anywhere, relative to where the thumb landed
  const cv = $('#c'), gain = () => CFG.road * 2 * 1.42 / Math.min(cv.clientWidth, 520);
  cv.addEventListener('pointerdown', e => { Snd.init(); if (scr === 'dock') { Dock.poke(); return; } if (scr === 'ready') begin(cur); if (scr !== 'run' || paused) return; drag = { id: e.pointerId, x: e.clientX, tx: S.tx }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || scr !== 'run') return; let t = drag.tx + (e.clientX - drag.x) * gain(); const l = CFG.road - .45; if (t > l) { drag.tx -= t - l; t = l; } if (t < -l) { drag.tx += -l - t; t = -l; } S.tx = t; handT += .2; });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (drag && e.pointerId === drag.id) drag = null; Snd.init(); });
  document.addEventListener('touchend', () => Snd.init(), { passive: true });
  document.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('.scroll,input')) e.preventDefault(); }, { passive: false });
  for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => { if (!(e.target.closest && e.target.closest('input,.code'))) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (scr === 'ready' && /Arrow|Space/.test(e.code)) begin(cur); if (e.key === 'ArrowLeft') S.tx -= 1.2; if (e.key === 'ArrowRight') S.tx += 1.2; if (e.key === 'Escape') pause(!paused); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Snd.pause(); Store.save(); } else { Snd.resume(); const c = Dock.offline(); if (c >= 1 && scr !== 'run') toast(`The dock earned ${num(c)} coins`); lastT = performance.now(); } }); document.addEventListener('focusout', () => setTimeout(() => window.scrollTo(0, 0), 60)); addEventListener('pagehide', () => Store.save());
  addEventListener('resize', () => GLR.resize()); addEventListener('orientationchange', () => setTimeout(() => GLR.resize(), 200));
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && scr !== 'run') useCode(h); });

  const BUZZ = { gate: 'LIGHT', strike: 'MEDIUM', bump: 'MEDIUM', boom: 'HEAVY', bossland: 'HEAVY', bossdie: 'HEAVY', win: 'MEDIUM' };
  View.onEvent = e => { if (e.k === 'boss') tip(BOSS_INFO[e.kind].name + '!'); if (e.k === 'bossland' && S.boss) tip(BOSS_INFO[S.boss.kind].tip); if (e.k === 'bossdie' && S.mode === 'endless') tip('The tide rises!'); const z = BUZZ[e.k]; if (z) Native.buzz(z); };
  // One short hint the first time each thing shows up, then never again.
  const HINT = [['neg', e => e.k === 'gate' && e.g === 'add' && e.v < 0, 'Shoot red gates up!'], ['mul', e => e.g === 'mul', 'Locked gates never grow!'], ['urchin', e => e.t === 'urchin', 'Dodge the urchins!'], ['barrel', e => e.k === 'barrel', 'Shoot the barrel!'], ['cage', e => e.k === 'cage', 'Break the cage!'], ['brute', e => e.t === 'brute', 'Big one! Focus fire!']];
  function hints() { const seen = D().seen || (D().seen = {}); for (const [k, f, t] of HINT) if (!seen[k] && S.ents.some(e => e.at - S.dist < 40 && f(e))) { seen[k] = 1; tip(t); return; } }
  function hudTick(dt) {
    hintT += dt; if (hintT > .3) { hintT = 0; hints(); }
    const h = hudC, set = (id, v) => { if (h[id] !== v) { h[id] = v; const e = $(id); if (e) e.textContent = v; } }; set('#sc', num(S.score)); set('#ca', num(S.catch)); const b = S.boss, f = b ? clamp(b.hp / b.hp0, 0, 1) : runProgress(S); const pr = $('#prog'); if (pr) { const q = Math.round(f * 200); if (h.f !== q) { h.f = q; pr.firstChild.style.transform = `scaleX(${f})`; } if (h.b !== !!b) { h.b = !!b; pr.classList.toggle('boss', !!b); } set('#prog b', b ? BOSS_INFO[b.kind].name : S.mode === 'endless' ? `Wave ${S.stage + 1}` : runName(cur)); }
    const t = targetScore(); if (t && !passed && S.score > t) { passed = true; const e = $('#target'); if (e) { e.classList.add('beat'); e.textContent = cur.target ? `You passed ${cur.target.name}!` : 'New best!'; } tip('In the lead!'); Snd.power(); }
    handT += dt; const hd = $('#hand'); if (hd && handT > 5) hd.remove(); const v = $('#vig'); if (v) { const k = S.n > 0 && S.n < S.peak * .25 && S.peak > 8 ? .35 : 0; if (h.v !== k) { h.v = k; v.style.opacity = k; } }
  }
  // Drop resolution if the phone cannot keep up; undo it if that did not help (Low Power Mode caps at 30fps).
  const Q = { n: 0, s: 0, prev: 0, stop: false }; function quality(ms) { if (Q.stop || document.hidden || ms > 200) return; Q.n++; Q.s += ms; if (Q.n < 100) return; const a = Q.s / Q.n; Q.n = Q.s = 0; if (Q.prev) { if (a > Q.prev * .92) { GLR.scale = Math.min(1, GLR.scale / .8); Q.stop = true; return; } Q.prev = 0; } if (a > 19.5 && GLR.scale > .55) { Q.prev = a; GLR.scale *= .8; } }
  function loop(now) {
    requestAnimationFrame(loop); const raw = now - lastT; lastT = now; const dt = clamp(raw / 1000, 0, .05); if (document.hidden) return; quality(raw); Dock.tick(dt); uiT += dt; if (uiT > .12) { uiT = 0; if (scr === 'over' || scr === 'dock') live(); }
    if (scr === 'dock') { const sh = $('.sheet'); Dock.draw(dt, sh ? clamp(sh.offsetHeight / innerHeight, .2, .75) : .5); return; } if (paused || !S) return;
    if (scr === 'run' && !Native.front) { View.frame(0, acc); return; } const ts = View.frame(dt, acc); if (scr === 'run') { acc += dt * ts; let k = 0; while (acc >= CFG.step && k++ < 5) { acc -= CFG.step; simStep(S); } if (acc > CFG.step) acc = 0; hudTick(dt); if (S.state === 'dead' || S.state === 'win') { overT += dt; if (overT > (S.state === 'win' ? 1.9 : 1.0)) finish(); } }
  }
  async function boot() {
    await Store.hydrate(); Native.onBack(back); Ads.begin(); if (D().runs >= CFG.adsFromRun) Ads.start();
    try { await Promise.race([document.fonts.load('40px Lilita', '0Aa'), new Promise(r => setTimeout(r, 800))]); } catch (e) {}
    if (!GLR.init(cv)) { ui.innerHTML = '<div class="mid"><h2>'+(CFG.app?'This phone':'This browser')+' cannot draw the game</h2><p>It needs WebGL 2. '+(CFG.app ? 'Update your phone and try again.' : 'Update iOS or try Safari.')+'</p></div>'; return; }
    GLR.resize(); buildModels(); buildAtlas(); Snd.mute(D().mute); const off = Dock.offline(); const h = location.hash.slice(1); if (!(h && useCode(h))) begin(mainRun(), D().runs === 0); if (off >= 1 && scr === 'ready') toast(`The dock earned ${num(off)} coins`); lastT = performance.now(); requestAnimationFrame(loop);
  }
  return { boot, demoAd, demoBuy, toast, dbg: { get S() { return S; }, get scr() { return scr; }, get cur() { return cur; }, get res() { return res; }, get paused() { return paused; }, get d() { return D(); }, begin, finish, dock, home, step(n) { while (n-- > 0) { simStep(S); } } } };
})();
window.__game = { ui: UI.dbg, Ads, Track, Money, Native, Store, Share, CFG, GLR, View, Snd, encodeCode, decodeCode, Dock, simStep, createRun, levelSeed };
UI.boot();
