// node build.mjs        ->  index.html and privacy.html (one file each, no network requests)
// node build.mjs --app  ->  app/www/index.html, the same game without ads or a shop, for the Android and iPhone apps
import fs from 'fs';
const at = f => new URL(f, import.meta.url), r = f => fs.readFileSync(at('src/' + f), 'utf8'), app = process.argv.includes('--app');
const url = fs.existsSync(at('share-url.txt')) ? fs.readFileSync(at('share-url.txt'), 'utf8').trim() : '', privacy = r('privacy.txt').trim();
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('build: missing ' + a); return s.replace(a, () => b); };
let js = ['config', 'sim', 'code', 'gl', 'models', 'audio', 'view', 'platform', 'dock', 'ui'].map(f => `// ===== ${f}.js =====\n` + r(f + '.js')).join('\n');
js = app ? put(put(js, 'app: false,', 'app: true,'), "privacy: ''", 'privacy: ' + JSON.stringify(privacy)) : put(js, "shareUrl: ''", `shareUrl: '${url}'`);
if (js.includes('</script')) throw new Error('script would close early');
const font = fs.readFileSync(at('src/lilita-one.woff2')).toString('base64');
let html = put(put(put(r('shell.html'), '/*FONT*/', `@font-face{font-family:Lilita;src:url(data:font/woff2;base64,${font}) format("woff2");font-display:block}`), '/*CSS*/', r('style.css')), '/*JS*/', `(() => {\n'use strict';\n${js}\n})();`);
if (app) { html = html.replace(/<meta name="claude:search"[^>]*>\n/, ''); fs.mkdirSync(at('app/www'), { recursive: true }); fs.writeFileSync(at('app/www/index.html'), html); }
else { fs.writeFileSync(at('index.html'), html);
  const body = privacy.split('\n').map(l => l.startsWith('# ') ? `<h2>${l.slice(2)}</h2>` : `<p>${l}</p>`).join('\n');
  fs.writeFileSync(at('privacy.html'), `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Holy Chowder: Privacy policy</title><style>body{font:17px/1.55 system-ui,sans-serif;max-width:640px;margin:0 auto;padding:24px 18px 60px;color:#22304a;background:#fff7e6}h1{font-size:28px}h2{font-size:20px;margin:28px 0 4px}p{margin:6px 0}</style></head><body><h1>Holy Chowder: Privacy policy</h1>\n${body}\n</body></html>\n`); }
console.log(app ? 'app/www/index.html' : 'index.html', (html.length / 1024).toFixed(0) + ' KB');
