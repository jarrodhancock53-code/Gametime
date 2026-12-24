// node tools/bots.mjs [players per skill] [sections: campaign,choice,daily,endless]
// Bots of three skill levels play the real rules on every CPU core. Upgrades are earned and bought as a player would.
import { Worker, isMainThread, workerData, parentPort } from 'worker_threads'; import os from 'os';
import { loadSim, playRun, SKILL } from './lib.mjs';
const M = loadSim(), C = M.CFG;
export function campaign(sk, seed, maxRuns) {
  const up = { crew: 0, dmg: 0, rate: 0, grill: 0, recipe: 0, net: 0 }; let coins = 0, level = 1; const runs = [];
  for (let i = 0; i < maxRuns && level <= C.levels; i++) {
    const S = playRun(M, { mode: 'level', level, seed: M.levelSeed(level), load: { crew: up.crew, dmg: up.dmg, rate: up.rate } }, sk, seed * 1000 + i);
    runs.push({ level, win: S.state === 'win', t: S.t, n: S.n, peak: S.peak, boss: S.boss ? S.boss.hp / S.boss.hp0 : null, by: S.deathBy, score: S.score });
    coins += S.catch * (1 + up.net * C.up.net.per) * C.dock.price * (1 + up.recipe * C.up.recipe.per); let b = 0;
    for (;;) { const k = Object.keys(up).map(k => [M.upCost(k, up[k]) * (['recipe', 'net', 'grill'].includes(k) ? 1.25 : 1), k]).sort((a, b) => a[0] - b[0])[0][1], c = M.upCost(k, up[k]); if (c > coins) break; coins -= c; up[k]++; b++; }
    runs[i].bought = b; if (S.state === 'win') level++;
  }
  return { runs, up, level };
}
const lite = S => ({ win: S.state === 'win', score: S.score, t: S.t, bk: S.bossKills, peak: S.peak });
const JOB = {
  campaign: j => campaign(SKILL[j.s], j.i + 1, 70),
  choice: j => { const load = Object.fromEntries(Object.entries(M.parLoad(j.l)).map(([k, v]) => [k, Math.round(v)])); return lite(playRun(M, { mode: 'level', level: j.l, seed: 1000 + j.i * 31 + j.l, load }, SKILL.avg, j.i, j.pref)); },
  daily: j => lite(playRun(M, { mode: 'daily', level: C.std.level, seed: 20000 + j.i, load: C.std.load }, SKILL[j.s], j.i)),
  endless: j => lite(playRun(M, { mode: 'endless', level: C.endless.startLevel, seed: 300 + j.i, load: { crew: 9, dmg: 9, rate: 9 }, par: C.endless.par }, SKILL[j.s], j.i)),
};
if (!isMainThread) { parentPort.postMessage(workerData.map(j => [j.id, JOB[j.job](j)])); }
else {
  const N = +process.argv[2] || 24, secs = (process.argv[3] || 'campaign,choice,daily,endless').split(','), jobs = [], sk = ['poor', 'avg', 'good'];
  if (secs.includes('campaign')) for (const s of sk) for (let i = 0; i < N; i++) jobs.push({ job: 'campaign', s, i });
  if (secs.includes('choice')) for (const pref of [null, 'crew', 'rate', 'greedy', 'safe', 'worst']) for (let l = 3; l <= 12; l++) for (let i = 0; i < Math.ceil(N / 2); i++) jobs.push({ job: 'choice', pref, l, i });
  if (secs.includes('daily')) for (const s of sk) for (let i = 0; i < N * 2; i++) jobs.push({ job: 'daily', s, i });
  if (secs.includes('endless')) for (const s of sk) for (let i = 0; i < Math.ceil(N / 3); i++) jobs.push({ job: 'endless', s, i });
  jobs.forEach((j, i) => j.id = i); const k = Math.max(1, os.cpus().length), out = [];
  const parts = Array.from({ length: k }, (_, w) => jobs.filter((_, i) => i % k === w)); const t0 = Date.now();
  await Promise.all(parts.map(p => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: p, argv: process.argv.slice(2) }); w.on('message', r => { r.forEach(([i, v]) => out[i] = v); ok(); }); w.on('error', no); })));
  const pc = x => (x * 100).toFixed(0).padStart(4) + '%', avg = a => a.reduce((s, x) => s + x, 0) / (a.length || 1), get = f => jobs.filter(f).map(j => out[j.id]), L = [...Array(12)].map((_, i) => i + 1);
  if (secs.includes('campaign')) for (const s of sk) {
    const all = get(j => j.job === 'campaign' && j.s === s), W = all.flatMap(a => a.runs), lo = W.filter(r => !r.win);
    console.log(`\n== ${s}: ${avg(all.map(a => a.runs.length)).toFixed(1)} runs for 12 piers, finished ${pc(avg(all.map(a => +(a.level > 12))))}, upgrades/run ${avg(W.map(r => r.bought)).toFixed(1)}, runs with no upgrade ${pc(avg(W.map(r => +!r.bought)))}, end ${JSON.stringify(all[0].up)}`);
    console.log(' first try', L.map(l => pc(avg(all.map(a => a.runs.find(r => r.level === l)).filter(Boolean).map(r => +r.win)))).join('')); console.log(' all tries', L.map(l => pc(avg(W.filter(r => r.level === l).map(r => +r.win)))).join('')); console.log(' run 1-6  ', [0, 1, 2, 3, 4, 5].map(i => pc(avg(all.map(a => a.runs[i]).filter(Boolean).map(r => +r.win)))).join(''));
    console.log(' peak crew', L.map(l => avg(W.filter(r => r.level === l).map(r => r.peak)).toFixed(0).padStart(5)).join('')); console.log(' secs     ', L.map(l => avg(W.filter(r => r.level === l && r.win).map(r => r.t)).toFixed(0).padStart(5)).join(''));
    console.log(` losses: at boss ${pc(avg(lo.map(r => +(r.boss !== null))))}, boss hp left ${pc(avg(lo.filter(r => r.boss !== null).map(r => r.boss)))}, by ${JSON.stringify(lo.reduce((o, r) => (o[r.by] = (o[r.by] || 0) + 1, o), {}))}`);
  }
  const line = (n, a) => console.log(' ', n.padEnd(18), 'win', pc(avg(a.map(x => +x.win))), 'score', avg(a.map(x => x.score)).toFixed(0), 'bosses', avg(a.map(x => x.bk)).toFixed(1), 'secs', avg(a.map(x => x.t)).toFixed(0));
  if (secs.includes('choice')) { console.log('\n== always-best check'); for (const p of [null, 'crew', 'rate', 'greedy', 'safe', 'worst']) line(p ? 'always ' + p : 'judges each', get(j => j.job === 'choice' && j.pref === p)); }
  for (const m of ['daily', 'endless']) if (secs.includes(m)) { console.log('\n== ' + m); for (const s of sk) line(s, get(j => j.job === m && j.s === s)); }
  console.log(`\n${jobs.length} jobs, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
