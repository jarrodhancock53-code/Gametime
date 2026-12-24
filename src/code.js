// Challenge codes: seed, level, loadout, score and name packed into about 24 letters and digits.
// They are checksummed against typos, not secured: anyone who reads this file can forge a score.
const ALPH = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', NAMECH = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ-.!?_', MODES = ['level', 'daily', 'endless'];
const cleanName = s => String(s || '').toUpperCase().replace(/[^A-Z\-.!?_ ]/g, '').trim().slice(0, 8);
const csum = b => { let h = 0x5A; for (let i = 0; i < b.length; i++) h = (h * 33 + b[i] + 7) & 1023; return h; };
function encodeCode(c) {
  const bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); }, name = cleanName(c.name) || 'OTTER';
  put(1, 2); put(MODES.indexOf(c.mode), 2); put(c.seed & 0xFFFFF, 20); put(Math.min(63, c.level), 6); put(c.load.crew, 5); put(c.load.dmg, 5); put(c.load.rate, 5); put(Math.min(1048575, Math.max(0, Math.round(c.score))), 20);
  for (const q of name) put(Math.max(0, NAMECH.indexOf(q)), 5);
  while (bits.length % 5) bits.push(0);
  const sum = csum(bits); put(sum, 10);
  let s = ''; for (let i = 0; i < bits.length; i += 5) s += ALPH[bits[i] * 16 + bits[i + 1] * 8 + bits[i + 2] * 4 + bits[i + 3] * 2 + bits[i + 4]];
  return s.match(/.{1,5}/g).join('-');
}
function decodeCode(str) {
  let s = String(str || '').toUpperCase(); const whole = s.match(/(?:[0-9A-Z]{5}-){3,4}[0-9A-Z]{1,5}/); if (whole) s = whole[0]; // a whole pasted message works too
  const h = s.lastIndexOf('#'); if (h >= 0) s = s.slice(h + 1);
  s = s.replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); if (s.length < 16 || s.length > 25) return null;
  const b = []; for (const c of s) { const v = ALPH.indexOf(c); if (v < 0) return null; for (let i = 4; i >= 0; i--) b.push((v >> i) & 1); }
  let p = 0; const get = n => { let v = 0; for (let i = 0; i < n; i++) v = v * 2 + (b[p++] || 0); return v; };
  const body = b.slice(0, -10); p = b.length - 10; if (get(10) !== csum(body)) return null; p = 0;
  if (get(2) !== 1) return null; const mode = MODES[get(2)]; if (!mode) return null;
  const o = { mode, seed: get(20), level: get(6), load: { crew: get(5), dmg: get(5), rate: get(5) }, score: get(20), name: '' };
  if (o.level < 1 || Object.values(o.load).some(v => v > 30)) return null;
  while (p + 5 <= body.length) o.name += NAMECH[get(5)]; o.name = o.name.trim() || 'OTTER'; return o;
}
