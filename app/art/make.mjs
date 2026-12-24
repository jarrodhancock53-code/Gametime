// Draws the icon and splash for both apps. PPTR=<folder with puppeteer-core> node art/make.mjs
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), app = path.join(here, '..'), pp = createRequire(process.env.PPTR + '/x.js')('puppeteer-core');
const O = '#22304a', font = fs.readFileSync(path.join(app, '../src/lilita-one.woff2')).toString('base64');
const rays = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, b = a + Math.PI / 12, R = 900, p = t => (512 + Math.cos(t) * R).toFixed(1) + ' ' + (560 + Math.sin(t) * R).toFixed(1); return `<path d="M512 560L${p(a)}L${p(b)}Z"/>`; }).join('');
const bg = `<defs><radialGradient id="g" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#62d0ff"/><stop offset="1" stop-color="#1786ee"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#g)"/><g fill="#fff" opacity=".13">${rays}</g>`;
// an otter in a sailor hat, holding a bowl of chowder, with two harpoons behind
const otter = `<g stroke="${O}" stroke-width="22" stroke-linejoin="round" stroke-linecap="round">
<g transform="translate(512 500)">${[-1, 1].map(s => `<g transform="scale(${s} 1) rotate(38)"><path d="M0 330V-420" stroke-width="58"/><path d="M0 330V-420" stroke="#f5a524" stroke-width="20"/><path d="M0-540L62-400L18-412V-370H-18V-412L-62-400Z" fill="#e8f0fb"/></g>`).join('')}</g>
<circle cx="268" cy="430" r="58" fill="#7a4a2c"/><circle cx="756" cy="430" r="58" fill="#7a4a2c"/>
<ellipse cx="512" cy="500" rx="282" ry="240" fill="#a86d43"/>
<g stroke="none"><ellipse cx="418" cy="600" rx="132" ry="98" fill="#fbe7c6"/><ellipse cx="606" cy="600" rx="132" ry="98" fill="#fbe7c6"/><ellipse cx="512" cy="600" rx="90" ry="80" fill="#fbe7c6"/>
<circle cx="392" cy="470" r="44" fill="${O}"/><circle cx="632" cy="470" r="44" fill="${O}"/><circle cx="408" cy="454" r="15" fill="#fff"/><circle cx="648" cy="454" r="15" fill="#fff"/></g>
<path d="M440 632q72 74 144 0" fill="#e5484d"/><ellipse cx="512" cy="552" rx="62" ry="44" fill="${O}" stroke="none"/>
<path d="M352 610l-120-22M352 640l-112 30M672 610l120-22M672 640l112 30" stroke-width="13"/>
<path d="M330 330Q330 190 512 190T694 330Z" fill="#fff"/><path d="M286 300Q512 390 738 300L726 372Q512 452 298 372Z" fill="#fff"/><path d="M420 366q92 22 184 0" stroke="#1f9cf0" stroke-width="20"/>
<path d="M232 724H792Q784 920 512 920T232 724Z" fill="#f0483e"/><ellipse cx="512" cy="724" rx="284" ry="60" fill="#ffd98a"/>
<g stroke-width="12"><circle cx="420" cy="722" r="24" fill="#ff8a3c"/><rect x="560" y="700" width="50" height="40" rx="8" fill="#fff7e6"/><path d="M478 712l52 22" stroke="#4caf50" stroke-width="18"/></g>
<circle cx="250" cy="770" r="54" fill="#a86d43"/><circle cx="774" cy="770" r="54" fill="#a86d43"/></g>`;
const svg = (body, w = 1024, h = 1024, vb = '0 0 1024 1024') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>`;
const b = await pp.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] }), g = await b.newPage();
const shot = async (file, w, h, html, clear) => { fs.mkdirSync(path.dirname(file), { recursive: true }); await g.setViewport({ width: w, height: h }); await g.setContent(`<style>@font-face{font-family:L;src:url(data:font/woff2;base64,${font})}*{margin:0}body{width:${w}px;height:${h}px;overflow:hidden;position:relative}svg{display:block}</style>${html}`); await g.evaluate(() => document.fonts.ready); await g.screenshot({ path: file, omitBackground: !!clear }); };
const icon = s => svg(bg + `<g transform="translate(51 64) scale(.9)">${otter}</g>`, s, s);
await shot(app + '/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', 1024, 1024, icon(1024));
const splash = s => `<div style="width:${s}px;height:${s}px;background:#2e9ef7;display:grid;place-items:center">${svg(otter, s * .2, s * .2)}</div>`;
await shot(app + '/ios/App/App/Assets.xcassets/Splash.imageset/splash.png', 2048, 2048, splash(2048));
const res = app + '/android/app/src/main/res/';
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  await shot(`${res}mipmap-${d}/ic_launcher.png`, 48 * k, 48 * k, `<div style="border-radius:22%;overflow:hidden">${icon(48 * k)}</div>`, true);
  await shot(`${res}mipmap-${d}/ic_launcher_round.png`, 48 * k, 48 * k, `<div style="border-radius:50%;overflow:hidden">${icon(48 * k)}</div>`, true);
  // adaptive icon: only the middle 66 of 108 units is always visible
  await shot(`${res}mipmap-${d}/ic_launcher_foreground.png`, 108 * k, 108 * k, svg(otter, 108 * k, 108 * k, '-306 -270 1636 1636'), true);
}
await shot(app + '/store/icon-512.png', 512, 512, icon(512));
await shot(app + '/store/feature-1024x500.png', 1024, 500, `<div style="position:absolute;inset:0">${svg(bg, 1024, 1024)}</div><div style="position:absolute;left:30px;top:22px">${svg(otter, 460, 460)}</div><div style="position:absolute;left:500px;top:120px;font:128px/1 L;color:#fff;-webkit-text-stroke:20px ${O};paint-order:stroke fill">Holy<br>Chowder</div>`);
await b.close();
