import type { MathJsonExpression } from './math-json.js';
import { symbolToLatex } from './symbols.js';

interface Rendered {
  readonly text: string;
  readonly precedence: number;
}

const PRECEDENCE = {
  relation: 0,
  additive: 1,
  multiplicative: 2,
  unary: 3,
  power: 4,
  script: 5,
  atom: 6,
} as const;

function wrap(text: string): string {
  return `\\left(${text}\\right)`;
}

function render(expression: MathJsonExpression): Rendered {
  if (typeof expression === 'number') {
    return { text: String(expression), precedence: PRECEDENCE.atom };
  }
  if (typeof expression === 'string') {
    return { text: symbolToLatex(expression), precedence: PRECEDENCE.atom };
  }
  if (!Array.isArray(expression)) {
    return {
      text: `\\text{${expression.str.replace(/[\\{}]/g, (char) => `\\${char}`)}}`,
      precedence: PRECEDENCE.atom,
    };
  }

  const [operator, ...rawOperands] = expression;
  const operands = rawOperands as MathJsonExpression[];
  switch (operator) {
    case 'Power': {
      const [base, exponent] = operands;
      const baseRendered = render(base);
      const exponentRendered = render(exponent);
      const baseText = baseRendered.precedence < PRECEDENCE.power
        ? wrap(baseRendered.text)
        : baseRendered.text;
      return {
        text: `${baseText}^{${exponentRendered.text}}`,
        precedence: PRECEDENCE.power,
      };
    }
    case 'Subscript': {
      const [base, index] = operands;
      const baseRendered = render(base);
      const indexRendered = render(index);
      const baseText = baseRendered.precedence < PRECEDENCE.script
        ? wrap(baseRendered.text)
        : baseRendered.text;
      return {
        text: `${baseText}_{${indexRendered.text}}`,
        precedence: PRECEDENCE.script,
      };
    }
    case 'Divide': {
      const [numerator, denominator] = operands;
      return {
        text: `\\frac{${render(numerator).text}}{${render(denominator).text}}`,
        precedence: PRECEDENCE.multiplicative,
      };
    }
    case 'Sqrt': {
      const [operand] = operands;
      return {
        text: `\\sqrt{${render(operand).text}}`,
        precedence: PRECEDENCE.atom,
      };
    }
    case 'Root': {
      const [radicand, index] = operands;
      return {
        text: `\\sqrt[${render(index).text}]{${render(radicand).text}}`,
        precedence: PRECEDENCE.atom,
      };
    }
    case 'Add': {
      const parts = operands.map((operand) => {
        const child = render(operand);
        return child.precedence < PRECEDENCE.additive
          ? wrap(child.text)
          : child.text;
      });
      return {
        text: parts.join(' + '),
        precedence: PRECEDENCE.additive,
      };
    }
    case 'Subtract': {
      const [left, right] = operands;
      const leftRendered = render(left);
      const rightRendered = render(right);
      const leftText = leftRendered.precedence < PRECEDENCE.additive
        ? wrap(leftRendered.text)
        : leftRendered.text;
      const rightText = rightRendered.precedence <= PRECEDENCE.additive
        ? wrap(rightRendered.text)
        : rightRendered.text;
      return {
        text: `${leftText} - ${rightText}`,
        precedence: PRECEDENCE.additive,
      };
    }
    case 'Multiply': {
      const parts = operands.map((operand) => {
        const child = render(operand);
        return child.precedence < PRECEDENCE.multiplicative
          ? wrap(child.text)
          : child.text;
      });
      return {
        text: parts.join(' \\cdot '),
        precedence: PRECEDENCE.multiplicative,
      };
    }
    case 'Negate': {
      const [operand] = operands;
      const child = render(operand);
      return {
        text: `- ${child.precedence < PRECEDENCE.unary ? wrap(child.text) : child.text}`,
        precedence: PRECEDENCE.unary,
      };
    }
    case 'Equal': {
      const parts = operands.map((operand) => {
        const child = render(operand);
        return child.precedence < PRECEDENCE.relation
          ? wrap(child.text)
          : child.text;
      });
      return {
        text: parts.join(' = '),
        precedence: PRECEDENCE.relation,
      };
    }
    default:
      throw new Error(`Cannot emit LaTeX for unsupported MathJSON operator ${operator}`);
  }
}

export function emitLatex(expression: MathJsonExpression): string {
  return render(expression).text;
}
