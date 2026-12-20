import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const relative of ['dist', 'demo/assets']) {
  rmSync(path.join(root, relative), { recursive: true, force: true });
}
