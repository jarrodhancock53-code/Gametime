import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export function loadSim(patch = '') {
  const src = ['config', 'sim', 'code'].map(f => { try { return fs.readFileSync(path.join(root, 'src', f + '.js'), 'utf8'); } catch { return ''; } }).join('\n');
  return vm.runInThisContext('(()=>{' + src + patch + '\n;return {CFG,upCost,createRun,simStep,crewRadius,levelSeed,reviveRun,parLoad,crewDps,rng,' + (src.includes('encodeCode') ? 'encodeCode,decodeCode,' : '') + 'genStage}})()');
}
// Bot steering. skill: react = seconds between decisions, err = aim noise (m), smart = how well it judges choices, dodge = chance to notice an attack
export const SKILL = {
  poor: { react: 0.55, err: 1.3, smart: 0.45, dodge: 0.45 },
  avg:  { react: 0.30, err: 0.6, smart: 0.75, dodge: 0.78 },
  good: { react: 0.12, err: 0.2, smart: 1.0, dodge: 0.97 },
};
export function playRun(M, opt, sk, seed, pref) {
  const S = M.createRun(opt), R = M.rng(seed * 7 + 3), W = M.CFG.road; let next = 0, lastZone = null, see = true, chosen = {};
  const parN = () => S.par.n;
  const valGate = e => { // value as a relative power gain
    const exp = e.g === 'add' ? Math.min(e.max, e.v + M.crewDps(S.n, S.rate, S.dmg) * 0.7 * Math.min(3.2, Math.max(0, (e.at - S.dist) / M.CFG.speed)) / e.per) : e.v;
    if (e.g === 'add') return 0.8 * Math.log(Math.max(0.2, (S.n + exp) / S.n)); if (e.g === 'mul') return 0.8 * Math.log(e.v); return Math.log(1 + exp / 100 / S.rate); };
  while (S.t < 400 && (S.state === 'run' || S.state === 'boss')) {
    if (S.t >= next) {
      next = S.t + sk.react * (0.7 + R() * 0.6); let tx = S.tx, danger = null;
      const zs = S.zones.filter(z => !z.done && z.t > 0).sort((a, b) => (a.warn - a.t) - (b.warn - b.t));
      if (zs[0] !== lastZone) { lastZone = zs[0]; see = R() < sk.dodge; }
      if (zs.length && see) { const soon = zs.filter(z => z.warn - z.t < zs[0].warn - zs[0].t + 0.25); let best = 1e9; for (let x = -4; x <= 4; x += 0.5) { const r = M.crewRadius(S.n), a = Math.max(-W, x - r), b = Math.min(W, x + r); let c = Math.abs(x - S.x) * 0.02 + Math.abs(x - (S.boss ? S.boss.x : 0)) * 0.015; for (const z of soon) c += Math.max(0, Math.min(b, z.x + z.w) - Math.max(a, z.x - z.w)); if (c < best) { best = c; danger = x; } } }
      const sh = S.shots.filter(q => q.z < 17).sort((a, b) => a.z - b.z)[0]; if (sh) { if (sh.gap !== lastZone) { lastZone = sh.gap; see = R() < sk.dodge; } if (see) danger = sh.gap; }
      if (danger !== null) tx = danger;
      else {
        for (const e of S.ents) if (e.g === 'add' && e.neg0 === undefined) e.neg0 = e.v < 0; const vis = S.ents.map(e => ({ e, z: e.at - S.dist })).filter(o => o.z > 0.5 && o.z < 32);
        const urch = vis.filter(o => o.e.t === 'urchin' && o.z < 14).sort((a, b) => a.z - b.z)[0];
        const mobs = vis.filter(o => o.e.k === 'mob' && o.e.t !== 'urchin').sort((a, b) => a.z - b.z);
        const objs = vis.filter(o => ['gate', 'crate', 'cage'].includes(o.e.k)).sort((a, b) => a.z - b.z);
        const bar = vis.find(o => o.e.k === 'barrel' && o.z < 25);
        const o0 = objs[0]; let goal = null;
        if (o0) {
          const grp = objs.filter(o => Math.abs(o.z - o0.z) < 1.5), key = o0.e.pair || o0.e.at.toFixed(1);
          if (!chosen[key] || o0.e.k === 'gate') {
            const val = o => { const e = o.e; if (pref === 'greedy' && e.k === 'gate' && e.neg0) return 9; if (pref === 'safe' && e.k === 'gate' && e.g === 'add' && !e.neg0) return 9 - e.v * .001; if (pref === 'crew' || pref === 'rate') { const kind = e.g === 'rate' || e.c === 'rate' ? 'rate' : e.g || e.c === 'crew' || e.k === 'cage' ? 'crew' : 'other'; if (kind === pref) return 5 + (e.v || 0) * 0.001; }
              return e.k === 'gate' ? valGate(e) : e.c === 'crew' || e.k === 'cage' ? 0.8 * Math.log((S.n + e.v) / S.n) : e.c === 'rate' ? Math.log(1 + 0.2 / S.rate) : e.c === 'sauce' ? 0.17 : 0.08; };
            if (!chosen[key] || (R() < sk.smart && o0.z > 3)) chosen[key] = R() < sk.smart ? grp.reduce((a, b) => (pref === 'worst' ? val(b) < val(a) : val(b) > val(a)) ? b : a).e : grp[Math.floor(R() * grp.length)].e;
          }
          goal = chosen[key]; if (goal.dead && o0.z > 2) goal = grp.find(o => !o.e.dead)?.e || goal;
          if (o0.e.k === 'gate' && grp.length === 1 && valGate(o0.e) < 0) goal = null;
        }
        const near = mobs[0];
        if (urch && see) tx = urch.e.x > 0 ? urch.e.x - 3.4 : urch.e.x + 3.4;
        else if (goal && (!near || goal.at - S.dist < near.z + 3 || (goal.at - S.dist) < 7)) tx = goal.x;
        else if (bar && R() < sk.smart) tx = bar.e.x;
        else if (near) { const c = mobs.filter(o => o.z < near.z + 4); tx = c.reduce((s, o) => s + o.e.x, 0) / c.length; }
        else if (goal) tx = goal.x; else if (S.boss) tx = S.boss.x; else { const f = vis.find(o => o.e.k === 'fish' && o.z < 16); tx = f ? f.e.x : 0; }
      }
      S.tx = tx + (R() - 0.5) * 2 * sk.err;
    }
    M.simStep(S); S.ev.length = 0;
  }
  return S;
}
