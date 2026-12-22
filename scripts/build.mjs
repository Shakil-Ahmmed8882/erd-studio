import { mkdir, copyFile, rm } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'dist');
await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, 'assets'), { recursive: true });
await Promise.all([
  copyFile(path.join(root, 'src/index.html'), path.join(out, 'index.html')),
  copyFile(path.join(root, 'src/style.css'), path.join(out, 'style.css')),
]);
await build({
  absWorkingDir: root,
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'esm',
  splitting: true,
  outdir: 'dist/assets',
  minify: true,
  target: 'es2022',
  logLevel: 'info',
});
