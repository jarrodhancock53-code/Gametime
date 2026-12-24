// node tools/bots.mjs [runs]  - win rates by level and skill, with upgrades earned the way a player earns them
import { loadSim, playRun, SKILL } from './lib.mjs';
const M = loadSim(), N = +process.argv[2] || 60, C = M.CFG;
export function campaign(sk, seed, maxRuns, strat = 'balanced') {
  const up = { crew: 0, dmg: 0, rate: 0, grill: 0, recipe: 0, net: 0 }; let coins = 0, level = 1, runs = []; const R = M.rng(seed);
  for (let i = 0; i < maxRuns && level <= C.levels; i++) {
    const S = playRun(M, { mode: 'level', level, seed: M.levelSeed(level), load: { crew: up.crew, dmg: up.dmg, rate: up.rate } }, sk, seed * 1000 + i);
    runs.push({ level, win: S.state === 'win', t: S.t, n: S.n, peak: S.peak, prog: S.dist, boss: S.boss ? S.boss.hp / S.boss.hp0 : null, by: S.deathBy, score: S.score, catch: S.catch });
    coins += S.catch * (1 + up.net * C.up.net.per) * C.dock.price * (1 + up.recipe * C.up.recipe.per);
    for (;;) { const ks = (strat === 'balanced' ? ['crew', 'dmg', 'rate', 'recipe', 'net', 'grill'] : [strat]).map(k => [M.upCost(k, up[k]) * (['recipe', 'net', 'grill'].includes(k) ? 1.25 : 1), k]).sort((a, b) => a[0] - b[0]); const k = ks[0][1], c = M.upCost(k, up[k]); if (c > coins) break; coins -= c; up[k]++; }
    if (S.state === 'win') level++;
  }
  return { runs, up, level };
}
const pc = x => (x * 100).toFixed(0).padStart(4) + '%', avg = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
for (const s of ['poor', 'avg', 'good']) {
  const all = []; for (let i = 0; i < N; i++) all.push(campaign(SKILL[s], i + 1, 60));
  console.log('\n== ' + s, 'runs to finish 12 levels:', avg(all.map(a => a.runs.length)).toFixed(1), 'finished', pc(avg(all.map(a => +(a.level > 12)))), 'ups', JSON.stringify(all[0].up));
  console.log(' first tries  :', [...Array(12)].map((_, l) => pc(avg(all.map(a => a.runs.find(r => r.level === l + 1)).filter(Boolean).map(r => +r.win)))).join(' '));
  console.log(' all tries    :', [...Array(12)].map((_, l) => pc(avg(all.flatMap(a => a.runs.filter(r => r.level === l + 1)).map(r => +r.win)))).join(' '));
  console.log(' run # 1..6   :', [...Array(6)].map((_, l) => pc(avg(all.map(a => a.runs[l]).filter(Boolean).map(r => +r.win)))).join(' '));
  const W = all.flatMap(a => a.runs), lo = W.filter(r => !r.win);
  console.log(' win secs', avg(W.filter(r => r.win).map(r => r.t)).toFixed(0), 'peak by lvl', [...Array(12)].map((_, l) => avg(W.filter(r => r.level === l + 1).map(r => r.peak)).toFixed(0)).join(' '), 'losses at boss', pc(avg(lo.map(r => +(r.boss !== null)))), 'boss hp left', pc(avg(lo.filter(r => r.boss !== null).map(r => r.boss))), 'by', JSON.stringify(lo.reduce((o, r) => (o[r.by] = (o[r.by] || 0) + 1, o), {})));
}
console.log('\n== always-best check (avg skill, level par load): win% / score');
for (const pref of [null, 'crew', 'rate']) { const a = []; for (let l = 3; l <= 10; l++) for (let i = 0; i < N / 2; i++) { const p = Object.fromEntries(Object.entries(M.parLoad(l)).map(([k, v]) => [k, Math.round(v)])); a.push(playRun(M, { mode: 'level', level: l, seed: 1000 + i * 31 + l, load: p }, SKILL.avg, i, pref)); } console.log(' ', pref || 'judges each gate', pc(avg(a.map(s => +(s.state === 'win')))), avg(a.map(s => s.score)).toFixed(0)); }
console.log('== daily: win% / score'); for (const s of ['poor', 'avg', 'good']) { const a = []; for (let i = 0; i < N; i++) a.push(playRun(M, { mode: 'daily', level: C.std.level, seed: 20000 + i, load: C.std.load }, SKILL[s], i)); console.log(' ', s, pc(avg(a.map(x => +(x.state === 'win')))), avg(a.map(x => x.score)).toFixed(0)); }
console.log('== endless: bosses beaten / secs'); for (const s of ['poor', 'avg', 'good']) { const a = []; for (let i = 0; i < 12; i++) a.push(playRun(M, { mode: 'endless', level: 4, seed: 300 + i, load: { crew: 9, dmg: 9, rate: 9 }, par: M.parLoad(7) }, SKILL[s], i)); console.log(' ', s, avg(a.map(x => x.bossKills)).toFixed(1), avg(a.map(x => x.t)).toFixed(0), 'max', Math.max(...a.map(x => x.bossKills))); }
