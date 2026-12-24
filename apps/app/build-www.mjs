// Arma www/ para las apps: copia la web (apps/web) y le agrega el puente con el teléfono (src/native.js).
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url)), www = join(here, 'www');
rmSync(www, { recursive: true, force: true });
cpSync(join(here, '..', 'web'), www, { recursive: true });
await build({ entryPoints: [join(here, 'src/native.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: join(www, 'js/native.js') });

const index = join(www, 'index.html'), html = readFileSync(index, 'utf8'), main = '<script type="module" src="js/main.js"></script>';
if (!html.includes(main)) throw new Error('index.html changed: cannot find the main script');
writeFileSync(index, html.replace(main, `<script src="js/native.js"></script>\n${main}`));
console.log('www listo:', www);
