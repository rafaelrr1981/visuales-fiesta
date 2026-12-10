// Visuales 2 · Pixel FX: rehace pfxfiles.js (lo que el service worker guarda para usar Pixel FX sin conexión)
// y comprueba que pfxcat.js nombra cada efecto de lib/pixelfx/src/fx una sola vez. Uso: cd v2 && node tools/pfx-files.mjs
import { readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const V2 = new URL('..', import.meta.url).pathname, SRC = join(V2, 'lib/pixelfx/src'), files = [], ids = [];
const walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.js')) files.push('./' + relative(V2, p)); } };
walk(SRC); const list = files.filter(f => !f.endsWith('src/fx/index.js')).sort();
for (const f of list) { const m = f.match(/src\/fx\/([a-z]+)\/([a-z0-9-]+)\.js$/); if (m && m[2] !== '_lib') ids.push(m[1] + '/' + m[2]); }
writeFileSync(join(V2, 'pfxfiles.js'), '// Lista generada: los archivos de pixelfx que el service worker guarda para que Pixel FX funcione sin conexión.\nself.PFX_FILES = ' + JSON.stringify(list) + ';\n');
const { PFX_ALL } = await import(join(V2, 'pfxcat.js'));
const miss = ids.filter(i => !PFX_ALL.includes(i)), extra = PFX_ALL.filter(i => !ids.includes(i));
console.log(`${list.length} archivos, ${ids.length} efectos.` + (miss.length ? ' Sin nombre en pfxcat.js: ' + miss.join(', ') : '') + (extra.length ? ' En pfxcat.js pero no existen: ' + extra.join(', ') : ''));
