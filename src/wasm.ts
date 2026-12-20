import initRustWasm, {
  toLatex as rustToLatex,
  toMathML as rustToMathML,
} from '../vendor/rust-wasm/asciimath.js';

let initPromise: Promise<void> | null = null;

/**
 * Initialize the self-contained Rust WASM module. Node reads file URLs as
 * bytes; browsers use fetch via wasm-bindgen's web-target initializer.
 */
export async function initializeRustWasm(wasmUrl?: string | URL): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const target = wasmUrl ?? new URL('../vendor/rust-wasm/asciimath_bg.wasm', import.meta.url);
    const href = target instanceof URL ? target.href : target;
    let moduleOrPath: string | URL | Uint8Array = target;
    if (href.startsWith('file:')) {
      // Kept dynamic so a browser bundle never includes Node-only code.
      const nodeFs = 'node:fs/promises';
      const { readFile } = (await import(/* @vite-ignore */ nodeFs)) as {
        readFile(path: string | URL): Promise<Uint8Array>;
      };
      moduleOrPath = await readFile(target instanceof URL ? target : new URL(target));
    }
    await initRustWasm({ module_or_path: moduleOrPath });
  })();

  try {
    await initPromise;
  } catch (error) {
    initPromise = null;
    throw error;
  }
}

export function convertWithRust(source: string): string {
  return rustToLatex(source);
}

export function convertToMathMLWithRust(source: string): string {
  return rustToMathML(source);
}
