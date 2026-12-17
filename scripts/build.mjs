import { build } from 'esbuild';
import { cpSync, rmSync, mkdirSync } from 'node:fs';
rmSync('www', { recursive: true, force: true }); mkdirSync('www');
for (const f of ['index.html', 'style.css', 'fonts']) cpSync('src/' + f, 'www/' + f, { recursive: true });
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: 'chrome90', outfile: 'www/app.js' });
