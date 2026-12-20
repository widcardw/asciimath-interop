import { build } from 'esbuild';
import { chmodSync, copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = path.join(projectRoot, 'demo', 'assets');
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
  path.join(projectRoot, 'node_modules', 'web-tree-sitter', 'web-tree-sitter.wasm'),
  path.join(assets, 'web-tree-sitter.wasm'),
);
copyFileSync(
  path.join(projectRoot, 'vendor', 'tree-sitter-asciimath', 'tree-sitter-asciimath.wasm'),
  path.join(assets, 'tree-sitter-asciimath.wasm'),
);
