import { createAsciiMath } from '../src/index.js';

const input = document.querySelector<HTMLTextAreaElement>('#input')!;
const button = document.querySelector<HTMLButtonElement>('#convert')!;
const latexOutput = document.querySelector<HTMLElement>('#latex')!;
const diagnosticsOutput = document.querySelector<HTMLElement>('#diagnostics')!;
const status = document.querySelector<HTMLElement>('#status')!;

const pageUrl = new URL(window.location.href);
// esbuild emits this entry as demo/assets/demo.js, so sibling WASM assets are
// resolved relative to the script itself.
const base = new URL('./', import.meta.url);
const am = await createAsciiMath({ rustWasm: new URL('asciimath_bg.wasm', base) });

function render(): void {
  const result = am.tryToLatex(input.value);
  status.textContent = result.latex !== null ? 'converted' : 'conversion failed';
  status.dataset.state = result.latex !== null ? 'ok' : 'error';
  latexOutput.textContent = result.latex ?? '—';
  diagnosticsOutput.textContent = result.diagnostics.length === 0
    ? ''
    : result.diagnostics.map((item) => `${item.code}: ${item.message} (${item.span.start}..${item.span.end})`).join('\n');
  pageUrl.searchParams.set('input', input.value);
}

const initial = pageUrl.searchParams.get('input');
if (initial !== null) input.value = initial;
button.addEventListener('click', render);
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) render();
});
render();
