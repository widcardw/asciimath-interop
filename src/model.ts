import type { MathJsonExpression } from './math-json.js';

export interface SourceSpan {
  readonly start: number;
  readonly end: number;
}

export type DiagnosticCode =
  | 'syntax-error'
  | 'unsupported-syntax'
  | 'missing-expression'
  | 'conversion-error';

export interface Diagnostic {
  readonly severity: 'error';
  readonly code: DiagnosticCode;
  readonly message: string;
  readonly span: SourceSpan;
}

export interface LatexResult {
  readonly source: string;
  /** Null when the Rust converter reported an error. */
  readonly latex: string | null;
  readonly diagnostics: readonly Diagnostic[];
}

export interface MathJsonResult {
  readonly source: string;
  /** Null when the optional TypeScript semantic lowering does not support the input. */
  readonly mathJson: MathJsonExpression | null;
  readonly diagnostics: readonly Diagnostic[];
}

export class AsciiMathConversionError extends Error {
  readonly result: LatexResult | MathJsonResult;

  constructor(result: LatexResult | MathJsonResult) {
    const first = result.diagnostics[0];
    super(first ? `${first.code}: ${first.message}` : 'AsciiMath conversion failed');
    this.name = 'AsciiMathConversionError';
    this.result = result;
  }
}
