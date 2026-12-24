// Draws a run. Reads the simulation, never changes it.
const BOSS_INFO = { crab: { name: 'Clawdius', tip: 'Dodge the claws!', col: [1, .3, .2] }, puffer: { name: 'Baron von Puff', tip: 'Slide through the gap!', col: [1, .75, .1] }, squid: { name: 'Madame Inkwell', tip: 'Cross behind the slam!', col: [1, .35, .7] }, angler: { name: 'The Gulper', tip: 'Outrun the beam!', col: [.6, 1, .3] } };
const THEMES = [
  { n: 'Sunny Pier', top: [.18, .62, .98], hor: [.78, .95, 1], sea: [.16, .78, .85], sea2: [.06, .56, .78], light: [1, .97, .88], amb: [.66, .72, .82], deck: ['#eec88d', '#e2b878'], prop: 'palm' },
  { n: 'Coral Bay', top: [.1, .72, .82], hor: [.86, 1, .92], sea: [.2, .86, .74], sea2: [.05, .62, .68], light: [1, .98, .9], amb: [.68, .74, .78], deck: ['#f5e3c4', '#ead3ac'], prop: 'rock' },
  { n: 'Sunset Wharf', top: [.95, .42, .42], hor: [1, .84, .56], sea: [.98, .56, .45], sea2: [.62, .3, .52], light: [1, .86, .68], amb: [.76, .62, .72], deck: ['#d99a63', '#c98852'], prop: 'boat' },
  { n: 'Moonlit Dock', top: [.1, .1, .34], hor: [.36, .4, .8], sea: [.16, .3, .66], sea2: [.08, .13, .4], light: [.86, .9, 1], amb: [.62, .64, .92], deck: ['#8d86b8', '#7d76a8'], prop: 'light' },
];
const fmt = v => { v = Math.max(0, v); return v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(0) + 'K' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'K' : String(Math.ceil(v)); };
const lerp = (a, b, t) => a + (b - a) * t;
const View = (() => {
  const G = GLR, A = G.atlas, P = [], MAXP = 520; for (let i = 0; i < MAXP; i++) P.push({ on: false });
  let pi = 0, S = null, T = THEMES[0], deck = [], time = 0, shake = 0, slow = 1, slowT = 0, freeze = 0, recoil = 0, camX = 0, zoom = 0, fwd = .9, best = 0, cheer = 0, deadT = 0, rateFx = 0, hurtFx = 0, bossY = 0, bossSq = 0, crowdPop = 0;
  let cx = new Float32Array(260), cz = new Float32Array(260), cs = new Float32Array(260), cn = 0, otter = null, dmgAcc = {}, bossFx = null, onEv = null, lastTick = 0;
  function p(o) { const q = P[pi]; pi = (pi + 1) % MAXP; q.on = true; q.t = 0; q.life = .5; q.x = q.y = q.z = q.vx = q.vy = q.vz = 0; q.g = 0; q.s = .3; q.s1 = 0; q.r = q.gr = q.b = 1; q.a = 1; q.u = A.dot; q.mode = 0; q.add = 0; q.rot = 0; q.vr = 0; q.txt = null; q.home = 0; q.mesh = null; q.drag = 0; Object.assign(q, o); return q; }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const burst = (x, y, z, n, col, pow = 5, size = .22) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(.3, 1) * pow; p({ x, y, z, vx: Math.cos(a) * v, vy: rnd(.3, 1) * pow, vz: Math.sin(a) * v, g: -16, s: size * rnd(.6, 1.3), life: rnd(.35, .65), r: col[0], gr: col[1], b: col[2], u: A.dot }); } };
  const ringFx = (x, z, r, col, life = .4) => p({ x, y: .06, z, s: .4, s1: r * 2, life, u: A.ring, mode: 1, r: col[0], gr: col[1], b: col[2], add: .5 });
  const pop = (t, x, y, z, s, col, o) => p(Object.assign({ txt: t, x, y, z, vy: 2.6, s, life: .75, r: col[0], gr: col[1], b: col[2] }, o));
  const GOOD = [.35, 1, .45], BAD = [1, .35, .3], GOLD = [1, .82, .2], BLUE = [.35, .8, 1];
  const setSlow = (v, t) => { slow = v; slowT = t; };

  function start(sim, skin, theme) {
    S = sim; T = THEMES[theme % THEMES.length]; deck = T.deck.map(hex); Object.assign(G.env, { top: T.top, hor: T.hor, sea: T.sea, sea2: T.sea2, light: T.light, amb: T.amb, fog: .85, curve: .0032 });
    otter = M3['sk_' + skin] || (M3['sk_' + skin] = skin === 'sailor' ? M3.otter : buildOtter('sk_' + skin, SKINS[skin], 300));
    cn = 0; cheer = deadT = shake = slowT = freeze = hurtFx = rateFx = zoom = best = 0; slow = 1; dmgAcc = {}; bossFx = null; camX = 0; for (const q of P) q.on = false;
  }
  const COL = { grunt: [1, .42, .25], runner: [1, .55, .75], brute: [.5, .35, .95], urchin: [.75, .4, 1], crate: [.85, .58, .3], cage: [.6, .7, .85], barrel: [1, .5, .15] };
  function events() {
    for (const e of S.ev) {
      const z = -(e.z || 0);
      switch (e.k) {
        case 'shoot': recoil = 1; Snd.shoot(e.v, S.frenzy > 0); break;
        case 'hit': { if (Math.random() < .5) p({ x: e.x, y: .7, z: z + .3, s: .55, s1: .1, life: .12, u: A.glow, add: 1, r: 1, gr: .9, b: .6 }); Snd.hit(); if (e.e.t === 'brute' || e.e.k !== 'mob') { const k = e.e.id, q = dmgAcc[k] || (dmgAcc[k] = { v: 0, t: 0 }); q.v += e.d; if (time - q.t > .16) { q.t = time; pop(fmt(q.v), e.x + rnd(-.4, .4), 2.1, z + .4, .42, [1, 1, .85], { life: .4, vy: 3.2 }); q.v = 0; } } break; }
        case 'ping': p({ x: e.x, y: rnd(.3, .6), z: z + .3, vx: rnd(-6, 6), vy: rnd(1.5, 4), vz: rnd(8, 14), g: -22, s: .3, s1: .12, life: rnd(.2, .32), r: 1, gr: .95, b: .6, u: A.dot }); Snd.ping(); break;
        case 'ghit': { p({ x: e.x, y: 1.2, z: z + .1, s: .5, s1: .1, life: .12, u: A.glow, add: 1, r: .8, gr: 1, b: 1 }); if (time - lastTick > .06) { lastTick = time; Snd.tick(clamp(e.e.v / e.e.max, 0, 1)); } break; }
        case 'bhit': if (Math.random() < .6) p({ x: e.x, y: rnd(1, 2.6), z: z + .4, s: .8, s1: .2, life: .14, u: A.glow, add: 1, r: 1, gr: .85, b: .5 }); Snd.hit(); { const q = dmgAcc.boss || (dmgAcc.boss = { v: 0, t: 0 }); q.v += e.d; if (time - q.t > .14) { q.t = time; pop(fmt(q.v), e.x * .5 + rnd(-1.6, 1.6), 3.4 + rnd(0, .8), z, .6, S.frenzy > 0 ? GOLD : [1, 1, 1], { life: .5, vy: 4 }); q.v = 0; } } break;
        case 'kill': { const q = e.e, c = COL[q.t || q.k]; const big = q.k !== 'mob' || q.t === 'brute'; burst(e.x, .6, z, big ? 16 : 6, c, big ? 7 : 5, big ? .34 : .22); p({ x: e.x, y: .6, z, s: big ? 1.6 : .7, s1: big ? 3.4 : 1.6, life: .2, u: A.puff, r: 1, gr: 1, b: 1, a: .7 }); if (big) { shake = Math.max(shake, .22); freeze = Math.max(freeze, .035); Snd.smash(); ringFx(e.x, z, 2.2, [1, 1, 1]); } else Snd.kill();
          const n = Math.min(6, q.c === 'loot' ? 6 : q.loot || 0); for (let i = 0; i < n; i++) p({ x: e.x, y: .8, z, vx: rnd(-3, 3), vy: rnd(5, 8), vz: rnd(-2, 2), g: -14, life: 1, s: .62, s1: .5, u: A.ifish, home: 1 }); if (q.c === 'loot') pop('+' + q.v, e.x, 2.4, z, .9, GOLD); break; }
        case 'boom': shake = Math.max(shake, .5); freeze = .05; Snd.boom(); p({ x: e.x, y: 1, z, s: 2, s1: 9, life: .3, u: A.glow, add: 1, r: 1, gr: .7, b: .25 }); burst(e.x, .8, z, 26, [1, .6, .15], 11, .4); ringFx(e.x, z, e.r + 1, [1, .8, .3]); break;
        case 'gain': if (e.v > 0) { pop('+' + e.v, e.x, 2.6, z - .5, 1.25, GOOD, { life: 1 }); crowdPop = 1; ringFx(S.x, 0, 3.4, GOOD); const m = [200, 150, 100, 50, 25].find(m => S.n >= m && S.n - e.v < m && best < m); if (m) { best = m; pop(m + ' OTTERS!', 0, 4.4, -5, 1.1, GOLD, { life: 1.3, vy: 1 }); shake = .2; Snd.milestone(); burst(S.x, 1, 0, 20, GOLD, 9, .3); } } break;
        case 'gate': { const g = e.e, good = g.g !== 'add' || g.v >= 0; Snd.gate(good); if (!good) { shake = .3; hurtFx = 1; } p({ x: e.x, y: 1.4, z: 0, s: 3, s1: 7, life: .25, u: A.glow, add: 1, r: good ? .4 : 1, gr: good ? .9 : .3, b: good ? 1 : .3 }); break; }
        case 'rate': rateFx = 1; pop('FASTER +' + e.v + '%', e.x * .5, 3, z - .5, .8, GOLD, { life: 1 }); Snd.power(); break;
        case 'frenzy': Snd.frenzy(); shake = .25; pop('HOT SAUCE!', 0, 4, -4, 1.15, [1, .55, .15], { life: 1.3, vy: 1.2 }); break;
        case 'lose': { hurtFx = Math.min(1, hurtFx + .35 + e.v / 30); Snd.hurt(); shake = Math.max(shake, Math.min(.45, .1 + e.v * .02)); pop('-' + e.v, e.x, 2.4, .5, Math.min(1.5, .75 + e.v * .02), BAD, { life: .8 }); let k = Math.min(e.v, 14); for (let i = 0; i < k; i++) p({ x: e.x + rnd(-1, 1), y: .6, z: rnd(-.5, 1.5), vx: rnd(-6, 6), vy: rnd(6, 11), vz: rnd(-1, 4), g: -22, life: .9, s: 1, mesh: 1, vr: rnd(-12, 12) }); removeNear(e.x, e.v); break; }
        case 'fish': Snd.fish(); p({ x: e.x, y: .7, z: 0, vy: 5, life: .8, s: .8, s1: .5, u: A.ifish, home: 1 }); break;
        case 'bump': { const c = COL[e.e.t || e.e.k]; burst(e.x, .6, 0, 8, c, 6, .28); if (e.e.k !== 'mob') Snd.smash(); break; }
        case 'boss': Snd.roar(); Snd.setMode(2); shake = .3; break;
        case 'bossland': shake = .5; Snd.slam(); ringFx(0, -CFG.boss.z, 6, [1, 1, 1], .5); burst(0, .3, -CFG.boss.z, 18, [1, 1, 1], 8, .4); break;
        case 'act': Snd.warn(); break;
        case 'gapwarn': p({ x: e.g, y: .08, z: -8, s: 3.4, s1: 3.4, life: 1, u: A.chev, mode: 1, r: .4, gr: 1, b: .5 }); break;
        case 'strike': { const q = e.z; Snd.slam(); shake = Math.max(shake, .32); burst(q.x, .2, -1, 12, [1, .95, .85], 8, .3); ringFx(q.x, -1, q.w * 1.5, [1, .7, .5]); if (!e.hit && S.state !== 'dead') pop('DODGED!', S.x, 2.8, .2, .6, BLUE, { life: .6 }); break; }
        case 'bossdie': { Snd.bossDie(); Snd.setMode(S.mode === 'endless' ? 1 : 0); setSlow(.22, 1.1); shake = .8; bossFx = { kind: e.kind, x: e.x, z, t: 0 }; for (let k = 0; k < 3; k++) burst(e.x + rnd(-1.5, 1.5), 2, z, 22, [BOSS_INFO[e.kind].col, GOLD, [1, 1, 1]][k], 13, .5); p({ x: e.x, y: 2, z, s: 4, s1: 20, life: .5, u: A.glow, add: 1 }); ringFx(e.x, z, 12, [1, 1, 1], .7); for (let i = 0; i < 22; i++) p({ x: e.x, y: 2, z, vx: rnd(-8, 8), vy: rnd(7, 15), vz: rnd(-1, 9), g: -15, life: rnd(1.1, 1.7), s: .8, s1: .7, u: i % 3 ? A.ifish : A.icoin, home: 1 }); break; }
        case 'win': cheer = .001; Snd.win(); for (let i = 0; i < 70; i++) p({ x: rnd(-5, 5), y: rnd(6, 12), z: rnd(-12, 2), vx: rnd(-1, 1), vy: rnd(-3, 0), g: -2.5, life: rnd(1.6, 2.6), s: .28, vr: rnd(-8, 8), u: A.white, r: rnd(.4, 1), gr: rnd(.4, 1), b: rnd(.3, 1) }); break;
        case 'dead': deadT = .001; setSlow(.35, .7); Snd.lose(); Snd.setMode(0); break;
      }
      if (onEv) onEv(e);
    }
    S.ev.length = 0;
  }
  function removeNear(x, v) { for (let k = 0; k < v && cn > 0; k++) { let b = 0, bd = 1e9; for (let i = 0; i < cn; i += (cn > 60 ? 3 : 1)) { const d = Math.abs(cx[i] - x) + Math.random() * .8; if (d < bd) { bd = d; b = i; } } cn--; cx[b] = cx[cn]; cz[b] = cz[cn]; cs[b] = cs[cn]; } }

  function crowd(dt, rx) {
    const n = Math.min(S.n, 240), r = crewRadius(Math.max(1, n)), W = CFG.road - .2; while (cn < n) { cx[cn] = rx + rnd(-r, r) * .6; cz[cn] = rnd(0, 1); cs[cn] = 0; cn++; } if (cn > n) cn = n;
    const base = lerp(1.08, .78, Math.min(1, n / 120)), sp = .37 * base, R = Math.max(.01, sp * Math.sqrt(n)), rz = n < 12 ? R : Math.max(R, R * R / Math.max(r, .01) * .92), zc = Math.max(0, rz - 1.1);
    recoil *= Math.exp(-dt * 16); crowdPop *= Math.exp(-dt * 5); const lean = clamp(-(S.vx || 0) * .018, -.3, .3), run = S.state === 'win' ? 0 : 1, jump = cheer > 0;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, q = Math.sqrt((i + (n < 2 ? 0 : .3)) / n); const tx = clamp(rx + Math.cos(a) * q * r * .93, -W, W), tz = Math.sin(a) * q * rz + zc * (n > 3 ? 1 : 0);
      const k = 1 - Math.exp(-dt * (13 + (i % 7) * 1.6)); cx[i] += (tx - cx[i]) * k; cz[i] += (tz - cz[i]) * k; cs[i] += (1 - cs[i]) * (1 - Math.exp(-dt * 10));
      const ph = time * 13 + i * 1.7, s = base * (cs[i] < .98 ? cs[i] * (1 + (1 - cs[i]) * .8) : 1) * (1 + crowdPop * .12), y = jump ? Math.abs(Math.sin(time * 7 + i)) * .7 : Math.abs(Math.sin(ph * .5)) * .07;
      const kick = recoil * Math.max(0, Math.sin(time * 34 + i * 2.4)) * .13;
      const sh = S.shield > 0 ? (Math.sin(time * 24) > 0 ? .7 : 0) : hurtFx * .25;
      G.add(otter, cx[i], y, cz[i] + kick, jump ? Math.sin(i) * .4 + 3.14 * Math.min(1, cheer * 2) : lean, s, s * (1 - kick * .4), s, lean * .8 + Math.sin(ph * .5) * .05 * run, 1, 1, 1, sh, ph, run * .14, 0);
      G.sprite(A.shadow, cx[i], .03, cz[i] + .06, .82 * s, .72 * s, .05, .05, .2, .3, 1);
    }
    return n;
  }
  const lab = (e, t, x, y, z, s, col) => G.text(t, x, y, z, s, col[0], col[1], col[2], 1, 0, .03);
  function drawEnt(e, z, dt) {
    const gz = -z, f = e.hitT ? clamp(1 - (S.t - e.hitT) * 9, 0, 1) : 0, ph = time * 12 + e.id * 1.9;
    if (e.k === 'fish') { G.add(M3.fish, e.x, .62 + Math.sin(time * 5 + e.id) * .12, gz, time * 2.5 + e.id, 1.7, 1.7, 1.7, .3, 1, 1, 1, .1, 0, 0, 0); G.sprite(A.shadow, e.x, .03, gz, .9, .7, .05, .05, .2, .3, 1); return; }
    if (e.k === 'mob') {
      const t = e.t, sq = 1 - f * .12;
      if (t === 'urchin') { G.add(M3.urchin, e.x, .85, gz, 0, 1.2, 1.2, 1.2, 0, 1, 1, 1, f, 0, 0, time * 9); G.sprite(A.shadow, e.x, .03, gz, 2.1, 1.7, .05, .05, .2, .4, 1); if (z > 4) G.sprite(A.chev, e.x, .05, gz + 2.2 + (time * 4 % 1.4), 1.2, 1.2, 1, .25, .3, .7, 1, 0, 3.1416); return; }
      const s = t === 'brute' ? 1.45 : t === 'runner' ? 1.25 : 1.18; const yaw = clamp((S.x - e.x) * .12, -.5, .5) + Math.sin(ph * .4) * .1;
      G.add(M3[t], e.x, Math.abs(Math.sin(ph * .5)) * .1, gz, yaw, s * (1 + f * .14), s * sq, s, Math.sin(ph * .5) * .1, 1, 1, 1, f, ph, .16, 0); G.sprite(A.shadow, e.x, .03, gz, 1.25 * s, .95 * s, .05, .05, .2, .34, 1);
      if (t === 'brute') { bar(e.x, 2.7, gz, 1.9, e.hp / e.hp0, [1, .35, .4]); lab(e, fmt(e.hp), e.x, 3.2, gz, .62, [1, 1, 1]); }
    } else if (e.k === 'gate') {
      const v = Math.round(e.v), neg = e.g === 'add' && v < 0, c = neg ? [1, .27, .3] : e.g === 'rate' ? [1, .72, .1] : e.g === 'mul' ? [.72, .38, 1] : [.12, .62, 1], sc = 1 + f * .06, w = e.w * 2;
      for (const s of [-1, 1]) G.add(M3.cyl, e.x + s * e.w, 1.3, gz, 0, .13, 2.6, .13, 0, c[0], c[1], c[2], f * .5, 0, 0, 0);
      G.sprite(A.gate, e.x, 1.55, gz, w * sc, 2.35 * sc, c[0], c[1], c[2], .86 + f * .14, 2); G.sprite(A.panel, e.x, .04, gz + .7, w, 1.2, c[0], c[1], c[2], .5, 1);
      const tx = e.g === 'mul' ? '×' + e.v : (v >= 0 ? '+' : '-') + Math.abs(v) + (e.g === 'rate' ? '%' : ''); const ic = e.g === 'rate' ? A.irate : A.iotter;
      if (e.g === 'mul') { const wob = e.pingT ? Math.max(0, 1 - (S.t - e.pingT) * 5) * Math.sin(time * 55) * .07 : 0; G.sprite(ic, e.x - .62, 2.62, gz + .1, 1.1, 1.1, 1, 1, 1, 1, 2, 0, 0, .012); G.sprite(A.ilock, e.x + .62 + wob, 2.66, gz + .1, 1.35, 1.35, 1, 1, 1, 1, 2, 0, 0, .014); } else G.sprite(ic, e.x, 2.62, gz + .1, 1.2, 1.2, 1, 1, 1, 1, 2, 0, 0, .012); G.text(tx, e.x, 1.4, gz + .12, (tx.length > 4 ? 1.2 : 1.5) * (1 + f * .16), 1, 1, 1, 1, 2, .014);
    } else if (e.k === 'crate') {
      G.add(M3.crate, e.x, 0, gz, 0, 1.16 * (1 + f * .05), 1.05 * (1 - f * .05), 1, 0, 1, 1, 1, f * .7, 0, 0, 0); G.sprite(A.shadow, e.x, .03, gz + .2, 3.2, 2.2, .05, .05, .2, .35, 1);
      const ic = { crew: A.iotter, rate: A.irate, sauce: A.isauce, loot: A.ifish }[e.c]; const b = Math.sin(time * 3 + e.x) * .1; G.sprite(A.glow, e.x, 3.0 + b, gz, 2.8, 2.8, 1, .95, .6, .5, 0, 1); G.sprite(ic, e.x - .1, 3.1 + b, gz + .1, 1.6, 1.6, 1, 1, 1, 1, 0, 0, 0, .02); if (e.c !== 'sauce') G.text('+' + (e.c === 'crew' ? Math.round(e.v * S.recruit) : e.v) + (e.c === 'rate' ? '%' : ''), e.x + .35, 2.32 + b, gz + .2, .8, 1, 1, 1, 1, 0, .03);
      G.text(fmt(e.hp), e.x, 1.02, gz + .82, 1.12, 1, 1, 1, 1, 2, .012);
    } else if (e.k === 'cage') {
      G.add(M3.cage, e.x, 0, gz, 0, 1, 1 - f * .04, 1, 0, 1, 1, 1, f * .7, 0, 0, 0); for (let i = 0; i < 6; i++) G.add(otter, e.x - .85 + (i % 3) * .85, .16 + Math.abs(Math.sin(time * 6 + i * 1.3)) * .25, gz + .4 - (i > 2 ? .9 : 0), 3.14, .95, .95, .95, 0, 1, 1, 1, 0, 0, 0, 0);
      G.sprite(A.shadow, e.x, .03, gz + .2, 3.8, 3, .05, .05, .2, .35, 1); G.sprite(A.iotter, e.x - .75, 3.25, gz, 1.1, 1.1, 1, 1, 1, 1, 0, 0, 0, .02); G.text('+' + Math.round(e.v * S.recruit), e.x + .45, 3.2, gz, 1, .5, 1, .55, 1, 0, .03); G.text(fmt(e.hp), e.x, 1.2, gz + 1.25, 1.15, 1, 1, 1, 1, 2, .015);
    } else if (e.k === 'barrel') { G.add(M3.barrel, e.x, 0, gz, 0, 1.15, 1.15, 1.15, Math.sin(time * 20) * .03, 1, 1, 1, Math.max(f, Math.sin(time * 9) * .25), 0, 0, 0); G.sprite(A.iboom, e.x, 2.45, gz, 1.2, 1.2, 1, 1, 1, 1, 0, 0, 0, .02); G.sprite(A.shadow, e.x, .03, gz, 1.9, 1.6, .05, .05, .2, .35, 1); G.sprite(A.ring, e.x, .05, gz, e.blast * 2, e.blast * 2, 1, .6, .2, .35, 1); }
  }
  const bar = (x, y, z, w, f, c) => { G.sprite(A.white, x, y, z, w + .14, .34, .1, .14, .25, .9, 0, 0, 0, .02); G.sprite(A.white, x - w * (1 - f) / 2, y, z, w * Math.max(0, f), .2, c[0], c[1], c[2], 1, 0, 0, 0, .024); };
  function drawBoss(b, dt) {
    const f = b.hitT ? clamp(1 - (S.t - b.hitT) * 7, 0, .55) : 0, gz = -b.z, ap = b.act ? 1 - b.actT / b.actT0 : 0, hurtSh = f * .06; let y = b.on ? 0 : Math.max(0, (b.z - CFG.boss.z) * .5), x = b.x + Math.sin(time * 60) * hurtSh; const br = Math.sin(time * 3) * .04, k = 1 + f * .03;
    G.sprite(A.shadow, x, .04, gz, 7, 5, .05, .05, .2, .4, 1);
    if (b.kind === 'crab') {
      G.add(M3.bcrab, x, y, gz, 0, 5.4 * k, 5.2 * (1 + br), 5.4, Math.sin(time * 5) * .03, 1, 1, 1, f, time * 9, .05, 0);
      for (const s of [-1, 1]) { const z = S.zones.find(q => q.kind === 'crab' && Math.sign(q.x) === s && q.t > 0); let px = x + s * 3.2, py = 2 + Math.sin(time * 3 + s) * .25, pz = gz + 1.6, sc = 1.7, pit = -.3; if (z) { const u = clamp(z.t / z.warn, 0, 1), up = Math.min(1, u * 1.6), dn = u > .84 ? (u - .84) / .16 : 0; px = lerp(px, z.x, up); pz = lerp(pz, -2.2, up); py = lerp(lerp(py, 6.2, up), .8, dn * dn); sc = 2.4; pit = lerp(-.3, .35, up); } G.add(M3.claw, px, py + y, pz, s * -.15, sc, sc, sc, 0, 1, 1, 1, Math.max(f, z ? .15 : 0), 0, 0, pit); }
    } else if (b.kind === 'puffer') { let py = 2.5, sc = 2.1, pz = gz, px = x; const z = S.zones.find(q => q.kind === 'puffer'); if (b.act === 'puff') sc *= 1 + Math.sin(Math.min(1, ap * 2.2) * 3.14) * .28; if (z) { const u = clamp(z.t / z.warn, 0, 1); px = lerp(x, z.x, u); pz = lerp(gz, -2.5, u); py = 2.5 + Math.sin(u * 3.14) * 7; if (z.done) py = 2.2; } G.add(M3.bpuffer, px, py + y + Math.sin(time * 2.2) * .2, pz, Math.sin(time * 1.4) * .12, sc * k, sc * (1 + br), sc, Math.sin(time * 2) * .06, 1, 1, 1, f, 0, 0, z ? time * 7 : 0); }
    else if (b.kind === 'squid') { G.add(M3.bsquid, x, y + .2 + Math.sin(time * 2.4) * .15, gz, Math.sin(time * 1.3) * .1, 2.5 * k, 2.4 * (1 + br * 1.6), 2.5, Math.sin(time * 1.7) * .05, 1, 1, 1, f, time * 5, .08, 0); }
    else { const z = S.zones.find(q => q.kind === 'angler' && !q.beam); let pz = gz; if (z) { const u = clamp((z.t / z.warn - .7) / .3, 0, 1); pz = lerp(gz, -7, u * u); } G.add(M3.bangler, x, 2.5 + y + Math.sin(time * 2) * .2, pz, Math.sin(time * 1.2) * .1, 2.35 * k, 2.35 * (1 + br), 2.35, 0, 1, 1, 1, f, 0, 0, z ? .15 : 0); G.sprite(A.glow, x, 5.3 + y, pz + 3.6, 4 + Math.sin(time * 8) * .6, 4, 1, .95, .4, .7, 0, 1); }
  }
  // Long ground markings are cut into short pieces so they follow the curve of the world.
  function strip(u, x, y, zc, w, len, r, g, b, a, add = 0) { const n = Math.max(1, Math.ceil(len / 2.6)), h = len / n; for (let i = 0; i < n; i++) G.sprite(u, x, y, zc - len / 2 + h * (i + .5), w, h, r, g, b, a, 1, add); }
  function drawZones() {
    for (const z of S.zones) {
      if (z.t < 0) continue; const u = clamp(z.t / z.warn, 0, 1), hot = z.done, bl = .35 + u * .4 + (Math.sin(time * (14 + u * 20)) > 0 ? .15 : 0), W = CFG.road, a = Math.max(-W, z.x - z.w), b = Math.min(W, z.x + z.w), x = (a + b) / 2, w = b - a, k = hot ? 1 - (z.t - z.warn) / .45 : 1;
      if (z.beam) { strip(A.white, x, .06, -6, w, 24, 1, .9, .2, bl * k * .7); if (hot) { strip(A.white, x, .1, -6, w, 24, 1, 1, .7, .8 * k, 1); for (let i = 0; i < 8; i++) G.sprite(A.glow, x, .8, 3 - i * 3, w * 2.4, w * 2.4, 1, 1, .5, k, 0, 1); } else strip(A.white, x, .07, -6, w * u, 24, 1, .75, .1, .45); continue; }
      strip(A.white, x, .06, -5, w, 21, 1, .16, .18, bl * k * .62); strip(A.white, x, .07, -5, w * u, 21, 1, .08, .1, .34 * k); for (const s of [a, b]) strip(A.white, s, .08, -5, .14, 21, 1, 1, 1, .8 * k); if (!hot) G.text('!', x, 1.4 + Math.sin(time * 12) * .15, -8.5, 2.4, 1, .95, .3, 1, 0, .05);
      if (z.kind === 'squid') { const up = Math.min(1, u * 1.5), dn = hot ? 1 : u > .86 ? (u - .86) / .14 : 0; G.add(M3.tent, z.x, -1.2 + up * 1.2 - (1 - k) * 4, -5.5, 0, 1.5, 1.5 * up + .01, 1.5, Math.sin(time * 6 + z.x) * .08 * (1 - dn), 1, 1, 1, 0, 0, 0, dn * dn * 1.45); }
    }
    const sh = S.shots.length ? S.shots.reduce((a, c) => c.z < a.z ? c : a) : null;
    if (sh) { const a = .3 + Math.sin(time * 14) * .08; strip(A.white, sh.gap, .06, -5, 3.3, 21, .25, 1, .45, a); for (let i = 0; i < 4; i++) G.sprite(A.chev, sh.gap, .09, 1 - i * 3.6 - (time * 5 % 3.6), 1.5, 1.5, .8, 1, .85, .9, 1); }
    for (const q of S.shots) if (q.z < CFG.boss.z - 1) { G.add(M3.ball, q.x, .7, -q.z, 0, .38, .38, .62, 0, 1, .42, .08, .25, 0, 0, 0); G.sprite(A.glow, q.x, .7, -q.z, 1.8, 1.8, 1, .4, .1, .6, 0, 1); G.sprite(A.shadow, q.x, .03, -q.z, .8, .8, .05, .05, .2, .35, 1); }
  }
  const FLAG = [[1, .32, .3], [1, .82, .2], [.2, .75, 1], [1, 1, 1]];
  function world(sc) {
    const e = Math.floor(sc); for (let i = -8; i < 66; i++) { const id = e + i, z = -(id - sc), h = ((id * 7919) % 13 + 13) % 13 / 13, c = deck[id & 1], l = .93 + h * .1; G.add(M3.box, (h - .5) * .12, -.13, z, 0, CFG.road * 2 + .5, .26, .93, 0, c[0] * l, c[1] * l, c[2] * l, 0, 0, 0, 0); }
    for (const s of [-1, 1]) { G.add(M3.box, s * (CFG.road + .38), -.02, -27, 0, .26, .3, 78, 0, deck[1][0] * .7, deck[1][1] * .66, deck[1][2] * .66, 0, 0, 0, 0); }
    const g = 5; for (let i = -1; i < 13; i++) { const id = Math.floor(sc / g) + i, z = -(id * g - sc); for (const s of [-1, 1]) { G.add(M3.cyl, s * (CFG.road + .4), .1, z, 0, .19, 1.7, .19, 0, .62, .42, .28, 0, 0, 0, 0); G.add(M3.ball, s * (CFG.road + .4), 1.0, z, 0, .25, .15, .25, 0, id % 2 ? 1 : .95, id % 2 ? .3 : .97, id % 2 ? .28 : 1, 0, 0, 0, 0); G.add(M3.box, s * (CFG.road + .4), .62, z - g / 2, 0, .07, .07, g, 0, .98, .93, .8, 0, 0, 0, 0); for (let f = 0; f < 4; f++) { const c = FLAG[(id * 4 + f + 400) % 4]; G.add(M3.box, s * (CFG.road + .4), .5, z - .7 - f * 1.2, 0, .04, .34, .34, 0, c[0], c[1], c[2], 0, 0, 0, .785 + Math.sin(time * 4 + f + id) * .12); } } }
    const gp = 11; for (let i = -1; i < 7; i++) { const id = Math.floor(sc / gp) + i, z = -(id * gp - sc), h = Math.abs(Math.sin(id * 12.9898) * 43758.5) % 1, s = id & 1 ? 1 : -1, bob = Math.sin(time * 1.4 + id) * .15, k = Math.floor(h * 10); const x = s * (8.2 + h * 3.5); const main = T.prop;
      if (k < 4) { const m = main === 'light' && k > 1 ? 'rock' : main; G.add(M3[m], x + s * (m === 'light' ? 3 : m === 'palm' ? .8 : 0), -1.5 + (m === 'boat' ? bob : 0), z, h * 6, 1.15, 1.15, 1.15, m === 'boat' ? bob * .3 : 0, 1, 1, 1, 0, 0, 0, 0); } else if (k < 7) G.add(M3.buoy, x - s * 1.3, -1.6 + bob, z, 0, 1, 1, 1, bob * .8, 1, 1, 1, 0, 0, 0, 0); else G.add(M3.rock, x, -1.7, z, h * 6, 1, .9 + h * .4, 1, 0, 1, 1, 1, 0, 0, 0, 0);
      if (h > .5) G.add(M3.boat, -s * (15 + h * 6), -1.5 + bob, z - 5, h * 3, 1.2, 1.2, 1.2, bob * .3, 1, 1, 1, 0, 0, 0, 0); }
  }
  function particles(dt) {
    for (const q of P) { if (!q.on) continue; q.t += dt; if (q.t >= q.life) { q.on = false; if (q.home) Snd.coin(); continue; } const u = q.t / q.life; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.vr * dt; if (q.y < .1 && q.g < -10 && !q.home && !q.mesh) { q.y = .1; q.vy *= -.35; q.vx *= .6; q.vz *= .6; }
      if (q.home && u > .45) { const k = (u - .45) / .55, c = G.camP; const hx = c[0] - 1.35, hy = c[1] - .2, hz = c[2] - 6.2; q.x = lerp(q.x, hx, k * k * .35); q.y = lerp(q.y, hy, k * k * .35); q.z = lerp(q.z, hz, k * k * .35); if (k < .1) q.vx = q.vz = 0; }
      if (q.txt) { const pp = u < .16 ? .5 + u / .16 * .75 : u < .3 ? 1.25 - (u - .16) / .14 * .25 : 1; G.text(q.txt, q.x, q.y, q.z, q.s * pp, q.r, q.gr, q.b, u > .7 ? (1 - u) / .3 : 1, 0, .06); continue; }
      if (q.mesh) { G.add(otter, q.x, q.y, q.z, q.rot, .9, .9, .9, q.rot, 1, 1, 1, .3, time * 30, .3, 0); continue; }
      const s = q.s1 ? lerp(q.s, q.s1, 1 - (1 - u) * (1 - u)) : q.s * (1 - u * .5); G.sprite(q.u, q.x, q.y, q.z, s, s, q.r, q.gr, q.b, q.a * (q.s1 && !q.home ? 1 - u : u > .7 && !q.home ? (1 - u) / .3 : 1), q.mode, q.add, q.rot, q.home ? .03 : 0); }
  }
  function camera(dt, rx) {
    camX += (rx * .32 - camX) * (1 - Math.exp(-dt * 7)); shake *= Math.exp(-dt * 7); const as = G.aspect, fov = .87, need = 11.1, dist = need / (2 * Math.tan(fov / 2) * Math.min(as, .72)), k = dist * (1 - zoom * .16), sh = shake * .5; fwd += (lerp(.9, 0, Math.min(1, S.n / 110)) - fwd) * (1 - Math.exp(-dt * 2)); const tgt = cheer > 0 || deadT > 0 ? 1 : 0; zoom += (tgt - zoom) * (1 - Math.exp(-dt * 3));
    const pit = lerp(.61, .7, zoom), back = .165, ang = .8; const px = camX + (Math.random() - .5) * sh, py = Math.sin(ang) * k + (Math.random() - .5) * sh, pz = Math.cos(ang) * k * .98 - fwd; G.camera(px, py, pz, camX * .9, py - Math.tan(pit) * 10, pz - 10, fov);
  }
  // returns the time scale the simulation should run at
  function frame(dt, acc) {
    if (!S) return 1; events(); let ts = 1; if (freeze > 0) { freeze -= dt; ts = 0; } else if (slowT > 0) { slowT -= dt; ts = slow; } const vd = dt * (ts || .05); time += vd; if (cheer > 0) cheer += dt; if (deadT > 0) deadT += dt; hurtFx *= Math.exp(-dt * 6); rateFx *= Math.exp(-dt * 3);
    const live = S.state === 'run' || S.state === 'boss', ex = live && ts ? acc : 0, rd = S.dist + ex * CFG.speed, rx = S.x + (S.vx || 0) * ex * (live ? 1 : 0);
    G.env.time = time; G.env.scroll = rd; G.begin(); camera(dt, rx); world(rd); if (live) drawZones(); const n = crowd(vd, rx); for (const e of S.ents) { const z = e.at - rd; if (z < CFG.spawnZ && z > -7) drawEnt(e, z, dt); } if (S.boss) drawBoss(S.boss, dt);
    const tier = Math.min(5, Math.floor((S.dmg - 1) / .4)), bc = S.frenzy > 0 ? [1, .28, .05] : [[1, .6, .05], [.05, .55, 1], [.55, .2, 1], [1, .12, .5], [.05, .7, .35], [.95, .1, .1]][tier], bs = 1.25 + tier * .1 + (S.frenzy > 0 ? .45 : 0); if (S.state !== 'win') for (const b of S.bullets) { const z = -(b.z + ex * CFG.gun.bulletSpeed); G.add(M3.bolt, b.x, .72, z, 0, bs, bs, bs * 1.15, 0, bc[0], bc[1], bc[2], 0, 0, 0, 0); G.sprite(A.streak, b.x, .6, z + .9, .6 * bs, 2.4, bc[0], bc[1], bc[2], .7, 1, .25); if (b.z < 1.9) G.sprite(A.glow, b.x, .75, -1, .62 * bs, .62 * bs, 1, .8, .35, .75, 0, 1); }
    if (bossFx) { bossFx.t += vd; const b = bossFx, u = b.t / .9; if (u < 1) { const m = { crab: 'bcrab', puffer: 'bpuffer', squid: 'bsquid', angler: 'bangler' }[b.kind], s = (b.kind === 'crab' ? 5.4 : 2.3) * (1 + u * .5) * (u > .6 ? (1 - u) / .4 : 1); G.add(M3[m], b.x + Math.sin(time * 70) * .15, 1.5 + u * 3, b.z, u * 9, s, s, s, u * 2, 1, 1, 1, .5 + Math.sin(time * 50) * .5, 0, 0, 0); if (Math.random() < .5) burst(b.x + rnd(-2, 2), rnd(1, 4), b.z, 4, GOLD, 8, .4); } else bossFx = null; }
    if (S.n > 0 && live) { const s = 1.12 + crowdPop * .5, y = 2.0; G.text(String(S.n), rx, y, -1.5, s, 1, 1, hurtFx > .3 ? .4 : 1, 1, 0, .05); }
    if (S.frenzy > 0) for (let i = 0; i < 2; i++) p({ x: rx + rnd(-1, 1) * crewRadius(n), y: .3, z: rnd(0, 2), vy: rnd(2, 5), s: .5, life: .4, u: A.glow, add: 1, r: 1, gr: rnd(.3, .7), b: .1 });
    particles(vd); G.draw(); return ts;
  }
  return { start, frame, power() { crowdPop = 1; ringFx(0, 0, 5, GOLD, .6); burst(0, .4, 0, 14, GOLD, 6, .26); Snd.power(); }, revive() { deadT = 0; zoom = 0; slowT = 0; crowdPop = 1; ringFx(0, 0, 8, GOOD, .6); Snd.power(); }, set onEvent(f) { onEv = f; }, get time() { return time; }, get deadT() { return deadT; }, get cheerT() { return cheer; }, THEMES, get theme() { return T; } };
})();
