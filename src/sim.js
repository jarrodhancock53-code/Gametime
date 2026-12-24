// Pure game rules. No drawing, no clock, no Math.random: same seed + same steering = same run.
function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const at = (arr, i) => arr[Math.min(i, arr.length - 1)];
const BOSSES = ['crab', 'puffer', 'squid', 'angler'];

const crewDps = (n, rate, dmg) => CFG.gun.base * Math.pow(Math.max(0, n), CFG.gun.crewPow) * rate * dmg;
const loadStats = l => ({ n: 1 + l.crew * CFG.up.crew.start, rate: 1 + l.rate * CFG.up.rate.per, dmg: 1 + l.dmg * CFG.up.dmg.per, recruit: 1 + l.crew * CFG.up.crew.recruit });
const parLoad = lv => { const k = (lv - 1) * CFG.parPerLevel; return { crew: k, dmg: k, rate: k }; };
const levelSeed = lv => (CFG.seeds && CFG.seeds[lv - 1]) || (Math.imul(lv, 0x9E3779B1) >>> 12) & 0xFFFFF;

// Builds the list of things that will come down the boardwalk.
function genStage(level, seed, par, startAt) {
  const R = rng(seed ^ Math.imul(level, 7919)), W = CFG.road;
  const li = level - 1, over = Math.max(0, level - CFG.diff.length);
  const d = at(CFG.diff, li) * (1 + over * 0.045), nb = at(CFG.beats, li);
  const loot = CFG.loot(level), out = [];
  let D = startAt, uid = 1;
  const easy = level === 1, pick = a => a[Math.floor(R() * a.length)], side = () => R() < 0.5 ? -1 : 1;
  const dps = () => crewDps(par.n, par.rate, par.dmg);
  const put = (at, o) => out.push(Object.assign({ id: uid++, at }, o));

  const gateVal = kind => {
    const n = par.n;
    if (kind === 'add') { const v = Math.max(2, Math.round(n * (CFG.gate.add[0] + R() * CFG.gate.add[1]))); return { g: 'add', v, max: Math.round(v * 2.1) + 1, per: dps() * 2.6 / (v * 1.1 + 1) }; }
    if (kind === 'small') { const v = Math.max(1, Math.round(n * CFG.gate.small)); return { g: 'add', v, max: Math.round(v * 1.8) + 1, per: dps() * 2.6 / (v + 1) }; }
    if (kind === 'neg') { const v = Math.max(3, Math.round(n * CFG.gate.neg)); const top = Math.max(5, Math.round(n * CFG.gate.negTop)); return { g: 'add', v: -v, max: top, per: dps() * CFG.gate.negTime / (v + top * 0.85) }; }
    if (kind === 'mul') return { g: 'mul', v: R() < 0.45 ? 2 : 1.5 };
    if (kind === 'rate') { const v = CFG.gate.rate[0] + Math.round(R() * CFG.gate.rate[1]); return { g: 'rate', v, max: v + 16, per: dps() * 2.8 / 14 }; }
  };
  const gates = (z, a, b) => {
    const s = side();
    [[a, -s], [b, s]].forEach(([k, q]) => k && put(z, Object.assign({ k: 'gate', x: q * W / 2, w: W / 2 - 0.12, pair: z }, gateVal(k))));
  };
  const horde = (z, share, shape, x0 = 0, spread = W - 0.7, count) => {
    const c = count || Math.round(clamp(CFG.horde.base + par.n * CFG.horde.perOtter, 8, CFG.horde.max) * (0.85 + R() * 0.3));
    const hp = Math.max(1, dps() * 4.6 * d * share / c);
    const cols = Math.max(2, Math.min(c, Math.round(spread * 1.45)));
    for (let i = 0; i < c; i++) {
      const row = Math.floor(i / cols), col = i % cols;
      let x = x0 + (col / (cols - 1) - 0.5) * 2 * spread, zz = z + row * 1.05;
      if (shape === 'v') zz += Math.abs(x - x0) * 0.9;
      if (shape === 'snake') { x = x0 + Math.sin(i * 0.42) * spread; zz = z + i * 0.42; }
      x += (R() - 0.5) * 0.35; zz += (R() - 0.5) * 0.4;
      const run = level > 1 && R() < 0.16;
      put(zz, { k: 'mob', t: run ? 'runner' : 'grunt', x: clamp(x, -W + 0.4, W - 0.4), hp: run ? hp * 0.7 : hp, r: 0.42, vz: run ? 2.6 : 0.5 + R() * 0.6, hx: run ? 1.9 : 1.1, bite: easy ? 0.12 : Math.max(0.25, par.n * CFG.horde.bite / c) });
    }
  };
  const brute = (z, x) => put(z, { k: 'mob', t: 'brute', x, hp: dps() * 3.1 * d, r: 1.15, vz: 0.4, hx: 1.0, bite: Math.max(2, Math.round(par.n * 0.42)) });
  const crates = (z, kinds) => kinds.forEach((c, i) => put(z, {
    k: 'crate', c, x: (i - 1) * 3, w: 1.32, hp: dps() * (c === 'crew' ? 2.5 : c === 'rate' ? 2.5 : c === 'sauce' ? 1.7 : 1.9) * Math.min(1, 0.55 + d * 0.5), r: 1.3,
    v: c === 'crew' ? Math.max(2, Math.round(par.n * 0.34)) : c === 'rate' ? 30 : c === 'loot' ? Math.round(loot * 0.16) + 2 : 0, bite: easy ? 1 : Math.max(1, Math.round(par.n * 0.24)) }));
  const cage = z => put(z, { k: 'cage', x: pick([-1.6, 0, 1.6]), w: 1.5, r: 1.45, hp: dps() * 3.0 * Math.min(1, 0.5 + d * 0.5), v: Math.max(3, Math.round(par.n * 0.55)), bite: Math.max(1, Math.round(par.n * 0.2)) });
  const urchins = z => { const c = 3 + Math.min(4, Math.floor(level / 2)); let x = side() * 2.4; for (let i = 0; i < c; i++) { put(z + i * 6.5, { k: 'mob', t: 'urchin', x, hp: dps() * 2.3, r: 0.95, vz: 5, hx: 0, bite: Math.max(1, Math.round(par.n * 0.2)) }); x = clamp(-x * (0.5 + R() * 0.6) + (R() - 0.5) * 1.6, -3.4, 3.4); } };
  const barrel = (z, x) => put(z, { k: 'barrel', x, hp: dps() * 0.75, r: 0.75, blast: 4.2, bdmg: dps() * 3, bite: Math.max(1, Math.round(par.n * 0.15)) });
  const grow = (dn, dr = 0) => { par.n = Math.min(CFG.maxCrew * 0.7, par.n + dn * par.recruit); par.rate += dr; };

  // Beat plan. First two beats teach the game; the rest is drawn from a deck so runs differ but stay fair.
  const plan = easy ? ['g0', 'h', 'c0', 'g1', 'h', 'gh', 'c', 'h2'] : ['g', 'h'];
  if (!easy) {
    const deckG = ['gn', 'gr', 'gx', 'gn', 'gr'], deckF = ['h', 'gh', 'cg', 'h2'].concat(level > 2 ? ['b', 'u'] : ['h'], level > 3 ? ['e'] : []);
    let lastF = '', lastG = '';
    while (plan.length < nb) {
      const i = plan.length;
      let p;
      if (i % 3 === 2) p = 'c';
      else if (i % 3 === 0) { do p = pick(deckG); while (p === lastG); lastG = p; }
      else { do p = pick(deckF); while (p === lastF); lastF = p; }
      if (i === nb - 1) p = 'gn';
      plan.push(p);
    }
  }
  for (const p of plan) {
    const z = D, n = par.n;
    if (p === 'g0') { put(z, { k: 'gate', x: -W / 2, w: W / 2 - 0.12, pair: z, g: 'add', v: 2, max: 5, per: 6 }); put(z, { k: 'gate', x: W / 2, w: W / 2 - 0.12, pair: z, g: 'add', v: 4, max: 9, per: 4 }); grow(6); }
    else if (p === 'g' || p === 'gr') { gates(z, 'rate', 'add'); grow(n * 0.3, 0.17); }
    else if (p === 'g1' || p === 'gn') {
      gates(z, 'neg', 'small'); grow(n * 0.44);
      // half the time the red gate has guards: spend shots on them or on the gate, not both
      if (!easy && R() < 0.5) { const q = out.find(o => o.pair === z && o.v < 0), c = Math.round(clamp(3 + n * 0.12, 4, 12)); for (let i = 0; i < c; i++) put(z - 7 - (i >> 2) * 1.1, { k: 'mob', t: 'grunt', x: q.x + ((i % 4) - 1.5) * 1.0, hp: dps() * 1.1 * d / c, r: 0.42, vz: 0.4, hx: 0.9, bite: Math.max(0.25, n * 0.22 / c) }); }
    }
    else if (p === 'gx') { gates(z, 'mul', 'add'); grow(n * 0.52); }
    else if (p === 'h') horde(z, 1, pick(['wall', 'v', 'snake']));
    else if (p === 'h2') { horde(z, 0.62, 'wall', -2.4, 1.7); horde(z + 9, 0.62, 'wall', 2.4, 1.7); }
    else if (p === 'gh') { const s = side(); horde(z - 4, 0.8, 'wall', s * 2.2, 1.9); const q = gateVal(level > 1 ? 'neg' : 'add'); put(z + 6, Object.assign({ k: 'gate', x: -s * W / 2, w: W / 2 - 0.12, pair: z }, q)); grow(n * 0.38); }
    else if (p === 'c0') { crates(z, ['crew', 'loot', 'rate']); grow(n * 0.17, 0.13); }
    else if (p === 'c') { const a = pick([['crew', 'sauce', 'rate'], ['rate', 'loot', 'crew'], ['sauce', 'crew', 'loot'], ['rate', 'crew', 'sauce']]); crates(z, a); grow(n * 0.18, 0.13); }
    else if (p === 'cg') { cage(z + 3); horde(z - 5, 0.42, 'wall'); grow(n * 0.38); }
    else if (p === 'b') { const s = side() * 1.6; horde(z, 1.55, 'wall'); barrel(z - 0.8, s); barrel(z + 1.5, -s * 1.4); }
    else if (p === 'u') urchins(z);
    else if (p === 'e') { brute(z, side() * 2); horde(z + 5, 0.45, 'v'); }
    // a trail of loose fish between choices: something to steer for, sometimes away from the better lane
    const fz = z + (p === 'u' ? 34 : p === 'h2' || p === 'gh' ? 24 : 15), fx = (R() - 0.5) * 6, fb = (R() - 0.5) * 3.4;
    for (let i = 0; i < 6; i++) put(fz + i * 1.5, { k: 'fish', x: clamp(fx + Math.sin(i * 0.6) * fb, -3.9, 3.9) });
    D += p === 'u' ? CFG.beatGap + 6 : p === 'h2' || p === 'gh' ? CFG.beatGap + 5 : easy ? CFG.beatGap - 5 : CFG.beatGap;
  }
  // Spread the level's catch over everything killable; the boss carries a third.
  const wt = o => o.k === 'fish' ? 0.8 : o.k === 'mob' ? (o.t === 'brute' ? 9 : o.t === 'urchin' ? 4 : 1) : 0;
  const tot = out.reduce((s, o) => s + wt(o), 0) || 1;
  let acc = 0;
  out.sort((a, b) => a.at - b.at);
  for (const o of out) { acc += wt(o) / tot * loot * 0.66; o.loot = Math.floor(acc); acc -= o.loot; if (o.hp) o.hp = Math.max(1, o.hp); o.hp0 = o.hp; }
  const kind = BOSSES[level === 1 ? 0 : (li + (level > 4 ? Math.floor(li / 4) : 0)) % 4];
  const boss = { kind, at: D + 12, hp: dps() * at(CFG.bossSecs, li) * (1 + over * 0.05), hurt: Math.min(0.62, at(CFG.bossHurt, li) + over * 0.01), loot: Math.round(loot * 0.34), level };
  return { list: out, boss, end: D };
}

function createRun(opt) {
  const load = opt.load, st = loadStats(load), level = opt.level;
  const S = {
    mode: opt.mode, level, seed: opt.seed, load, stage: 0, t: 0, dist: 0, x: 0, tx: 0, n: st.n, peak: st.n, rate: st.rate, dmg: st.dmg, recruit: st.recruit,
    frenzy: 0, shield: 0, score: 0, catch: 0, kills: 0, state: 'run', ents: [], bullets: [], pool: [], act: [], zones: [], shots: [], boss: null, ev: [], fire: 0, vol: 0, bite: 0, qi: 0,
    bossKills: 0, revived: false, lockScore: null, BR: rng(opt.seed ^ 0xB055),
  };
  const pl = opt.mode === 'level' && !opt.fixedPar ? parLoad(level) : (opt.par || load), ps = loadStats(pl);
  S.par = { n: ps.n, rate: ps.rate, dmg: ps.dmg, recruit: ps.recruit };
  S.stageData = genStage(level, opt.seed, S.par, CFG.firstBeat);
  S.q = S.stageData.list; S.endDist = S.stageData.boss.at;
  return S;
}
const crewRadius = n => Math.min(CFG.squad.maxRadius, 0.12 + CFG.squad.radius * Math.sqrt(n));

function simStep(S) {
  if (S.state !== 'run' && S.state !== 'boss') return;
  const dt = CFG.step, W = CFG.road, ev = S.ev;
  S.t += dt; S.dist += CFG.speed * dt;
  // steering
  const lim = W - 0.45; S.tx = clamp(S.tx, -lim, lim);
  const mv = clamp((S.tx - S.x) * CFG.squad.ease, -CFG.squad.moveSpeed * dt, CFG.squad.moveSpeed * dt);
  S.x += mv; S.vx = mv / dt;
  if (S.frenzy > 0) S.frenzy -= dt;
  if (S.shield > 0) S.shield -= dt;
  const r = crewRadius(S.n), L = Math.max(-W, S.x - r), Rr = Math.min(W, S.x + r);

  const lose = (k, x, why) => {
    if (S.shield > 0 || k <= 0) return;
    S.bite += k; k = Math.min(S.n, Math.floor(S.bite + 1e-6)); if (k < 1) return; S.bite = 0; S.n -= k; ev.push({ k: 'lose', v: k, x, why });
    if (S.n <= 0) { S.n = 0; S.state = 'dead'; S.deathBy = why; ev.push({ k: 'dead' }); }
  };
  const gain = (k, x, z) => { k = Math.round(k); S.n = Math.min(CFG.maxCrew, S.n + k); S.peak = Math.max(S.peak, S.n); ev.push({ k: 'gain', v: k, x, z: z || 0 }); };
  const pts = v => { S.score += Math.round(v); };
  const kill = (e, z) => {
    e.dead = true;
    if (e.loot) { S.catch += e.loot; }
    const sc = CFG.score;
    if (e.k === 'mob') { S.kills++; pts(sc[e.t]); }
    else if (e.k === 'crate') { pts(sc.crate); if (e.c === 'crew') gain(e.v * S.recruit, e.x, z); else if (e.c === 'rate') { S.rate += e.v / 100; ev.push({ k: 'rate', v: e.v, x: e.x, z }); } else if (e.c === 'sauce') { S.frenzy = CFG.gun.frenzyTime; ev.push({ k: 'frenzy', x: e.x, z }); } else S.catch += e.v; }
    else if (e.k === 'cage') { pts(sc.cage); gain(e.v * S.recruit, e.x, z); }
    else if (e.k === 'barrel') {
      pts(sc.barrel); ev.push({ k: 'boom', x: e.x, z, r: e.blast });
      for (const o of S.ents) if (!o.dead && o !== e && o.hp) { const dz = o.at - e.at, dx = o.x - e.x; if (dx * dx + dz * dz < e.blast * e.blast) hurt(o, e.bdmg, o.at - S.dist); }
    }
    ev.push({ k: 'kill', e, x: e.x, z });
  };
  const hurt = (e, dm, z) => { e.hp -= dm; e.hitT = S.t; if (e.hp <= 0) kill(e, z); };

  // spawn
  while (S.qi < S.q.length && S.q[S.qi].at - S.dist < CFG.spawnZ) { const o = S.q[S.qi++]; S.ents.push(o); }

  // guns
  const fr = S.frenzy > 0, G = CFG.gun;
  const vr = Math.min(G.maxVolleys, G.volleys * S.rate * (fr ? G.frenzyRate : 1));
  // Bullets leave one at a time across the whole crowd, so fire is a steady stream, not a pulse.
  const k = Math.min(S.n, 5 + Math.floor(Math.sqrt(S.n) * 1.1)), each = crewDps(S.n, S.rate * (fr ? G.frenzyRate : 1), S.dmg * (fr ? G.frenzyDmg : 1)) / (vr * k);
  S.fire = Math.min(S.fire + dt * vr * k, 8);
  if (S.fire >= 1) ev.push({ k: 'shoot', v: k });
  while (S.fire >= 1) {
    S.fire -= 1; S.vol++;
    const u = S.n === 1 ? 0 : ((S.vol * 0.6180339) % 1) * 2 - 1, b = S.pool.pop() || {};
    b.x = clamp(S.x + u * r * 0.96, -W, W); b.z = 0.6 + (1 - u * u) * 0.5; b.d = each; b.f = fr; b.dead = false; S.bullets.push(b);
  }

  // enemies and objects
  for (const e of S.ents) {
    if (e.dead) continue;
    let z = e.at - S.dist;
    if (e.k === 'mob') {
      e.at -= e.vz * dt; z = e.at - S.dist;
      if (e.hx && z < 30) { const dx = S.x - e.x; const want = Math.sign(dx) * Math.min(Math.abs(dx), 1) * e.hx * (z < 9 ? 1.7 : 1); e.x = clamp(e.x + want * dt, -W + 0.3, W - 0.3); }
    }
    if (e.k === 'fish') { if (z < 0.7) { e.dead = true; if (e.x > L - 0.45 && e.x < Rr + 0.45) { S.catch += e.loot || 0; pts(CFG.score.fish); ev.push({ k: 'fish', x: e.x }); } } continue; }
    if (e.k === 'gate') {
      if (z <= 0) { e.dead = true; const inn = Math.abs(S.x - e.x) <= e.w + 0.12 && !(S.lastPair === e.pair);
        if (inn) { S.lastPair = e.pair;
          if (e.g === 'add') { const v = Math.round(e.v); if (v >= 0) gain(v * S.recruit, e.x); else lose(Math.min(-v, Math.max(0, S.n - 1)), e.x, 'gate'); }
          else if (e.g === 'mul') gain(S.n * (e.v - 1), e.x);
          else { S.rate += Math.round(e.v) / 100; ev.push({ k: 'rate', v: Math.round(e.v), x: e.x, z: 0 }); }
          ev.push({ k: 'gate', e, x: e.x }); } }
      continue;
    }
    if (z < 0.9 && z > -1.6) {
      const hit = e.k === 'mob' ? (e.x > L - e.r * 0.7 && e.x < Rr + e.r * 0.7) : Math.abs(e.x - S.x) < e.w * 0.75 + Math.min(r, 0.9) * 0.5 || (e.k === 'barrel' && Math.abs(e.x - S.x) < r);
      if (hit && S.shield <= 0) {
        e.dead = true; ev.push({ k: 'bump', e, x: e.x }); lose(e.bite, e.x, e.k === 'mob' ? e.t : e.k);
        if (S.state === 'dead') return;
      }
    }
    if (z < -7) e.dead = true;
  }

  // bullets
  const B = S.bullets, sp = G.bulletSpeed * dt, bo = S.boss;
  const act = S.act; act.length = 0;
  for (const e of S.ents) if (!e.dead && e.k !== 'fish' && e.at - S.dist < G.range + 2) act.push(e);
  for (let i = 0; i < B.length; i++) {
    const b = B[i], z0 = b.z; b.z += sp;
    let best = null, bz = 1e9;
    for (let q = 0; q < act.length; q++) {
      const e = act[q], z = e.at - S.dist;
      if (z > b.z + 0.35 || e.dead) continue;
      const hw = e.k === 'mob' || e.k === 'barrel' ? e.r + 0.12 : e.w;
      if (z + 0.4 >= z0 - 0.35 && z - 0.35 <= b.z && z < bz && z > 0.2 && Math.abs(b.x - e.x) < hw) {  best = e; bz = z; }
    }
    if (best) {
      // x gates are locked: shots bounce off and the number never moves
      if (best.g === 'mul') { best.pingT = S.t; ev.push({ k: 'ping', x: b.x, z: bz, e: best }); }
      else if (best.k === 'gate') { if (best.v < best.max) { best.v = Math.min(best.max, best.v + b.d / best.per); } best.hitT = S.t; ev.push({ k: 'ghit', x: b.x, z: bz, e: best }); }
      else { hurt(best, b.d, bz); ev.push({ k: 'hit', x: b.x, z: bz, d: b.d, e: best }); }
      b.dead = true;
    } else if (bo && bo.on && b.z > bo.z - bo.r * 0.6 && z0 < bo.z + 1 && Math.abs(b.x - bo.x) < bo.r) {
      bo.hp -= b.d; bo.hitT = S.t; b.dead = true; ev.push({ k: 'bhit', x: b.x, z: bo.z - bo.r * 0.7, d: b.d });
    } else if (b.z > G.range) b.dead = true;
  }
  let w = 0; for (const b of B) if (!b.dead) B[w++] = b; else S.pool.push(b); B.length = w;
  w = 0; for (const e of S.ents) if (!e.dead) S.ents[w++] = e; S.ents.length = w;

  // boss
  if (!bo && S.dist + CFG.boss.z + 14 >= S.stageData.boss.at && S.qi >= S.q.length) {
    const b = S.stageData.boss;
    S.boss = { kind: b.kind, hp: b.hp, hp0: b.hp, hurt: b.hurt, loot: b.loot, level: b.level, x: 0, z: 46, r: 2.5, on: false, t: 0, cd: 0.9, n: 0, act: null, actT: 0 };
    S.state = 'boss'; ev.push({ k: 'boss', kind: b.kind });
  }
  if (S.boss) stepBoss(S, dt, L, Rr, lose);
  // zones: warn, then strike once
  for (const z of S.zones) {
    z.t += dt;
    if (z.track && z.t < z.track) z.x = clamp(z.x + clamp(S.x - z.x, -7 * dt, 7 * dt), -W + z.w * 0.6, W - z.w * 0.6);
    if (!z.done && z.t >= z.warn) {
      z.done = true;
      const a = Math.max(L, z.x - z.w), b = Math.min(Rr, z.x + z.w), ov = Math.max(0, b - a) / Math.max(0.3, Rr - L);
      ev.push({ k: 'strike', z, hit: ov > 0.08 });
      if (ov > 0.08) lose(Math.ceil(S.n * z.hurt * Math.min(1, ov * 1.25)), (a + b) / 2, 'boss');
      if (S.state === 'dead') return;
    }
  }
  w = 0; for (const z of S.zones) if (z.t < z.warn + 0.45) S.zones[w++] = z; S.zones.length = w;
  for (const q of S.shots) {
    q.z -= q.v * dt;
    if (!q.dead && q.z < 0.6) { q.dead = true; if (q.x > L && q.x < Rr) { lose(Math.ceil(S.n * q.hurt), q.x, 'boss'); if (S.state === 'dead') return; } }
  }
  w = 0; for (const q of S.shots) if (!q.dead) S.shots[w++] = q; S.shots.length = w;

  if (S.boss && S.boss.hp <= 0) {
    const b = S.boss; S.catch += b.loot; S.bossKills++; S.kills++;
    S.score += CFG.score.boss + Math.round(Math.max(0, 40 - b.t) * CFG.score.bossTime);
    S.zones.length = 0; S.shots.length = 0; for (const e of S.ents) if (e.k === 'mob') { e.dead = true; ev.push({ k: 'kill', e, x: e.x, z: e.at - S.dist }); } S.ents.length = 0;
    ev.push({ k: 'bossdie', x: b.x, z: b.z, kind: b.kind });
    S.boss = null;
    if (S.mode === 'endless') {
      S.stage++; S.state = 'run'; S.score += S.n * CFG.score.crew;
      // difficulty follows a fixed curve, not the player, so it always wins in the end
      S.par.n = Math.max(12, S.par.n * 0.8); S.par.dmg *= 1.1;
      S.stageData = genStage(S.level + S.stage, S.seed + S.stage * 977, S.par, S.dist + 52);
      S.q = S.stageData.list; S.qi = 0;
    } else { S.state = 'win'; S.score += S.n * CFG.score.crew; ev.push({ k: 'win' }); }
  }
}

function stepBoss(S, dt, L, Rr, lose) {
  const b = S.boss, B = CFG.boss, W = CFG.road, R = S.BR; b.t += dt;
  if (b.z > B.z) { b.z -= 13 * dt; if (b.z <= B.z) { b.z = B.z; b.on = true; S.ev.push({ k: 'bossland' }); } else return; }
  const rage = b.t > B.enrage ? 1 + (b.t - B.enrage) * 0.08 : 1, hard = b.level;
  const sway = b.kind === 'angler' ? 2.2 : 1.5;
  if (!b.act) b.x += (Math.sin(b.t * 0.8) * sway - b.x) * dt * 1.6;
  if (b.act) { b.actT -= dt; if (b.actT <= 0) b.act = null; return; }
  b.cd -= dt * rage; if (b.cd > 0) return;
  b.cd = B.cd * (hard < 3 ? 1.25 : 1); b.n++;
  const warn = B.warn * (hard === 1 ? 1.35 : hard === 2 ? 1.15 : 1) / Math.min(1.5, rage), H = b.hurt * Math.min(1.8, rage);
  const zone = (x, w, delay = 0, o = {}) => S.zones.push(Object.assign({ x, w, t: -delay, warn, hurt: H, kind: b.kind }, o));
  const act = (name, t) => { b.act = name; b.actT = t; b.actT0 = t; S.ev.push({ k: 'act', name, kind: b.kind }); };
  const mobs = c => { for (let i = 0; i < c; i++) { const hp = b.hp0 / 90; S.ents.push({ id: 90000 + b.n * 100 + i, k: 'mob', t: 'grunt', x: b.x + (i / Math.max(1, c - 1) - 0.5) * 6, at: S.dist + b.z - 2 + R(), hp, hp0: hp, r: 0.42, vz: 0, hx: 1.6, bite: Math.max(1, Math.round(S.n * 0.05)), loot: 0 }); } };
  if (b.kind === 'crab') {
    // Claw slams: a whole side at a time. Stand on the other one.
    const m = hard > 2 && b.n % 3 === 0 ? 'both' : 'one', s = S.x > 0.2 ? 1 : S.x < -0.2 ? -1 : (R() < 0.5 ? -1 : 1);
    if (m === 'one') { b.side = s; zone(s * W / 2, W / 2); act('slam', warn + 0.25); if (hard > 1 && b.n % 2 === 0) { zone(-s * W / 2, W / 2, 1.0); b.actT += 1; } }
    else { b.side = 0; zone(-3.3, 1.2); zone(3.3, 1.2); act('both', warn + 0.25); }
  } else if (b.kind === 'puffer') {
    // Spike volleys with one gap. Slide into the gap.
    if (b.n % 3 !== 0) {
      const rows = hard > 5 ? 3 : 2; let g = clamp((R() - 0.5) * 6.4, -2.9, 2.9); act('puff', warn * 0.7 + rows * 0.75);
      b.rows = []; for (let i = 0; i < rows; i++) { b.rows.push({ g, at: warn * 0.7 + i * 0.75 }); g = clamp(g + (R() < 0.5 ? -1 : 1) * (1.6 + R() * 1.4), -2.9, 2.9); }
      for (const q of b.rows) for (let x = -W + 0.4; x < W; x += 0.92) if (Math.abs(x - q.g) > 1.75) S.shots.push({ x, z: b.z - 1 + q.at * 13, v: 13, hurt: H * 0.24, kind: 'spike', gap: q.g });
      S.ev.push({ k: 'gapwarn', g: b.rows[0].g });
    } else { zone(S.x, 2.1, 0, { round: true, track: warn * 0.5 }); act('bounce', warn + 0.35); }
  } else if (b.kind === 'squid') {
    // Tentacle wave rolls across the deck; cross over once the first ones have landed.
    if (b.n % 2) { const s = S.x >= 0 ? 1 : -1; b.side = s; for (let i = 0; i < 5; i++) zone(s * (3.6 - i * 1.8), 0.9, i * 0.3); act('wave', warn + 1.5); }
    else { for (let i = 0; i < 3; i++) zone(S.x, 1.35, i * 0.55, { round: true, track: 0.45 }); act('ink', warn + 1.3); if (hard > 2) mobs(3 + Math.min(4, hard >> 1)); }
  } else {
    // Lure beam follows you, locks, fires.
    if (b.n % 3 === 0) { b.side = 0; zone(0, 2.0, 0); act('lunge', warn + 0.4); mobs(4); }
    else { zone(S.x, 1.25, 0, { track: warn * 0.62, beam: true }); if (hard > 4) zone(-S.x, 1.0, 0.7, { beam: true }); act('beam', warn + (hard > 4 ? 0.95 : 0.3)); }
  }
}

function reviveRun(S) {
  S.revived = true; if (S.lockScore === null) S.lockScore = S.score;
  S.n = Math.max(CFG.revive.min, Math.ceil(S.peak * CFG.revive.frac)); S.shield = CFG.revive.shield; S.zones.length = 0; S.shots.length = 0;
  S.ents = S.ents.filter(e => e.k === 'gate' || e.k === 'fish' || e.at - S.dist > 14); S.state = S.boss ? 'boss' : 'run';
}
const runProgress = S => clamp(S.dist / (S.stageData.boss.at - CFG.boss.z - 14), 0, 1);
const shareScore = S => S.lockScore === null ? S.score : S.lockScore;
