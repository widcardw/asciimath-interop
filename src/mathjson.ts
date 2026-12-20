import { Language, Parser, type Node } from 'web-tree-sitter';
import { LoweringError, lowerSource } from './lower.js';
import type { MathJsonExpression } from './math-json.js';
import {
  AsciiMathConversionError,
  type Diagnostic,
  type MathJsonResult,
} from './model.js';

const DEFAULT_GRAMMAR_WASM = new URL(
  '../packages/tree-sitter-asciimath/tree-sitter-asciimath.wasm',
  import.meta.url,
);

export interface CreateMathJsonConverterOptions {
  readonly grammarWasm?: string | URL;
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

function failure(source: string, diagnostic: Diagnostic): MathJsonResult {
  return { source, mathJson: null, diagnostics: [diagnostic] };
}

/**
 * Optional semantic export. This is deliberately separate from the Rust
 * LaTeX path and currently supports only the first lowering slice.
 */
export class MathJsonConverter {
  readonly #parser: Parser;

  constructor(parser: Parser) {
    this.#parser = parser;
  }

  tryToMathJSON(source: string): MathJsonResult {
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
        return { source, mathJson: lowerSource(tree.rootNode), diagnostics: [] };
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

  toMathJSON(source: string): MathJsonExpression {
    const result = this.tryToMathJSON(source);
    if (result.mathJson === null) throw new AsciiMathConversionError(result);
    return result.mathJson;
  }
}

export async function createMathJsonConverter(
  options: CreateMathJsonConverterOptions = {},
): Promise<MathJsonConverter> {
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
  return new MathJsonConverter(parser);
}
