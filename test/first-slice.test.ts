import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AsciiMathConversionError,
  createAsciiMath,
  type AsciiMath,
  type MathJsonExpression,
} from '../src/index.js';

let am: AsciiMath;
test.before(async () => {
  am = await createAsciiMath();
});

const supported: Array<{
  input: string;
  latex: string;
  mathJson: MathJsonExpression;
}> = [
  { input: 'x^2', latex: 'x^{2}', mathJson: ['Power', 'x', 2] },
  { input: 'a/b', latex: '\\frac{a}{b}', mathJson: ['Divide', 'a', 'b'] },
  { input: 'sqrt x', latex: '\\sqrt{x}', mathJson: ['Sqrt', 'x'] },
  { input: 'pi', latex: '\\pi', mathJson: 'Pi' },
  { input: 'x_1^2', latex: 'x_{1}^{2}', mathJson: ['Power', ['Subscript', 'x', 1], 2] },
  { input: 'root(3)(x)', latex: '\\sqrt[3]{x}', mathJson: ['Root', 'x', 3] },
  {
    input: 'sqrt(x^2 + y^2)',
    latex: '\\sqrt{x^{2} + y^{2}}',
    mathJson: ['Sqrt', ['Add', ['Power', 'x', 2], ['Power', 'y', 2]]],
  },
  { input: '1+2+3', latex: '1 + 2 + 3', mathJson: ['Add', 1, 2, 3] },
];

for (const item of supported) {
  test(`converts ${item.input}`, () => {
    const result = am.parse(item.input);
    assert.deepEqual(result.diagnostics, []);
    assert.equal(result.latex, item.latex);
    assert.deepEqual(result.mathJson, item.mathJson);
    assert.equal(am.toLatex(item.input), item.latex);
    assert.deepEqual(am.toMathJSON(item.input), item.mathJson);
  });
}

test('keeps syntax failures structured instead of throwing from parse()', () => {
  const result = am.parse('x^');
  assert.equal(result.latex, null);
  assert.equal(result.mathJson, null);
  assert.equal(result.diagnostics[0]?.severity, 'error');
  assert.ok(
    result.diagnostics[0]?.code === 'syntax-error'
      || result.diagnostics[0]?.code === 'unsupported-syntax'
      || result.diagnostics[0]?.code === 'missing-expression',
  );
  assert.throws(() => am.toLatex('x^'), AsciiMathConversionError);
});

test('does not silently convert syntax outside this slice', () => {
  const result = am.parse('color(red)(x)');
  assert.equal(result.latex, null);
  assert.equal(result.mathJson, null);
  assert.equal(result.diagnostics[0]?.code, 'unsupported-syntax');
  assert.match(result.diagnostics[0]?.message ?? '', /color_expr|unaryFrozen|binary_expr/);
});

test('whitespace-only input is reported as missing an expression', () => {
  const result = am.parse('   ');
  assert.equal(result.latex, null);
  assert.equal(result.diagnostics[0]?.code, 'missing-expression');
});
