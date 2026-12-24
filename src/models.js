// Every character and prop is built here from simple solids. No image or model files.
const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
class Builder {
  constructor() { this.d = []; }
  tri(a, b, c, na, nb, nc, col, sw, em) { for (const [p, n] of [[a, na], [b, nb], [c, nc]]) this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], sw, em); }
  // f(u,v) -> unit surface; o: p pos, s scale, r [pitch,yaw,roll]
  surf(f, nu, nv, o) {
    const { p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], c, sw = 0, em = 0 } = o, col = hex(c);
    const rot = ([x, y, z]) => { let C = Math.cos(r[0]), S = Math.sin(r[0]), t = y * C - z * S; z = y * S + z * C; y = t; C = Math.cos(r[2]); S = Math.sin(r[2]); t = x * C - y * S; y = x * S + y * C; x = t; C = Math.cos(r[1]); S = Math.sin(r[1]); t = x * C + z * S; z = -x * S + z * C; return [t, y, z]; };
    const V = (i, j) => { const [q, n] = f(i / nu, j / nv); const w = rot([q[0] * s[0], q[1] * s[1], q[2] * s[2]]); const m = rot([n[0] / s[0], n[1] / s[1], n[2] / s[2]]); const l = Math.hypot(...m) || 1; return [[w[0] + p[0], w[1] + p[1], w[2] + p[2]], [m[0] / l, m[1] / l, m[2] / l]]; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = V(i, j), b = V(i + 1, j), d = V(i, j + 1), e = V(i + 1, j + 1); if (j > 0 || f.flatTop) this.tri(a[0], b[0], d[0], a[1], b[1], d[1], col, sw, em); if (j < nv - 1 || f.flatTop) this.tri(b[0], e[0], d[0], b[1], e[1], d[1], col, sw, em); }
    return this;
  }
  ball(o, nu = 8, nv = 5) { return this.surf((u, v) => { const a = u * 6.28318, b = v * 3.14159, q = [Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)]; return [q, q]; }, nu, nv, o); }
  // cylinder/cone along y, top radius t
  cyl(o, n = 8) { const t = o.t === undefined ? 1 : o.t; const f = (u, v) => { const a = u * 6.28318, R = v < .5 ? t : 1, y = v < .5 ? .5 : -.5; return [[Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(a), (1 - t) * .8, Math.sin(a)]]; }; f.flatTop = true; this.surf(f, n, 1, o);
    const cap = y => { const g = (u, v) => { const a = u * 6.28318, R = v * (y > 0 ? t : 1); return [[Math.cos(a) * R, y, Math.sin(a) * R], [0, y > 0 ? 1 : -1, 0]]; }; return g; }; if (t > .05) this.surf(cap(.5), n, 1, o); if (o.bot) this.surf(cap(-.5), n, 1, o); return this; }
  box(o) { const F = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]; for (const n of F) { const g = (u, v) => { const a = u - .5, b = v - .5; const q = n[0] ? [n[0] * .5, a, b] : n[1] ? [a, n[1] * .5, b] : [a, b, n[2] * .5]; return [q, n]; }; g.flatTop = true; this.surf(g, 1, 1, o); } return this; }
  done(name, max) { return GLR.mesh(name, new Float32Array(this.d), max); }
}
const M3 = {};
function buildOtter(name, skin, max) {
  const B = new Builder(), fur = skin.fur || '#a06a42', cream = '#f3dcb8', dark = skin.dark || '#6e4429', shirt = skin.shirt;
  B.ball({ p: [0, .4, 0], s: [.27, .32, .24], c: fur }).ball({ p: [0, .42, -.015], s: [.315, .25, .285], c: shirt }).ball({ p: [0, .36, -.13], s: [.17, .2, .13], c: cream }, 6, 4);
  B.ball({ p: [0, .84, -.03], s: [.28, .21, .24], c: fur }).ball({ p: [0, .77, -.17], s: [.21, .12, .13], c: cream }, 8, 4).ball({ p: [0, .82, -.31], s: [.045, .035, .03], c: '#2a1c18' }, 5, 3);
  for (const s of [-1, 1]) {
    B.ball({ p: [s * .25, .92, .02], s: [.06, .06, .05], c: dark }, 5, 3).ball({ p: [s * .1, .89, -.235], s: [.035, .045, .025], c: '#1d1414' }, 5, 3);
    B.ball({ p: [s * .13, .07, -.03], s: [.1, .07, .15], c: dark, sw: s }, 6, 3).ball({ p: [s * .25, .45, -.14], s: [.07, .08, .17], r: [.3, s * -.5, 0], c: fur }, 5, 3);
  }
  B.ball({ p: [0, .2, .4], s: [.12, .08, .34], r: [-.45, 0, 0], c: dark }, 6, 4);
  // harpoon gun
  B.cyl({ p: [.12, .5, -.42], s: [.055, .62, .055], r: [1.5708, 0, 0], c: skin.gun || '#f5a524' }, 6).cyl({ p: [.12, .5, -.76], s: [.075, .1, .075], r: [1.5708, 0, 0], c: '#3b4a5a' }, 6);
  const h = skin.hat;
  if (h === 'sailor') B.cyl({ p: [0, 1.04, 0], s: [.2, .1, .2], c: '#ffffff', t: 1.12 }).ball({ p: [0, 1.1, 0], s: [.2, .08, .2], c: '#ffffff' }, 8, 4).cyl({ p: [0, 1.0, 0], s: [.215, .05, .215], c: '#1f8fd6' });
  if (h === 'guard') B.cyl({ p: [0, 1.0, 0], s: [.36, .04, .36], c: '#fff3c4' }).ball({ p: [0, 1.02, 0], s: [.2, .16, .2], c: '#fff3c4' }, 8, 4).cyl({ p: [0, 1.05, 0], s: [.215, .05, .215], c: '#e23b3b' });
  if (h === 'chef') B.cyl({ p: [0, 1.08, 0], s: [.18, .2, .18], c: '#ffffff' }).ball({ p: [0, 1.24, 0], s: [.25, .13, .25], c: '#ffffff' }, 8, 4);
  if (h === 'pirate') B.ball({ p: [0, 1.03, 0], s: [.21, .16, .2], c: '#23222b' }).box({ p: [0, 1.06, .1], s: [.62, .2, .07], c: '#23222b' }).box({ p: [0, 1.08, -.14], s: [.5, .22, .06], c: '#23222b' }).ball({ p: [0, 1.1, .15], s: [.07, .06, .03], c: '#fff' }, 6, 4);
  if (h === 'crown') { B.cyl({ p: [0, 1.04, 0], s: [.2, .1, .2], c: '#ffd23c', em: .3 }); for (let i = 0; i < 6; i++) B.cyl({ p: [Math.cos(i * 1.047) * .19, 1.14, Math.sin(i * 1.047) * .19], s: [.05, .13, .05], t: 0, c: '#ffd23c', em: .3 }, 4); }
  return B.done(name, max);
}
const SKINS = {
  sailor: { name: 'Deckhand', shirt: '#18a0c9', hat: 'sailor' },
  guard: { name: 'Lifeguard', shirt: '#ef4444', hat: 'guard' },
  chef: { name: 'Head Chef', shirt: '#fafafa', hat: 'chef', gun: '#d64550' },
  pirate: { name: 'Buccaneer', shirt: '#7a3fb8', hat: 'pirate', gun: '#c9ccd6' },
  gold: { name: 'Golden King', shirt: '#ffcf33', hat: 'crown', fur: '#e8a92a', dark: '#b87a14', gun: '#fff3b0' },
};
function crabParts(B, c, c2, big) {
  const n = big ? 14 : 8, m = big ? 8 : 5;
  B.ball({ p: [0, .34, 0], s: [.42, .25, .32], c }, n, m).ball({ p: [0, .25, .04], s: [.36, .16, .3], c: c2 }, n, m);
  for (const s of [-1, 1]) {
    B.cyl({ p: [s * .14, .6, .16], s: [.035, .2, .035], c }, 5).ball({ p: [s * .14, .72, .17], s: [.09, .1, .08], c: '#ffffff' }, big ? 10 : 6, big ? 6 : 4).ball({ p: [s * .13, .72, .24], s: [.045, .055, .03], c: '#1a1220' }, 6, 4);
    for (let i = 0; i < 3; i++) B.cyl({ p: [s * .44, .17, .16 - i * .17], s: [.04, .4, .04], r: [0, 0, s * .75], c, sw: (i % 2 ? 1 : -1) * s }, 4);
    if (!big) B.ball({ p: [s * .43, .4, .3], s: [.15, .13, .17], c }, 7, 4).ball({ p: [s * .4, .4, .46], s: [.06, .05, .1], c: c2 }, 5, 3);
  }
}
function buildModels() {
  buildOtter.meshes = {};
  M3.otter = buildOtter('otter', SKINS.sailor, 420);
  { const B = new Builder(); crabParts(B, '#ff5a36', '#ffb27a'); M3.grunt = B.done('grunt', 200); }
  { const B = new Builder(); const c = '#ff7fb0', d = '#ffd0df'; // shrimp
    B.ball({ p: [0, .48, .1], s: [.2, .24, .26], c }).ball({ p: [0, .32, -.18], s: [.18, .2, .22], c: d }).ball({ p: [0, .2, -.4], s: [.14, .13, .18], c }).cyl({ p: [0, .24, -.62], s: [.2, .22, .05], r: [-1.2, 0, 0], t: .3, c }, 5);
    for (const s of [-1, 1]) { B.ball({ p: [s * .13, .62, .27], s: [.08, .09, .07], c: '#fff' }, 6, 4).ball({ p: [s * .13, .62, .33], s: [.04, .05, .03], c: '#1a1220' }, 5, 3).cyl({ p: [s * .12, .8, .4], s: [.014, .5, .014], r: [.9, s * .3, 0], c: '#c23a72' }, 4); for (let i = 0; i < 2; i++) B.cyl({ p: [s * .15, .1, .1 - i * .24], s: [.035, .24, .035], c: '#c23a72', sw: (i % 2 ? 1 : -1) * s }, 4); }
    M3.runner = B.done('runner', 60); }
  { const B = new Builder(), c = '#5b3fd0', d = '#9d86ff'; // lobster bruiser
    B.ball({ p: [0, .5, .1], s: [.5, .42, .5], c }, 12, 7).ball({ p: [0, .42, -.4], s: [.4, .32, .36], c: d }, 10, 6).ball({ p: [0, .34, -.8], s: [.32, .24, .3], c }, 10, 6).ball({ p: [0, .3, -1.12], s: [.42, .08, .22], c: d }, 8, 4);
    for (const s of [-1, 1]) { B.ball({ p: [s * .2, .92, .36], s: [.12, .13, .1], c: '#fff' }, 8, 5).ball({ p: [s * .18, .92, .45], s: [.06, .07, .04], c: '#1a1220' }, 6, 4).box({ p: [s * .2, 1.08, .4], s: [.24, .06, .08], r: [0, 0, s * .4], c: '#2c1b70' });
      B.ball({ p: [s * .62, .5, .42], s: [.13, .13, .24], c: d }, 6, 4).ball({ p: [s * .72, .58, .78], s: [.27, .22, .32], c }, 9, 5).ball({ p: [s * .6, .6, 1.08], s: [.1, .1, .2], c: d }, 6, 4).ball({ p: [s * .84, .6, 1.08], s: [.08, .08, .18], c: d }, 6, 4);
      for (let i = 0; i < 3; i++) B.cyl({ p: [s * .5, .2, .2 - i * .28], s: [.06, .5, .06], r: [0, 0, s * .8], c, sw: (i % 2 ? 1 : -1) * s }, 5); }
    M3.brute = B.done('brute', 12); }
  { const B = new Builder(); B.ball({ p: [0, 0, 0], s: [.68, .68, .68], c: '#6d2fa0' }, 10, 7); for (let i = 0; i < 34; i++) { const y = 1 - (i + .5) / 17, r = Math.sqrt(1 - y * y), a = i * 2.39996, X = Math.cos(a) * r, Z = Math.sin(a) * r; B.cyl({ p: [X * .82, y * .82, Z * .82], s: [.09, .5, .09], t: 0, r: [Math.acos(clamp(y, -1, 1)), Math.atan2(X, Z), 0], c: i % 3 ? '#c67bff' : '#ffd1ff' }, 4); } M3.urchin = B.done('urchin', 14); }
  { const B = new Builder(); B.cyl({ p: [0, .6, 0], s: [.58, 1.2, .58], c: '#e8352e' }, 12).cyl({ p: [0, .3, 0], s: [.62, .12, .62], c: '#ffd23c' }, 12).cyl({ p: [0, .92, 0], s: [.62, .12, .62], c: '#ffd23c' }, 12).cyl({ p: [.1, 1.3, 0], s: [.04, .3, .04], c: '#443322' }, 5).ball({ p: [.1, 1.5, 0], s: [.1, .1, .1], c: '#ffb01f', em: 1 }, 6, 4); M3.barrel = B.done('barrel', 8); }
  { const B = new Builder(), a = '#c98644', b = '#8d5526'; B.box({ p: [0, .95, 0], s: [2.2, 1.9, 1.4], c: a }); for (const y of [.14, 1.78]) B.box({ p: [0, y, .02], s: [2.34, .24, 1.5], c: b }); for (const x of [-1.05, 1.05]) B.box({ p: [x, .95, .02], s: [.24, 1.9, 1.5], c: b }); M3.crate = B.done('crate', 12); }
  { const B = new Builder(), g = '#4d5b70'; B.box({ p: [0, .08, 0], s: [2.9, .16, 2.2], c: g }).box({ p: [0, 2.0, 0], s: [2.9, .16, 2.2], c: g }).cyl({ p: [0, 2.2, 0], s: [.2, .3, .2], c: '#ffd23c' }); for (let i = 0; i < 7; i++) for (const z of [-1, 1]) B.cyl({ p: [-1.35 + i * .45, 1.04, z], s: [.045, 1.9, .045], c: '#8fa3bd' }, 5); for (let i = 1; i < 4; i++) for (const x of [-1.35, 1.35]) B.cyl({ p: [x, 1.04, -1 + i * .5], s: [.045, 1.9, .045], c: '#8fa3bd' }, 5); M3.cage = B.done('cage', 4); }
  { const B = new Builder(); B.cyl({ p: [0, 0, 0], s: [.06, .75, .06], r: [-1.5708, 0, 0], c: '#ffffff', em: 1 }, 5).cyl({ p: [0, 0, -.5], s: [.11, .3, .11], r: [-1.5708, 0, 0], t: 0, c: '#ffffff', em: 1 }, 5); M3.bolt = B.done('bolt', 420); }
  { const B = new Builder(); B.box({ s: [1, 1, 1], c: '#ffffff' }); M3.box = B.done('box', 900); }
  { const B = new Builder(); B.ball({ s: [1, 1, 1], c: '#ffffff' }, 12, 7); M3.ball = B.done('ball', 160); }
  { const B = new Builder(); B.cyl({ s: [1, 1, 1], c: '#ffffff' }, 12); M3.cyl = B.done('cyl', 160); }
  // scenery
  { const B = new Builder(); for (let i = 0; i < 6; i++) B.cyl({ p: [Math.sin(i * .28) * .5, i * .72 + .3, 0], s: [.2 - i * .015, .8, .2 - i * .015], r: [0, 0, -.12 - i * .03], c: i % 2 ? '#a8713e' : '#b98149' }, 6); for (let i = 0; i < 7; i++) { const a = i * .8976; B.ball({ p: [.5 + Math.cos(a) * .95, 4.35, Math.sin(a) * .95], s: [1.15, .09, .32], r: [0, -a, -.35], c: i % 2 ? '#2fae57' : '#46c96d' }, 8, 4); } for (let i = 0; i < 3; i++) B.ball({ p: [.5 + Math.cos(i * 2.1) * .25, 4.1, Math.sin(i * 2.1) * .25], s: [.17, .17, .17], c: '#7a4a22' }, 6, 4); B.ball({ p: [0, -.1, 0], s: [2.6, .7, 2.2], c: '#ffe3a1' }, 12, 5); M3.palm = B.done('palm', 14); }
  { const B = new Builder(); B.ball({ p: [0, 0, 0], s: [1.5, 1.1, 1.2], c: '#7f8ea3' }, 7, 5).ball({ p: [1.1, -.2, .5], s: [.9, .8, .8], c: '#94a3b8' }, 6, 4).ball({ p: [-.9, -.3, .6], s: [.7, .6, .7], c: '#6b7a90' }, 6, 4); M3.rock = B.done('rock', 16); }
  { const B = new Builder(); B.cyl({ p: [0, .1, 0], s: [.6, .5, .6], c: '#ef3e36', t: .8 }, 10).cyl({ p: [0, .8, 0], s: [.36, 1, .36], t: .5, c: '#ffffff' }, 8).ball({ p: [0, 1.45, 0], s: [.18, .18, .18], c: '#ffd23c', em: 1 }, 6, 4); M3.buoy = B.done('buoy', 12); }
  { const B = new Builder(); B.ball({ p: [0, .3, 0], s: [1, .75, 2.2], c: '#e8483b' }, 10, 5).box({ p: [0, .75, 0], s: [1.7, .1, 3.4], c: '#f5deb3' }).box({ p: [0, 1.35, .7], s: [1.1, 1.1, 1.1], c: '#ffffff' }).box({ p: [0, 1.98, .7], s: [1.35, .14, 1.35], c: '#2476c9' }).cyl({ p: [0, 2, -.7], s: [.06, 2.6, .06], c: '#7a4a22' }, 5).box({ p: [.5, 2.9, -.7], s: [.95, .5, .04], c: '#ffd23c' }); M3.boat = B.done('boat', 8); }
  { const B = new Builder(); for (let i = 0; i < 5; i++) B.cyl({ p: [0, i * 1.5 + .7, 0], s: [1.25 - i * .13, 1.5, 1.25 - i * .13], t: .9, c: i % 2 ? '#ffffff' : '#ef4444' }, 12); B.cyl({ p: [0, 7.9, 0], s: [.95, .2, .95], c: '#34495e' }, 12).cyl({ p: [0, 8.4, 0], s: [.5, .9, .5], c: '#ffe27a', em: 1 }, 10).cyl({ p: [0, 9.2, 0], s: [.8, .7, .8], t: 0, c: '#ef4444' }, 12).ball({ p: [0, -.2, 0], s: [3, 1.1, 2.6], c: '#8b98aa' }, 9, 5); M3.light = B.done('light', 4); }
  // bosses
  { const B = new Builder(); crabParts(B, '#e8262a', '#ff9a5c', true); B.cyl({ p: [0, .62, -.06], s: [.2, .12, .2], c: '#ffd23c', em: .25 }, 10); for (let i = 0; i < 6; i++) B.cyl({ p: [Math.cos(i * 1.047) * .19, .74, -.06 + Math.sin(i * 1.047) * .19], s: [.05, .16, .05], t: 0, c: '#ffd23c', em: .25 }, 4); for (const s of [-1, 1]) B.box({ p: [s * .15, .85, .2], s: [.2, .045, .06], r: [0, 0, s * .45], c: '#7a0d12' }); B.ball({ p: [0, .38, .3], s: [.16, .05, .05], c: '#5b0a10' }, 8, 4); for (let i = 0; i < 5; i++) B.ball({ p: [-.24 + i * .12, .54 - Math.abs(i - 2) * .02, -.12 + (i % 2) * .05], s: [.05, .03, .05], c: '#ffc28a' }, 5, 3); M3.bcrab = B.done('bcrab', 2); }
  { const B = new Builder(); B.ball({ p: [0, 0, 0], s: [.5, .42, .55], c: '#e8262a' }, 12, 7).ball({ p: [-.2, .05, .62], s: [.17, .2, .42], r: [0, .2, 0], c: '#ff6a4a' }, 9, 5).ball({ p: [.22, .05, .62], s: [.15, .17, .38], r: [0, -.2, 0], c: '#ff9a5c' }, 9, 5).cyl({ p: [0, -.1, -.7], s: [.16, .8, .16], r: [1.5708, 0, 0], c: '#c01c22' }, 7); M3.claw = B.done('claw', 4); }
  { const B = new Builder(); B.ball({ s: [1, .95, 1], c: '#ffc928' }, 18, 11).ball({ p: [0, -.14, .06], s: [.94, .82, .98], c: '#fff4cf' }, 16, 9);
    for (let i = 0; i < 46; i++) { const y = 1 - (i + .5) / 23, r = Math.sqrt(1 - y * y), a = i * 2.39996, X = Math.cos(a) * r, Z = Math.sin(a) * r; if (Z > .72 && Math.abs(y) < .6) continue; B.cyl({ p: [X * 1.06, y * 1.0, Z * 1.06], s: [.075, .34, .075], t: 0, r: [Math.acos(clamp(y, -1, 1)), Math.atan2(X, Z), 0], c: '#f0801f' }, 5); }
    for (const s of [-1, 1]) { B.ball({ p: [s * .36, .28, .84], s: [.24, .26, .14], c: '#fff' }, 10, 6).ball({ p: [s * .32, .26, .95], s: [.11, .13, .06], c: '#1a1220' }, 8, 5).box({ p: [s * .36, .56, .88], s: [.46, .1, .12], r: [0, 0, s * .4], c: '#a85a0c' }).ball({ p: [s * 1.12, 0, 0], s: [.34, .24, .08], r: [0, s * .4, s * .3], c: '#f0801f' }, 8, 4); }
    B.ball({ p: [0, -.16, .97], s: [.17, .13, .09], c: '#c2403a' }, 8, 5).ball({ p: [0, -.16, 1.03], s: [.09, .06, .05], c: '#5b0a10' }, 6, 4).ball({ p: [0, .1, -1.15], s: [.1, .4, .28], c: '#f0801f' }, 7, 5); M3.bpuffer = B.done('bpuffer', 2); }
  { const B = new Builder(), c = '#e0439a', d = '#ff9bd0'; B.ball({ p: [0, 1.35, 0], s: [.62, 1.0, .58], c }, 16, 10).ball({ p: [0, .62, .02], s: [.6, .5, .56], c: d }, 14, 8); for (const s of [-1, 1]) { B.ball({ p: [s * .55, 1.95, -.05], s: [.48, .34, .1], r: [0, 0, s * -.6], c: '#b82a7a' }, 8, 5).ball({ p: [s * .27, .82, .5], s: [.2, .23, .12], c: '#fffbe0' }, 10, 6).ball({ p: [s * .24, .8, .6], s: [.09, .13, .05], c: '#1a1220' }, 8, 5).box({ p: [s * .27, 1.06, .54], s: [.36, .08, .1], r: [0, 0, s * .4], c: '#7a1450' }); }
    for (let i = 0; i < 5; i++) B.ball({ p: [-.3 + i * .15, 1.5 + (i % 2) * .28, .5], s: [.07, .07, .05], c: '#ffc7e5' }, 5, 3); for (let i = 0; i < 6; i++) { const a = -.4 + i * .79; B.ball({ p: [Math.cos(a) * .55, .16, Math.sin(a) * .5], s: [.34, .15, .15], r: [0, -a, -.3], c: i % 2 ? c : d, sw: i % 2 ? 1 : -1 }, 8, 5); } M3.bsquid = B.done('bsquid', 2); }
  { const B = new Builder(); for (let i = 0; i < 9; i++) { const r = .5 - i * .042; B.ball({ p: [0, i * .62 + .2, Math.sin(i * .5) * .16], s: [r, .46, r], c: i % 2 ? '#e0439a' : '#cc3488' }, 9, 5); if (i < 8) B.ball({ p: [0, i * .62 + .2, r * .85 + Math.sin(i * .5) * .16], s: [.16, .16, .08], c: '#ffd0e8' }, 6, 4); } M3.tent = B.done('tent', 8); }
  { const B = new Builder(), c = '#1f6f8b', d = '#0f4257'; B.ball({ p: [0, 0, -.1], s: [.95, .82, 1.1], c }, 16, 10).ball({ p: [0, -.45, .35], s: [.86, .36, .85], c: d }, 14, 7).ball({ p: [0, -.18, .72], s: [.74, .3, .4], c: '#5b0a24' }, 12, 6);
    for (let i = 0; i < 9; i++) { const a = -1.15 + i * .2875, X = Math.sin(a) * .78, Z = .35 + Math.cos(a) * .72; B.cyl({ p: [X, -.17, Z], s: [.075, .4 + (i % 2) * .14, .075], t: 0, c: '#fffbe6' }, 5).cyl({ p: [X * .95, .12, Z], s: [.07, .32, .07], t: 0, r: [3.1416, 0, 0], c: '#fffbe6' }, 5); }
    for (const s of [-1, 1]) B.ball({ p: [s * .46, .42, .72], s: [.2, .21, .14], c: '#eaffb0', em: .5 }, 10, 6).ball({ p: [s * .43, .4, .84], s: [.08, .1, .05], c: '#1a1220' }, 6, 4).box({ p: [s * .46, .66, .76], s: [.42, .1, .12], r: [0, 0, s * .4], c: d }).ball({ p: [s * 1.0, -.1, -.2], s: [.1, .28, .42], r: [0, s * .6, 0], c: '#3fa7c4' }, 8, 5);
    B.ball({ p: [0, .1, -1.35], s: [.1, .6, .4], c: '#3fa7c4' }, 8, 5); for (let i = 0; i < 6; i++) B.ball({ p: [0, .85 + Math.sin(i * .52) * .75, .1 + i * .24], s: [.06, .1, .15], c: d }, 6, 4); B.ball({ p: [0, 1.15, 1.5], s: [.24, .24, .24], c: '#fff36b', em: 1 }, 10, 6); M3.bangler = B.done('bangler', 2); }
  // dock
  { const B = new Builder(); B.box({ p: [0, .4, 0], s: [1.3, .8, .9], c: '#46566b' }).box({ p: [0, .84, 0], s: [1.4, .1, 1], c: '#2b3645' }).box({ p: [0, .3, .47], s: [.9, .3, .04], c: '#ff8a2a', em: 1 }); for (let i = 0; i < 6; i++) B.box({ p: [-.5 + i * .2, .9, 0], s: [.05, .04, .86], c: '#9fb0c5' }); M3.grill = B.done('grill', 10); }
  { const B = new Builder(); B.box({ p: [0, .5, 0], s: [6.4, 1, 1], c: '#1f8fd6' }).box({ p: [0, 1.04, 0], s: [6.7, .12, 1.3], c: '#ffe9c2' }); for (let i = 0; i < 8; i++) B.box({ p: [-2.8 + i * .8, .5, .52], s: [.36, .9, .04], c: '#ffffff' }); M3.counter = B.done('counter', 2); }
  { const B = new Builder(); for (let i = 0; i < 9; i++) B.box({ p: [-3.2 + i * .8, 0, 0], s: [.8, .1, 2], r: [.28, 0, 0], c: i % 2 ? '#ffffff' : '#ef4444' }); for (let i = 0; i < 9; i++) B.ball({ p: [-3.2 + i * .8, -.27, .95], s: [.4, .22, .07], c: i % 2 ? '#ffffff' : '#ef4444' }, 8, 4); for (const s of [-1, 1]) B.cyl({ p: [s * 3.3, -1.45, .7], s: [.09, 2.6, .09], c: '#8d5526' }, 6); M3.awning = B.done('awning', 2); }
  { const B = new Builder(), k = '#29384d'; B.ball({ p: [0, .55, 0], s: [.34, .52, .3], c: '#ffffff' }, 9, 6); B.ball({ p: [0, .55, .1], s: [.35, .54, .26], c: k }, 9, 6).ball({ p: [0, 1.15, 0], s: [.26, .25, .25], c: k }, 8, 5).ball({ p: [0, 1.12, -.1], s: [.19, .18, .18], c: '#fff' }, 7, 5).cyl({ p: [0, 1.1, -.32], s: [.07, .2, .07], t: 0, r: [-1.5708, 0, 0], c: '#ff9a1f' }, 5); for (const s of [-1, 1]) B.ball({ p: [s * .09, 1.19, -.26], s: [.035, .045, .03], c: '#111' }, 5, 3).ball({ p: [s * .37, .6, 0], s: [.07, .32, .15], r: [0, 0, s * .25], c: k }, 6, 4).ball({ p: [s * .14, .05, -.08], s: [.12, .06, .18], c: '#ff9a1f', sw: s }, 6, 3); M3.penguin = B.done('penguin', 16); }
  { const B = new Builder(); B.ball({ p: [0, 0, 0], s: [.27, .15, .13], c: '#1fb4f2' }, 9, 6).ball({ p: [.02, -.04, 0], s: [.23, .12, .125], c: '#f2fdff' }, 8, 5).cyl({ p: [-.3, 0, 0], s: [.15, .18, .05], r: [0, 0, -1.57], t: 0, c: '#0f86d6' }, 5); for (const q of [-1, 1]) B.ball({ p: [.17, .04, q * .1], s: [.035, .035, .03], c: '#1a1220' }, 5, 3); M3.fish = B.done('fish', 90); }
  { const B = new Builder(); B.cyl({ p: [0, .14, 0], s: [.2, .22, .2], c: '#ffffff', t: 1.3 }, 9).ball({ p: [0, .25, 0], s: [.24, .05, .24], c: '#ffb35c' }, 9, 4).ball({ p: [.06, .3, .02], s: [.08, .05, .08], c: '#ff6a3c' }, 5, 3); M3.bowl = B.done('bowl', 40); }
}
// Texture atlas: glows, shapes, number glyphs, icons. Drawn once at load.
function buildAtlas() {
  const A = GLR.atlas, c = document.createElement('canvas'), W = c.width = 2048, H = c.height = 1024, x = c.getContext('2d'); let px = 4, py = 4, rowH = 0; A.canvas = c;
  const cell = (name, w, h, f, extra) => { if (px + w + 6 > W) { px = 4; py += rowH + 6; rowH = 0; } x.save(); x.translate(px, py); x.beginPath(); x.rect(0, 0, w, h); x.clip(); f(w, h); x.restore(); A[name] = [px / W, py / H, w / W, h / H].concat(extra || []); px += w + 6; rowH = Math.max(rowH, h); };
  const rad = (w, stops) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; };
  cell('glow', 128, 128, w => { x.fillStyle = rad(w, [[0, 'rgba(255,255,255,1)'], [.3, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, w, w); });
  cell('dot', 64, 64, w => { x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); });
  cell('shadow', 128, 128, w => { x.fillStyle = rad(w, [[0, 'rgba(255,255,255,1)'], [.55, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, w, w); });
  cell('ring', 256, 256, w => { x.strokeStyle = '#fff'; x.lineWidth = 18; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke(); });
  cell('disc', 256, 256, w => { x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 12; x.stroke(); });
  cell('panel', 256, 256, w => { x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(4, 4, 248, 248); x.fillStyle = 'rgba(255,255,255,.22)'; for (let i = -256; i < 256; i += 52) { x.beginPath(); x.moveTo(i, 252); x.lineTo(i + 26, 252); x.lineTo(i + 282, 4); x.lineTo(i + 256, 4); x.fill(); } x.strokeStyle = '#fff'; x.lineWidth = 12; x.strokeRect(8, 8, 240, 240); });
  cell('gate', 256, 160, (w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.86)'); g.addColorStop(1, 'rgba(255,255,255,.55)'); x.fillStyle = g; x.beginPath(); x.roundRect ? x.roundRect(6, 6, w - 12, h - 12, 22) : x.rect(6, 6, w - 12, h - 12); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 9; x.stroke(); });
  cell('white', 16, 16, w => { x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 16); });
  cell('streak', 32, 128, (w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(16, 64, 9, 62, 0, 0, 7); x.fill(); });
  cell('star', 96, 96, w => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 45, a = i * .628 - 1.57; x.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } x.fill(); });
  cell('puff', 128, 128, w => { x.fillStyle = '#fff'; for (const [a, b, r] of [[64, 64, 36], [38, 58, 24], [88, 54, 26], [54, 88, 24], [82, 86, 22], [64, 38, 24]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } });
  cell('chev', 96, 96, w => { x.strokeStyle = '#fff'; x.lineWidth = 20; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(18, 62); x.lineTo(48, 30); x.lineTo(78, 62); x.stroke(); });
  const O = '#22304a';
  const ic = (n, f) => cell(n, 128, 128, () => { x.lineJoin = x.lineCap = 'round'; x.strokeStyle = O; x.lineWidth = 9; f(); });
  const fs = () => { x.stroke(); x.fill(); };
  ic('iotter', () => { x.fillStyle = '#7a4a2c'; for (const s of [20, 108]) { x.beginPath(); x.arc(s, 46, 10, 0, 7); fs(); } x.fillStyle = '#a06a42'; x.beginPath(); x.ellipse(64, 64, 50, 40, 0, 0, 7); fs(); x.fillStyle = '#fbe7c6'; x.beginPath(); x.ellipse(47, 80, 24, 17, 0, 0, 7); x.ellipse(81, 80, 24, 17, 0, 0, 7); x.fill(); x.fillStyle = O; for (const s of [42, 86]) { x.beginPath(); x.arc(s, 54, 7, 0, 7); x.fill(); } x.beginPath(); x.ellipse(64, 68, 13, 9, 0, 0, 7); x.fill(); x.lineWidth = 4; for (const s of [-1, 1]) for (const d of [-5, 4]) { x.beginPath(); x.moveTo(64 + s * 30, 80 + d * .5); x.lineTo(64 + s * 56, 80 + d * 2.2); x.stroke(); } });
  ic('ilock', () => { x.lineWidth = 26; x.strokeStyle = O; x.beginPath(); x.arc(64, 48, 25, Math.PI, 0); x.moveTo(39, 48); x.lineTo(39, 66); x.moveTo(89, 48); x.lineTo(89, 66); x.stroke(); x.lineWidth = 12; x.strokeStyle = '#e4ebf5'; x.stroke(); x.strokeStyle = O; x.lineWidth = 7; x.fillStyle = '#ffc928'; x.beginPath(); x.rect(22, 58, 84, 58); fs(); x.fillStyle = O; x.beginPath(); x.arc(64, 80, 10, 0, 7); x.rect(59, 82, 10, 20); x.fill(); });
  ic('irate', () => { x.fillStyle = '#ffd23c'; x.beginPath(); x.moveTo(74, 10); x.lineTo(30, 72); x.lineTo(58, 72); x.lineTo(48, 118); x.lineTo(98, 50); x.lineTo(68, 50); x.closePath(); fs(); });
  ic('isauce', () => { x.fillStyle = '#ff5a1f'; x.beginPath(); x.moveTo(64, 8); x.bezierCurveTo(74, 40, 108, 52, 102, 86); x.bezierCurveTo(98, 112, 80, 120, 64, 120); x.bezierCurveTo(44, 120, 24, 108, 26, 82); x.bezierCurveTo(28, 62, 44, 60, 44, 40); x.bezierCurveTo(56, 44, 66, 30, 64, 8); fs(); x.fillStyle = '#ffd23c'; x.beginPath(); x.ellipse(64, 94, 17, 20, 0, 0, 7); x.fill(); });
  ic('ifish', () => { x.fillStyle = '#2fbdf5'; x.beginPath(); x.moveTo(30, 64); x.lineTo(8, 40); x.lineTo(8, 88); x.closePath(); fs(); x.beginPath(); x.ellipse(70, 64, 46, 29, 0, 0, 7); fs(); x.fillStyle = '#e6faff'; x.beginPath(); x.ellipse(68, 76, 32, 11, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(94, 56, 9, 0, 7); x.fill(); x.fillStyle = O; x.beginPath(); x.arc(96, 56, 5, 0, 7); x.fill(); });
  ic('icoin', () => { x.fillStyle = '#ffc928'; x.beginPath(); x.arc(64, 64, 50, 0, 7); fs(); x.strokeStyle = '#e39a12'; x.lineWidth = 7; x.beginPath(); x.arc(64, 64, 34, 0, 7); x.stroke(); x.fillStyle = '#fff3c0'; x.beginPath(); x.ellipse(50, 46, 9, 14, .7, 0, 7); x.fill(); });
  ic('iboom', () => { x.fillStyle = '#ffd23c'; x.beginPath(); for (let i = 0; i < 18; i++) { const r = i % 2 ? 32 : 54, a = i * .349; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.closePath(); fs(); });
  const S = 88; x.font = S + 'px Lilita, "Arial Black", sans-serif';
  for (const g of '0123456789+-×%.,!?KM/ABCDEFGHIJKLMNOPQRSTUVWXYZ') { x.font = S + 'px Lilita, "Arial Black", sans-serif'; const m = x.measureText(g).width, w = Math.ceil(m + 22); cell('g' + g, w, 114, () => { x.font = S + 'px Lilita, "Arial Black", sans-serif'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.strokeStyle = O; x.lineWidth = 17; x.strokeText(g, 11, 86); x.fillStyle = '#fff'; x.fillText(g, 11, 84); }, [m / S, w / S]); }
  GLR.uploadAtlas();
}
