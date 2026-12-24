// Tries many layouts per pier and keeps the one whose bot win rates land closest to the target curve.
import { Worker, isMainThread, workerData, parentPort } from 'worker_threads'; import fs from 'fs';
import { loadSim, playRun, SKILL } from './lib.mjs';
const M = loadSim(), T = { // target win chance at the expected upgrade level: poor, avg, good
  poor: [1, .9, .38, .5, .42, .42, .4, .42, .36, .38, .34, .3], avg: [1, .98, .64, .75, .68, .68, .64, .68, .6, .64, .58, .52], good: [1, 1, .95, .96, .93, .93, .9, .92, .88, .9, .86, .82] };
const PK = [40, 45, 60, 70, 85, 100, 115, 130, 140, 150, 165, 180];
if (!isMainThread) { parentPort.postMessage(workerData.map(l => { let best = null; const load = Object.fromEntries(Object.entries(M.parLoad(l)).map(([k, v]) => [k, Math.round(v)]));
  for (let c = 0; c < 28; c++) { const seed = (l * 5003 + c * 7717) & 0xFFFFF; let e = 0, r = {}, ok = true; for (const s of ['avg', 'good', 'poor']) { let w = 0, pk = 0; const n = 10; for (let i = 0; i < n; i++) { const S = playRun(M, { mode: 'level', level: l, seed, load }, SKILL[s], i + 50); w += S.state === 'win'; pk += S.peak / n; } r[s] = w / n; r.peak = pk; if (s === 'avg') e += Math.max(0, 1 - pk / PK[l - 1]) ** 2 * .6; e += (w / n - T[s][l - 1]) ** 2; if (best && e > best.e) { ok = false; break; } } if (ok && (!best || e < best.e)) best = { l, seed, e, r }; } return best; })); }
else { const L = [[1, 8, 12], [2, 7, 11], [3, 6, 10], [4, 5, 9]], out = []; await Promise.all(L.map(p => new Promise(ok => new Worker(new URL(import.meta.url), { workerData: p }).on('message', r => { out.push(...r); ok(); })))); out.sort((a, b) => a.l - b.l); for (const o of out) console.log(o.l, o.seed, o.e.toFixed(3), JSON.stringify(o.r));
  const f = new URL('../src/config.js', import.meta.url); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/seeds: (null|\[[^\]]*\]),/, `seeds: [${out.map(o => o.seed).join(', ')}],`)); }
