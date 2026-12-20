import { render } from '@solidjs/web';
import 'katex/dist/katex.min.css';
import './App.css';
import { createAsciiMath } from '../../src/index.js';
import wasmUrl from '../../vendor/rust-wasm/asciimath_bg.wasm?url';
import App from './App';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

try {
  // The main path is the existing Rust converter compiled to WASM. The
  // optional MathJSON converter is loaded lazily only when requested.
  const am = await createAsciiMath({ rustWasm: wasmUrl });
  render(() => <App am={am} />, root);
} catch (error) {
  root.className = 'boot-error';
  root.textContent = `无法加载 AsciiMath 转换器：${error instanceof Error ? error.message : String(error)}`;
}
