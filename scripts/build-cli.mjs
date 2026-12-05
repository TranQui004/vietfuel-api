import { chmodSync, copyFileSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const pkgDir = path.join(rootDir, 'packages', 'vietfuel');
const outFile = path.join(pkgDir, 'bin', 'vietfuel.mjs');

mkdirSync(path.dirname(outFile), { recursive: true });

await build({
  entryPoints: [path.join(rootDir, 'cli', 'index.ts')],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  minifySyntax: true,
  minifyWhitespace: true,
  legalComments: 'none',
});

try {
  chmodSync(outFile, 0o755);
} catch {
  // chmod is a no-op on Windows
}

copyFileSync(path.join(rootDir, 'LICENSE'), path.join(pkgDir, 'LICENSE'));

const sizeKb = (statSync(outFile).size / 1024).toFixed(1);
console.log(`Built ${path.relative(rootDir, outFile)} (${sizeKb} KB)`);
