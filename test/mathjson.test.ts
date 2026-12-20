import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import {
  AsciiMathConversionError,
  createAsciiMath,
} from '../src/index.js';
import {
  createMathJsonConverter,
  type MathJsonConverter,
} from '../src/mathjson.js';
import type { MathJsonExpression } from '../src/math-json.js';

interface CorpusCase {
  readonly input: string;
  readonly expected: string;
}

let converter: MathJsonConverter;
test.before(async () => {
  converter = await createMathJsonConverter();
});

const supported: Array<{ input: string; mathJson: MathJsonExpression }> = [
  { input: 'x^2', mathJson: ['Power', 'x', 2] },
  { input: 'a/b', mathJson: ['Divide', 'a', 'b'] },
  { input: 'sqrt x', mathJson: ['Sqrt', 'x'] },
  { input: 'pi', mathJson: 'Pi' },
  { input: 'x_1^2', mathJson: ['Power', ['Subscript', 'x', 1], 2] },
  { input: 'root(3)(x)', mathJson: ['Root', 'x', 3] },
  {
    input: 'sqrt(x^2 + y^2)',
    mathJson: ['Sqrt', ['Add', ['Power', 'x', 2], ['Power', 'y', 2]]],
  },
  { input: '1+2+3', mathJson: ['Add', 1, 2, 3] },
];

for (const item of supported) {
  test(`optional MathJSON lowering: ${item.input}`, () => {
    const result = converter.tryToMathJSON(item.input);
    assert.deepEqual(result.diagnostics, []);
    assert.deepEqual(result.mathJson, item.mathJson);
    assert.deepEqual(converter.toMathJSON(item.input), item.mathJson);
  });
}

test('the MathJSON slice is explicitly smaller than the Rust LaTeX path', async () => {
  const am = await createAsciiMath();
  assert.equal(
    am.toLatex('[[1,2],[3,4]]'),
    '\\left[\\begin{array}{cc} 1 & 2 \\\\ 3 & 4 \\end{array}\\right]',
  );
  const mathJsonResult = converter.tryToMathJSON('[[1,2],[3,4]]');
  assert.equal(mathJsonResult.mathJson, null);
  assert.equal(mathJsonResult.diagnostics[0]?.code, 'unsupported-syntax');
});

test('MathJSON output is not a gate for the primary LaTeX conversion', () => {
  const corpus = load(
    readFileSync(
      path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        '../packages/tree-sitter-asciimath/bindings/test_cases/common_cases.yml',
      ),
      'utf8',
    ),
  ) as CorpusCase[];
  const lowerable = corpus.filter((item) => converter.tryToMathJSON(item.input).mathJson !== null);
  assert.ok(lowerable.length > 0 && lowerable.length < corpus.length);
});

test('unsupported MathJSON input has structured diagnostics', () => {
  const result = converter.tryToMathJSON('color(red)(x)');
  assert.equal(result.mathJson, null);
  assert.equal(result.diagnostics[0]?.code, 'unsupported-syntax');
  assert.throws(() => converter.toMathJSON('color(red)(x)'), AsciiMathConversionError);
});

test('whitespace-only MathJSON input reports a missing expression', () => {
  const result = converter.tryToMathJSON('   ');
  assert.equal(result.mathJson, null);
  assert.equal(result.diagnostics[0]?.code, 'missing-expression');
});
