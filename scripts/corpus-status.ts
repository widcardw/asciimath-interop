import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { createAsciiMath } from '../src/index.js';
import { createMathJsonConverter } from '../src/mathjson.js';

interface CorpusCase {
  readonly input: string;
  readonly expected: string;
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(
  path.join(root, 'packages/tree-sitter-asciimath/bindings/test_cases/common_cases.yml'),
  'utf8',
);
const cases = load(source) as CorpusCase[];
const am = await createAsciiMath();

let exact = 0;
const failures: Array<{ input: string; expected: string; actual: string | null }> = [];
for (const item of cases) {
  const result = am.tryToLatex(item.input);
  if (result.latex === item.expected) exact++;
  else failures.push({ input: item.input, expected: item.expected, actual: result.latex });
}

console.log(`Upstream common cases: ${cases.length}`);
console.log(`Exact legacy LaTeX matches: ${exact}`);
if (failures.length > 0 || process.argv.includes('--diff')) {
  for (const failure of failures) {
    console.log('\ninput:', JSON.stringify(failure.input));
    console.log('  expected:', JSON.stringify(failure.expected));
    console.log('  actual  :', JSON.stringify(failure.actual));
  }
}

const converter = await createMathJsonConverter();
const mathJsonCount = cases.filter(
  (item) => converter.tryToMathJSON(item.input).mathJson !== null,
).length;
console.log(`Optional MathJSON lowering currently covers: ${mathJsonCount}`);
