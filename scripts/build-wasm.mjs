import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(root, 'packages', 'tree-sitter-asciimath');
const result = spawnSync('bash', ['bindings/wasm/build.sh'], {
  cwd: packageRoot,
  env: {
    ...process.env,
    WASM_OUT: process.env.WASM_OUT ?? path.join(root, 'vendor', 'rust-wasm'),
  },
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exit(result.status ?? 1);
