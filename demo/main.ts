import { createAsciiMath } from '../src/index.js';

const input = document.querySelector<HTMLTextAreaElement>('#input')!;
const button = document.querySelector<HTMLButtonElement>('#convert')!;
const latexOutput = document.querySelector<HTMLElement>('#latex')!;
const jsonOutput = document.querySelector<HTMLElement>('#mathjson')!;
const diagnosticsOutput = document.querySelector<HTMLElement>('#diagnostics')!;
const status = document.querySelector<HTMLElement>('#status')!;

const pageUrl = new URL(window.location.href);
// esbuild emits this entry as demo/assets/demo.js, so sibling WASM assets are
// resolved relative to the script itself.
const base = new URL('./', import.meta.url);
const am = await createAsciiMath({
  grammarWasm: new URL('tree-sitter-asciimath.wasm', base),
  runtimeWasm: new URL('web-tree-sitter.wasm', base),
});

function render(): void {
  const result = am.parse(input.value);
  status.textContent = result.diagnostics.length === 0 ? 'converted' : 'not supported yet';
  status.dataset.state = result.diagnostics.length === 0 ? 'ok' : 'error';
  latexOutput.textContent = result.latex ?? '—';
  jsonOutput.textContent = result.mathJson === null ? '—' : JSON.stringify(result.mathJson, null, 2);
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
