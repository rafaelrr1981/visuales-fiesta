// gh api repos/rafaelrr1981/visuales-fiesta/actions/jobs/<id>/logs | node saca.mjs datos.json: los datos en bruto de mide.mjs
import fs from 'node:fs'; import zlib from 'node:zlib'; const t = fs.readFileSync(0, 'latin1'); fs.writeFileSync(process.argv[2], zlib.brotliDecompressSync(Buffer.from([...t.matchAll(/DAT:([A-Za-z0-9+/=]+)/g)].map(m => m[1]).join(''), 'base64')));
