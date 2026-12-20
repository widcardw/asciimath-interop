import { build } from 'esbuild';
import { chmodSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = path.join(projectRoot, 'demo', 'assets');
rmSync(assets, { recursive: true, force: true });
mkdirSync(assets, { recursive: true });
chmodSync(path.join(projectRoot, 'dist', 'cli.js'), 0o755);

await build({
  entryPoints: [path.join(projectRoot, 'demo', 'main.ts')],
  outfile: path.join(assets, 'demo.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  sourcemap: true,
  logLevel: 'info',
});

copyFileSync(
  path.join(projectRoot, 'vendor', 'rust-wasm', 'asciimath_bg.wasm'),
  path.join(assets, 'asciimath_bg.wasm'),
);
