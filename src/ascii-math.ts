import { convertToMathMLWithRust, convertWithRust, initializeRustWasm } from './wasm.js';
import {
  AsciiMathConversionError,
  type Diagnostic,
  type LatexResult,
  type MathMlResult,
} from './model.js';

export interface CreateAsciiMathOptions {
  /** Override the location of the Rust WASM module. */
  readonly rustWasm?: string | URL;
}

export class AsciiMath {
  /**
   * Non-throwing LaTeX conversion. Uses the Rust parser and `to_latex.rs`
   * through the browser WASM binding.
   */
  tryToLatex(source: string): LatexResult {
    try {
      return { source, latex: convertWithRust(source), diagnostics: [] };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const diagnostic: Diagnostic = {
        severity: 'error',
        code: 'conversion-error',
        message,
        span: { start: 0, end: source.length },
      };
      return { source, latex: null, diagnostics: [diagnostic] };
    }
  }

  toLatex(source: string): string {
    const result = this.tryToLatex(source);
    if (result.latex === null) throw new AsciiMathConversionError(result);
    return result.latex;
  }

  /**
   * Non-throwing Presentation MathML conversion. Produces MathML Core from
   * the same Rust parser and LaTeX converter path.
   */
  tryToMathML(source: string): MathMlResult {
    try {
      return { source, mathml: convertToMathMLWithRust(source), diagnostics: [] };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const diagnostic: Diagnostic = {
        severity: 'error',
        code: 'conversion-error',
        message,
        span: { start: 0, end: source.length },
      };
      return { source, mathml: null, diagnostics: [diagnostic] };
    }
  }

  toMathML(source: string): string {
    const result = this.tryToMathML(source);
    if (result.mathml === null) throw new AsciiMathConversionError(result);
    return result.mathml;
  }
}

export async function createAsciiMath(options: CreateAsciiMathOptions = {}): Promise<AsciiMath> {
  await initializeRustWasm(options.rustWasm);
  return new AsciiMath();
}
