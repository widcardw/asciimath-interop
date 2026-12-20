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

export interface MathMlResult {
  readonly source: string;
  /** Null when the Rust converter reported an error. */
  readonly mathml: string | null;
  readonly diagnostics: readonly Diagnostic[];
}

export class AsciiMathConversionError extends Error {
  readonly result: LatexResult | MathMlResult;

  constructor(result: LatexResult | MathMlResult) {
    const first = result.diagnostics[0];
    super(first ? `${first.code}: ${first.message}` : 'AsciiMath conversion failed');
    this.name = 'AsciiMathConversionError';
    this.result = result;
  }
}
