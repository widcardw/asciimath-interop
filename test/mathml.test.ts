import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { AsciiMathConversionError, type AsciiMath, createAsciiMath } from '../src/index.js';

interface CorpusCase {
  readonly input: string;
  readonly expected: string;
}

const MATHML_OPEN = '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">';

let am: AsciiMath;
test.before(async () => {
  am = await createAsciiMath();
});

test('produces representative Presentation MathML structures', () => {
  assert.equal(am.toMathML('x^2'), `${MATHML_OPEN}<msup><mi>x</mi><mn>2</mn></msup></math>`);
  assert.equal(
    am.toMathML('sqrt x^3'),
    `${MATHML_OPEN}<msqrt><msup><mi>x</mi><mn>3</mn></msup></msqrt></math>`,
  );
  assert.equal(
    am.toMathML('root 4 x^5'),
    `${MATHML_OPEN}<mroot><msup><mi>x</mi><mn>5</mn></msup><mn>4</mn></mroot></math>`,
  );
  assert.equal(am.toMathML('a/b'), `${MATHML_OPEN}<mfrac><mi>a</mi><mi>b</mi></mfrac></math>`);
  assert.match(am.toMathML('[[1,2],[3,4]]'), /<mtable[^>]*>.*<mtr><mtd>/);
  assert.match(am.toMathML('color(red)(x)'), /<mrow style="color:#FF0000;"><mi>x<\/mi><\/mrow>/);
  assert.equal(am.toMathML('tex"\\LaTeX"'), `${MATHML_OPEN}<mtext>LaTeX</mtext></math>`);
});

test('converts all 166 upstream LaTeX cases to MathML', () => {
  const cases = load(
    readFileSync(
      path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        '../packages/tree-sitter-asciimath/bindings/test_cases/common_cases.yml',
      ),
      'utf8',
    ),
  ) as CorpusCase[];
  const failures: string[] = [];

  for (const item of cases) {
    const result = am.tryToMathML(item.input);
    if (
      result.mathml === null ||
      !result.mathml.startsWith(MATHML_OPEN) ||
      !result.mathml.endsWith('</math>')
    ) {
      failures.push(`${item.input} => ${result.diagnostics[0]?.message ?? 'invalid output'}`);
    }
  }

  assert.equal(cases.length, 166);
  assert.deepEqual(failures, []);
});

test('MathML failures are structured and do not poison later conversions', () => {
  const invalid = am.tryToMathML('|[a,b]');
  assert.equal(invalid.mathml, null);
  assert.equal(invalid.diagnostics[0]?.code, 'conversion-error');
  assert.match(invalid.diagnostics[0]?.message ?? '', /syntax errors/);

  assert.equal(am.toMathML('x^2'), `${MATHML_OPEN}<msup><mi>x</mi><mn>2</mn></msup></math>`);
  assert.throws(
    () => am.toMathML('x^'),
    (error: unknown) =>
      error instanceof AsciiMathConversionError && error.result.diagnostics.length === 1,
  );
});
