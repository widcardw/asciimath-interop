/**
 * Initial symbol dictionary.
 *
 * This is deliberately small for the first slice. The full grammar's
 * symbols-config.json remains the upstream source for extending it.
 */
const GREEK_TEX = {
  alpha: '\\alpha',
  beta: '\\beta',
  gamma: '\\gamma',
  delta: '\\delta',
  epsilon: '\\epsilon',
  varepsilon: '\\varepsilon',
  zeta: '\\zeta',
  eta: '\\eta',
  theta: '\\theta',
  iota: '\\iota',
  kappa: '\\kappa',
  lambda: '\\lambda',
  mu: '\\mu',
  nu: '\\nu',
  xi: '\\xi',
  omicron: '\\omicron',
  pi: '\\pi',
  rho: '\\rho',
  sigma: '\\sigma',
  tau: '\\tau',
  upsilon: '\\upsilon',
  phi: '\\phi',
  varphi: '\\varphi',
  chi: '\\chi',
  psi: '\\psi',
  omega: '\\omega',
} as const;

export type GreekLetter = keyof typeof GREEK_TEX;

export function greekToMathJson(letter: GreekLetter): string {
  // In MathJSON, "Pi" is the mathematical constant. The other lower-case
  // Greek names are left as symbols for this initial slice.
  return letter === 'pi' ? 'Pi' : letter;
}

const SYMBOL_TEX: Readonly<Record<string, string>> = {
  ...GREEK_TEX,
  Pi: '\\pi',
};

export function symbolToLatex(symbol: string): string {
  return SYMBOL_TEX[symbol] ?? symbol;
}

export function isGreekLetter(value: string): value is GreekLetter {
  return Object.hasOwn(GREEK_TEX, value);
}
