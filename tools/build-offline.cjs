// Genera narrys-mod-offline.html: un solo archivo con el juego completo (JS, CSS, imágenes y audios incrustados).
// Uso: NODE_PATH=<carpeta con esbuild y three@0.160.0> node tools/build-offline.cjs
const fs = require('fs'), path = require('path');
const esbuild = require('esbuild');
const root = path.resolve(__dirname, '..');
const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', mp4: 'video/mp4', ogg: 'audio/ogg', wav: 'audio/wav', svg: 'image/svg+xml', json: 'application/json', webm: 'video/webm' };
const assets = {};
(function walk(dir) {
  for (const f of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = dir + '/' + f.name;
    if (f.isDirectory()) walk(rel);
    else { const ext = f.name.split('.').pop().toLowerCase(); if (mime[ext]) assets[rel] = `data:${mime[ext]};base64,` + fs.readFileSync(path.join(root, rel)).toString('base64'); }
  }
})('assets'); try { (function walk2(dir) { for (const f of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) { const rel = dir + '/' + f.name; if (f.isDirectory()) walk2(rel); else { const ext = f.name.split('.').pop().toLowerCase(); if (mime[ext]) assets[rel] = `data:${mime[ext]};base64,` + fs.readFileSync(path.join(root, rel)).toString('base64'); } } })('images'); } catch { /* sin carpeta */ }

const js = esbuild.buildSync({ entryPoints: [path.join(root, 'js/main.js')], bundle: true, minify: true, format: 'iife', write: false, nodePaths: (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean), target: 'es2020', legalComments: 'none' }).outputFiles[0].text;
let css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const inl = s => s.replace(/(["'(])((?:\.\/)?(?:assets|images)\/[^"')?#\s]+)(\?[^"')\s]*)?(["')])/g, (m, a, p, q, b) => { p = p.replace(/^\.\//, ''); return assets[p] ? a + assets[p] + b : m; });
css = inl(css); html = inl(html).replace(/<a id="btnOffline"[^>]*>[^<]*<\/a>\s*/, '');
const patch = `(()=>{const A=window.__A,base=location.href.replace(/[^/]*$/,'');
const R=u=>{if(typeof u!=='string'&&!(u&&u.href))return u;let s=String(u).split('#')[0].split('?')[0];if(s.indexOf(base)===0)s=s.slice(base.length);s=s.replace(/^\\.\\//,'');return A[s]||u};
const F=window.fetch;window.fetch=function(u,o){return F.call(this,R(u),o)};
for(const C of [HTMLMediaElement,HTMLImageElement,HTMLSourceElement]){const d=Object.getOwnPropertyDescriptor(C.prototype,'src');if(d&&d.set)Object.defineProperty(C.prototype,'src',{get:d.get,set(v){d.set.call(this,R(v))},configurable:true})}
const NA=window.Audio;window.Audio=function(u){const a=new NA();if(u!==undefined)a.src=R(u);return a};window.Audio.prototype=NA.prototype;
const SA=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){return SA.call(this,n,(n==='src'||n==='href')&&typeof v==='string'?R(v):v)}})();`;
// quita importmap y el script de módulo, mete todo en línea
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace(/<link rel="stylesheet" href="css\/style\.css">/, () => `<style>${css}</style>`)
  .replace(/<script type="module" src="js\/main\.js"><\/script>/, () => `<script>window.__A=${JSON.stringify(assets)};${patch}</script><script>${js.replace(/<\/script/gi, '<\\/script')}</script>`);
const out = path.join(root, 'narrys-mod-offline.html');
fs.writeFileSync(out, html);
console.log('OK', (fs.statSync(out).size / 1048576).toFixed(1) + ' MB,', Object.keys(assets).length, 'archivos incrustados');
