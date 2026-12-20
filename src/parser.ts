import { Language, Parser, type Node } from 'web-tree-sitter';
import { emitLatex } from './emit-latex.js';
import { LoweringError, lowerSource } from './lower.js';
import type { MathJsonExpression } from './math-json.js';
import {
  AsciiMathConversionError,
  type Diagnostic,
  type ParseResult,
} from './model.js';

const DEFAULT_GRAMMAR_WASM = new URL(
  '../vendor/tree-sitter-asciimath/tree-sitter-asciimath.wasm',
  import.meta.url,
);

export interface CreateAsciiMathOptions {
  /** Override for browsers or alternative asset layouts. */
  readonly grammarWasm?: string | URL;
  /** Override for the web-tree-sitter runtime WASM. */
  readonly runtimeWasm?: string | URL;
}

function firstErrorNode(node: Node): Node | null {
  if (node.type === 'ERROR' || node.isMissing) return node;
  for (const child of node.children) {
    const error = firstErrorNode(child);
    if (error) return error;
  }
  return null;
}

function failure(source: string, diagnostic: Diagnostic): ParseResult {
  return { source, mathJson: null, latex: null, diagnostics: [diagnostic] };
}

export class AsciiMath {
  readonly #parser: Parser;

  constructor(parser: Parser) {
    this.#parser = parser;
  }

  /**
   * Parse once and return all available results and diagnostics.
   * This is the non-throwing entry point for rendering tools.
   */
  parse(source: string): ParseResult {
    const tree = this.#parser.parse(source);
    if (!tree) {
      return failure(source, {
        severity: 'error',
        code: 'missing-expression',
        message: 'Tree-sitter did not return a tree.',
        span: { start: 0, end: source.length },
      });
    }

    try {
      const syntaxError = firstErrorNode(tree.rootNode);
      if (syntaxError) {
        return failure(source, {
          severity: 'error',
          code: 'syntax-error',
          message: 'The grammar could not parse this source without an ERROR node.',
          span: { start: syntaxError.startIndex, end: syntaxError.endIndex },
        });
      }

      try {
        const mathJson = lowerSource(tree.rootNode);
        return {
          source,
          mathJson,
          latex: emitLatex(mathJson),
          diagnostics: [],
        };
      } catch (error) {
        if (error instanceof LoweringError) {
          return failure(source, {
            severity: 'error',
            code: error.code,
            message: error.message,
            span: error.span,
          });
        }
        throw error;
      }
    } finally {
      tree.delete();
    }
  }

  toLatex(source: string): string {
    const result = this.parse(source);
    if (result.latex === null) throw new AsciiMathConversionError(result);
    return result.latex;
  }

  toMathJSON(source: string): MathJsonExpression {
    const result = this.parse(source);
    if (result.mathJson === null) throw new AsciiMathConversionError(result);
    return result.mathJson;
  }
}

export async function createAsciiMath(
  options: CreateAsciiMathOptions = {},
): Promise<AsciiMath> {
  const runtimeWasm = options.runtimeWasm;
  await Parser.init(
    runtimeWasm
      ? {
          locateFile: () => {
            return runtimeWasm instanceof URL ? runtimeWasm.href : runtimeWasm;
          },
        }
      : undefined,
  );
  const grammarWasm = options.grammarWasm ?? DEFAULT_GRAMMAR_WASM;
  const language = await Language.load(grammarWasm);
  const parser = new Parser();
  parser.setLanguage(language);
  return new AsciiMath(parser);
}
