import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { createAsciiMath } from '../src/index.js';

interface CorpusCase {
  readonly input: string;
  readonly expected: string;
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(
  path.join(root, 'test/fixtures/upstream/common_cases.yml'),
  'utf8',
);
const cases = load(source) as CorpusCase[];
const am = await createAsciiMath();

let exact = 0;
let convertedDifferently = 0;
const differences: Array<{ input: string; expected: string; actual: string }> = [];
const unsupported = new Map<string, number>();
for (const item of cases) {
  const result = am.parse(item.input);
  if (result.latex === item.expected) exact++;
  else if (result.latex !== null) {
    convertedDifferently++;
    differences.push({ input: item.input, expected: item.expected, actual: result.latex });
  }
  else {
    const code = result.diagnostics[0]?.code ?? 'unknown';
    unsupported.set(code, (unsupported.get(code) ?? 0) + 1);
  }
}

console.log(`Upstream common cases: ${cases.length}`);
console.log(`Exact legacy LaTeX matches: ${exact}`);
console.log(`Converted with a different LaTeX normal form: ${convertedDifferently}`);
for (const [code, count] of [...unsupported].sort()) {
  console.log(`${code}: ${count}`);
}
if (process.argv.includes('--diff')) {
  for (const difference of differences) {
    console.log('\ninput:', JSON.stringify(difference.input));
    console.log('  old:', JSON.stringify(difference.expected));
    console.log('  new:', JSON.stringify(difference.actual));
  }
}
