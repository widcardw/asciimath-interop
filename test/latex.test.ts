import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { AsciiMathConversionError, createAsciiMath, type AsciiMath } from '../src/index.js';

interface CorpusCase {
  readonly input: string;
  readonly expected: string;
}

let am: AsciiMath;
test.before(async () => {
  am = await createAsciiMath();
});

test('matches all 166 upstream LaTeX conversion cases', () => {
  const source = readFileSync(
    path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '../packages/tree-sitter-asciimath/bindings/test_cases/common_cases.yml',
    ),
    'utf8',
  );
  const cases = load(source) as CorpusCase[];
  const failures: Array<{ input: string; expected: string; actual: string | null }> = [];

  for (const item of cases) {
    const result = am.tryToLatex(item.input);
    if (result.latex !== item.expected) {
      failures.push({ input: item.input, expected: item.expected, actual: result.latex });
    }
  }

  assert.equal(cases.length, 166);
  assert.deepEqual(failures, []);
});

test('Rust conversion covers syntax beyond the primary conversion corpus', () => {
  assert.equal(
    am.toLatex('[[1,2],[3,4]]'),
    '\\left[\\begin{array}{cc} 1 & 2 \\\\ 3 & 4 \\end{array}\\right]',
  );
  assert.equal(am.toLatex('color(red)(x)'), '{\\color{red}x}');
  assert.equal(
    am.toLatex('sum_(n=1)^(+oo) 1/n^2 = pi^2/6'),
    '\\sum_{n = 1}^{+ \\infty} \\frac{1}{n^{2}} = \\frac{\\pi^{2}}{6}',
  );
});

test('keeps Rust conversion failures structured in tryToLatex()', () => {
  const result = am.tryToLatex('x^');
  assert.equal(result.latex, null);
  assert.equal(result.diagnostics[0]?.code, 'conversion-error');
  assert.match(result.diagnostics[0]?.message ?? '', /syntax errors/);
  assert.throws(
    () => am.toLatex('x^'),
    (error: unknown) => {
      return (
        error instanceof AsciiMathConversionError &&
        error.result.latex === null &&
        error.result.diagnostics.length === 1
      );
    },
  );
});

test('an incomplete determinant is a normal error and the converter stays usable', () => {
  for (const input of ['|[a,b]', '|[a,b]|']) {
    const result = am.tryToLatex(input);
    assert.equal(result.latex, null);
    assert.equal(result.diagnostics[0]?.code, 'conversion-error');
    assert.doesNotMatch(result.diagnostics[0]?.message ?? '', /unreachable/);
  }

  assert.equal(am.toLatex('x^2'), 'x^{2}');
  assert.equal(
    am.toLatex('|[a,b], [c,d]|'),
    '\\left|\\begin{array}{cc} a & b \\\\ c & d \\end{array}\\right|',
  );
});
