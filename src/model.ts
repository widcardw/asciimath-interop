import type { MathJsonExpression } from './math-json.js';

export interface SourceSpan {
  readonly start: number;
  readonly end: number;
}

export type DiagnosticCode =
  | 'syntax-error'
  | 'unsupported-syntax'
  | 'missing-expression';

export interface Diagnostic {
  readonly severity: 'error';
  readonly code: DiagnosticCode;
  readonly message: string;
  readonly span: SourceSpan;
}

export interface ParseResult {
  readonly source: string;
  /** Semantic result. Null when parsing or lowering did not succeed. */
  readonly mathJson: MathJsonExpression | null;
  /** Rendering result. Null when parsing or lowering did not succeed. */
  readonly latex: string | null;
  readonly diagnostics: readonly Diagnostic[];
}

export class AsciiMathConversionError extends Error {
  readonly result: ParseResult;

  constructor(result: ParseResult) {
    const first = result.diagnostics[0];
    super(first ? `${first.code}: ${first.message}` : 'AsciiMath conversion failed');
    this.name = 'AsciiMathConversionError';
    this.result = result;
  }
}
