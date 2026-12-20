import type { Node } from 'web-tree-sitter';
import type { MathJsonExpression } from './math-json.js';
import { greekToMathJson, isGreekLetter } from './symbols.js';
import type { Diagnostic, SourceSpan } from './model.js';

export class LoweringError extends Error {
  readonly code: Diagnostic['code'];
  readonly span: SourceSpan;

  constructor(code: Diagnostic['code'], message: string, node: Node | SourceSpan) {
    super(message);
    this.name = 'LoweringError';
    this.code = code;
    this.span = 'startIndex' in node ? { start: node.startIndex, end: node.endIndex } : node;
  }
}

function unsupported(node: Node, detail?: string): never {
  const label = detail ? `${node.type} (${detail})` : node.type;
  throw new LoweringError(
    'unsupported-syntax',
    `The first slice does not lower ${label} yet.`,
    node,
  );
}

/**
 * A simple_expression may be a value or a bare operator such as "+".
 * These bare operators are the flat token stream of AsciiMath; they are not
 * yet a precedence tree. lowerSequence() is responsible for that step.
 */
function asOperator(node: Node): string | null {
  if (node.type !== 'simple_expression' || node.namedChildCount !== 1) {
    return null;
  }
  const inner = node.namedChildren[0];
  if (inner.type === 'right_associative_operators') {
    const token = inner.namedChildren[0]?.type;
    if (token === 'plus') return '+';
    if (token === 'minus') return '-';
    return null;
  }
  if (inner.type === 'math_operators') {
    const text = inner.text.trim();
    if (text === '*' || text === 'cdot') return '*';
    if (text === '=' || text === 'equals') return '=';
  }
  return null;
}

function lowerGreek(node: Node): string {
  const token = node.namedChildren[0]?.type;
  if (!token || !isGreekLetter(token)) {
    unsupported(node, 'Greek symbol is not in the initial dictionary');
  }
  return greekToMathJson(token);
}

function lowerNumber(node: Node): number {
  const value = Number(node.text);
  if (!Number.isFinite(value)) unsupported(node, 'non-finite number');
  return value;
}

function lowerSimple(node: Node): MathJsonExpression {
  if (node.type !== 'simple_expression') return lowerNode(node);
  const inner = node.namedChildren[0];
  if (!inner) {
    throw new LoweringError('missing-expression', 'Empty simple expression', node);
  }
  return lowerNode(inner);
}

function lowerNode(node: Node): MathJsonExpression {
  switch (node.type) {
    case 'number_symbol':
      return lowerNumber(node);
    case 'identifier':
      return node.text;
    case 'greek_letters':
      return lowerGreek(node);
    case 'simple_expression':
      return lowerSimple(node);
    case 'bracket_expr':
      return lowerBracket(node);
    case 'unary_expr':
      return lowerUnary(node);
    case 'binary_expr':
      return lowerBinary(node);
    case 'binary_frac':
      return lowerBinaryFraction(node);
    case 'superscript':
    case 'subscript':
    case 'subscript_superscript':
      return lowerScripts(node);
    default:
      return unsupported(node);
  }
}

/**
 * Parentheses are grouping in the semantic tree. The LaTeX emitter restores
 * them when an operand's precedence requires them.
 */
function lowerBracket(node: Node): MathJsonExpression {
  const named = node.namedChildren;
  const left = named[0];
  const right = named[named.length - 1];
  if (!left || !right) unsupported(node, 'missing bracket');
  if (left.text.trim() !== '(' || right.text.trim() !== ')') {
    unsupported(node, `brackets ${left.text.trim()}...${right.text.trim()}`);
  }
  const inner = named.slice(1, -1);
  if (inner.length === 0) unsupported(node, 'empty parentheses');
  return lowerSequence(inner);
}

function lowerUnary(node: Node): MathJsonExpression {
  const [symbols, argument] = node.namedChildren;
  if (!symbols || !argument) unsupported(node, 'incomplete unary expression');
  const token = symbols.namedChildren[0]?.type;
  if (token === 'sqrt') return ['Sqrt', lowerSimple(argument)];
  return unsupported(node, `operator ${token ?? 'unknown'}`);
}

function lowerBinary(node: Node): MathJsonExpression {
  const [symbols, first, second] = node.namedChildren;
  if (!symbols || !first || !second) unsupported(node, 'incomplete binary expression');
  const token = symbols.namedChildren[0]?.type;
  if (token === 'root') {
    // AsciiMath spells this index first: root(3)(x) is the cube root of x.
    return ['Root', lowerSimple(second), lowerSimple(first)];
  }
  if (token === 'frac') {
    return ['Divide', lowerSimple(first), lowerSimple(second)];
  }
  return unsupported(node, `operator ${token ?? 'unknown'}`);
}

function lowerBinaryFraction(node: Node): MathJsonExpression {
  const named = node.namedChildren;
  const middle = named.findIndex((child) => child.type === 'binary_mid_symbols');
  if (middle <= 0 || middle >= named.length - 1) {
    unsupported(node, 'incomplete fraction');
  }
  const token = named[middle].namedChildren[0]?.type;
  if (token !== 'slash_div') unsupported(node, `fraction operator ${token ?? 'unknown'}`);
  const left = named.slice(0, middle);
  const right = named.slice(middle + 1);
  if (left.length !== 1 || right.length !== 1) unsupported(node, 'unexpected fraction operands');
  return ['Divide', lowerSimple(left[0]), lowerSimple(right[0])];
}

function lowerScripts(node: Node): MathJsonExpression {
  const children = node.children;
  let base: MathJsonExpression | null = null;
  let subscript: MathJsonExpression | null = null;
  let superscript: MathJsonExpression | null = null;

  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.type === '_' || child.type === '^') {
      const operand = children[i + 1];
      if (!operand) unsupported(node, 'script without an operand');
      if (child.type === '_') subscript = lowerScriptOperand(operand);
      else superscript = lowerScriptOperand(operand);
      i++;
    } else if (base === null) {
      base = lowerScriptOperand(child);
    } else {
      unsupported(node, 'unexpected script child');
    }
  }

  if (base === null) unsupported(node, 'script without a base');
  let result = base;
  if (subscript !== null) result = ['Subscript', result, subscript];
  if (superscript !== null) result = ['Power', result, superscript];
  return result;
}

function lowerScriptOperand(node: Node): MathJsonExpression {
  return lowerNode(node);
}

interface OperatorToken {
  readonly kind: 'operator';
  readonly operator: string;
}

interface ValueToken {
  readonly kind: 'value';
  readonly value: MathJsonExpression;
}

type Token = OperatorToken | ValueToken;

/**
 * tree-sitter's AsciiMath grammar intentionally leaves +, -, *, = at one
 * level. This small precedence-climbing pass turns that flat token stream
 * into the semantic expression. It is only for the operators in this slice.
 */
function lowerSequence(nodes: readonly Node[]): MathJsonExpression {
  const tokens: Token[] = nodes.map((node) => {
    const operator = asOperator(node);
    return operator ? { kind: 'operator', operator } : { kind: 'value', value: lowerSimple(node) };
  });
  if (tokens.length === 0) {
    throw new LoweringError('missing-expression', 'Empty expression', { start: 0, end: 0 });
  }

  let cursor = 0;
  const peek = (): Token | undefined => tokens[cursor];
  const take = (): Token => {
    const token = tokens[cursor++];
    if (!token) throw new LoweringError('missing-expression', 'Expected an expression', nodes[0]);
    return token;
  };
  const peekOperator = (): string | null => {
    const token = peek();
    return token?.kind === 'operator' ? token.operator : null;
  };

  const parseAtom = (): MathJsonExpression => {
    const token = take();
    if (token.kind !== 'value') {
      throw new LoweringError(
        'missing-expression',
        `Unexpected operator ${token.operator}`,
        nodes[0],
      );
    }
    return token.value;
  };

  const parseUnary = (): MathJsonExpression => {
    const operator = peekOperator();
    if (operator === '+' || operator === '-') {
      take();
      const value = parseUnary();
      return operator === '-' ? ['Negate', value] : value;
    }
    return parseAtom();
  };

  const parseMultiply = (): MathJsonExpression => {
    let left = parseUnary();
    while (true) {
      if (peekOperator() === '*') {
        take();
        left = ['Multiply', left, parseUnary()];
      } else if (peek()?.kind === 'value') {
        // AsciiMath juxtaposition is multiplication.
        left = ['Multiply', left, parseUnary()];
      } else {
        break;
      }
    }
    return left;
  };

  const parseAddSubtract = (): MathJsonExpression => {
    let left = parseMultiply();
    while (peekOperator() === '+' || peekOperator() === '-') {
      const operator = peekOperator();
      take();
      const right = parseMultiply();
      if (operator === '+') {
        left = ['Add', left, right];
      } else {
        left = ['Subtract', left, right];
      }
    }
    return left;
  };

  const parseRelation = (): MathJsonExpression => {
    let left = parseAddSubtract();
    while (peekOperator() === '=') {
      take();
      left = ['Equal', left, parseAddSubtract()];
    }
    return left;
  };

  const result = parseRelation();
  if (cursor !== tokens.length) {
    throw new LoweringError(
      'unsupported-syntax',
      'Could not group the expression tokens',
      nodes[0],
    );
  }
  return flattenAddition(result);
}

function flattenAddition(expression: MathJsonExpression): MathJsonExpression {
  if (!Array.isArray(expression) || expression[0] !== 'Add') return expression;
  const flattened: ['Add', ...MathJsonExpression[]] = ['Add'];
  for (const operand of expression.slice(1) as MathJsonExpression[]) {
    const child = flattenAddition(operand);
    if (Array.isArray(child) && child[0] === 'Add') {
      flattened.push(...child.slice(1));
    } else {
      flattened.push(child);
    }
  }
  return flattened;
}

export function lowerSource(root: Node): MathJsonExpression {
  if (root.namedChildren.length === 0) {
    throw new LoweringError('missing-expression', 'The source contains no expression', root);
  }
  const expressionNodes = root.namedChildren;
  return lowerSequence(expressionNodes);
}
