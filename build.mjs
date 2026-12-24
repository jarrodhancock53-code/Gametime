// node build.mjs  ->  index.html (one file, no network requests)
import fs from 'fs';
const r = f => fs.readFileSync(new URL('src/' + f, import.meta.url), 'utf8');
const url = fs.existsSync(new URL('share-url.txt', import.meta.url)) ? fs.readFileSync(new URL('share-url.txt', import.meta.url), 'utf8').trim() : '';
const js = ['config', 'sim', 'code', 'gl', 'models', 'audio', 'view', 'platform', 'dock', 'ui'].map(f => `// ===== ${f}.js =====\n` + r(f + '.js')).join('\n').replace("shareUrl: ''", `shareUrl: '${url}'`);
if (js.includes('</script')) throw new Error('script would close early');
const font = fs.readFileSync(new URL('src/lilita-one.woff2', import.meta.url)).toString('base64');
const html = r('shell.html').replace('/*FONT*/', () => `@font-face{font-family:Lilita;src:url(data:font/woff2;base64,${font}) format("woff2");font-display:block}`).replace('/*CSS*/', () => r('style.css')).replace('/*JS*/', () => `(() => {\n'use strict';\n${js}\n})();`);
fs.writeFileSync(new URL('index.html', import.meta.url), html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
