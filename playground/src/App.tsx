import { For, Show, createEffect, createMemo, createSignal, onCleanup } from 'solid-js';
import katex from 'katex';
import type { AsciiMath } from '../../src/index.js';
import type { MathJsonConverter } from '../../src/mathjson.js';
import CheatSheet from './CheatSheet';
import { DEFAULT_INPUT, EXAMPLES } from './examples';

type Theme = 'light' | 'dark';
type OutputTab = 'latex' | 'mathjson';

interface PreviewState {
  readonly html: string;
  readonly error: string | null;
}

const THEME_KEY = 'asciimath-playground-theme';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function readInitialInput(): string {
  const fromUrl = new URLSearchParams(window.location.search).get('input');
  return (fromUrl ?? DEFAULT_INPUT).slice(0, 12_000);
}

function readInitialTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export default function App(props: { am: AsciiMath }) {
  const [input, setInput] = createSignal(readInitialInput());
  const [theme, setTheme] = createSignal<Theme>(readInitialTheme());
  const [tab, setTab] = createSignal<OutputTab>('latex');
  const [copied, setCopied] = createSignal<OutputTab | null>(null);
  const [copyError, setCopyError] = createSignal('');
  const [mathJsonConverter, setMathJsonConverter] = createSignal<MathJsonConverter | null>(null);
  const [mathJsonLoading, setMathJsonLoading] = createSignal(false);
  const [mathJsonError, setMathJsonError] = createSignal('');

  let mathJsonLoad: Promise<void> | null = null;
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  const result = createMemo(() => props.am.tryToLatex(input()));

  const preview = createMemo<PreviewState>(() => {
    const latex = result().latex;
    if (latex === null || latex.trim() === '') return { html: '', error: null };
    try {
      return {
        html: katex.renderToString(latex, {
          displayMode: true,
          throwOnError: true,
          strict: 'ignore',
        }),
        error: null,
      };
    } catch (error) {
      return { html: '', error: `KaTeX 无法渲染：${errorMessage(error)}` };
    }
  });

  const mathJsonResult = createMemo(() => {
    if (tab() !== 'mathjson') return null;
    const converter = mathJsonConverter();
    return converter ? converter.tryToMathJSON(input()) : null;
  });

  const jsonText = createMemo(() => {
    const mathJson = mathJsonResult()?.mathJson;
    return mathJson == null ? '' : JSON.stringify(mathJson, null, 2);
  });

  const copyValue = createMemo(() => {
    return tab() === 'latex' ? result().latex : jsonText() || null;
  });

  createEffect(
    () => theme(),
    (nextTheme) => {
      document.documentElement.dataset.theme = nextTheme;
      try {
        localStorage.setItem(THEME_KEY, nextTheme);
      } catch {
        // Storage is optional; the toggle still works without persistence.
      }
    },
  );

  createEffect(
    () => input(),
    (value) => {
      const url = new URL(window.location.href);
      if (value === '' || value === DEFAULT_INPUT) url.searchParams.delete('input');
      else url.searchParams.set('input', value);
      window.history.replaceState(null, '', url);
    },
  );

  onCleanup(() => {
    if (copyTimer) clearTimeout(copyTimer);
  });

  function selectExample(value: string): void {
    setInput(value);
    setCopied(null);
    setCopyError('');
  }

  function chooseTab(next: OutputTab): void {
    setTab(next);
    if (next === 'mathjson') void loadMathJson();
  }

  function pickFromCheatSheet(code: string): void {
    selectExample(code);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('.workspace')?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  function loadMathJson(): Promise<void> {
    if (mathJsonConverter()) return Promise.resolve();
    if (mathJsonLoad) return mathJsonLoad;

    setMathJsonLoading(true);
    setMathJsonError('');
    mathJsonLoad = (async () => {
      try {
        const [semantic, runtimeWasm, grammarWasm] = await Promise.all([
          import('../../src/mathjson.js'),
          import('web-tree-sitter/web-tree-sitter.wasm?url'),
          import('../../packages/tree-sitter-asciimath/tree-sitter-asciimath.wasm?url'),
        ]);
        const converter = await semantic.createMathJsonConverter({
          runtimeWasm: runtimeWasm.default,
          grammarWasm: grammarWasm.default,
        });
        setMathJsonConverter(() => converter);
      } catch (error) {
        setMathJsonError(errorMessage(error));
        mathJsonLoad = null;
      } finally {
        setMathJsonLoading(false);
      }
    })();
    return mathJsonLoad;
  }

  async function copyOutput(kind: OutputTab): Promise<void> {
    const value = copyValue();
    if (value === null) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      setCopyError('');
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
      setCopyError('复制失败，请手动选择文本。');
    }
  }

  const statusGood = () => result().latex !== null && preview().error === null;
  const statusText = () => {
    if (preview().error !== null) return '渲染失败';
    return result().latex !== null ? '已转换' : '转换失败';
  };

  return (
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" href="/" aria-label="AsciiMath Playground 首页">
          <span class="brand-mark" aria-hidden="true">
            ∑
          </span>
          <span class="brand-copy">
            <span class="eyebrow">ASCIIMATH INTEROP</span>
            <span class="brand-name">AsciiMath Playground</span>
          </span>
        </a>
        <div class="topbar-actions">
          <span class="tech-badge">
            <span class="badge-dot" />
            Rust + WASM
          </span>
          <a class="nav-link" href="#cheatsheet">
            速查表
          </a>
          <a
            class="icon-link"
            href="https://github.com/widcardw/asciimath-interop"
            target="_blank"
            rel="noreferrer"
            aria-label="打开 GitHub 仓库"
            title="GitHub 仓库"
          >
            <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 .7a11.3 11.3 0 0 0-3.57 22.02c.57.1.78-.25.78-.55v-2.13c-3.17.69-3.84-1.35-3.84-1.35-.52-1.31-1.27-1.66-1.27-1.66-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.68 1.25 3.33.96.1-.74.4-1.25.73-1.54-2.53-.29-5.2-1.27-5.2-5.64 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.45.11-3.03 0 0 .96-.31 3.14 1.17a10.8 10.8 0 0 1 5.72 0c2.18-1.48 3.14-1.17 3.14-1.17.62 1.58.23 2.74.11 3.03.74.8 1.18 1.82 1.18 3.07 0 4.38-2.68 5.35-5.22 5.63.41.35.78 1.05.78 2.12v3.14c0 .3.2.66.79.55A11.3 11.3 0 0 0 12 .7Z"
              />
            </svg>
          </a>
          <button
            class="icon-button"
            type="button"
            onClick={() => setTheme(theme() === 'dark' ? 'light' : 'dark')}
            aria-label={theme() === 'dark' ? '切换到亮色主题' : '切换到暗色主题'}
            title={theme() === 'dark' ? '亮色主题' : '暗色主题'}
          >
            <Show when={theme() === 'dark'} fallback={<span aria-hidden="true">☾</span>}>
              <span aria-hidden="true">☀</span>
            </Show>
          </button>
        </div>
      </header>

      <main>
        <section class="intro">
          <p class="intro-kicker">原版 AsciiMath · 只做转换</p>
          <h1>写下公式，看到它真实的样子。</h1>
          <p class="intro-copy">
            输入原版 AsciiMath，使用 Rust 解析器生成 LaTeX，再由 KaTeX 在浏览器中排版。
            <br />
            没有表达式求值，也没有另一套语义树挡在中间。
          </p>
        </section>

        <div class="workspace">
          <section class="panel editor-panel" aria-labelledby="editor-heading">
            <div class="panel-head">
              <h2 id="editor-heading">AsciiMath</h2>
              <span class="panel-meta">{input().length} chars</span>
            </div>
            <div class="editor-shell">
              <textarea
                id="asciimath-input"
                class="editor"
                value={input()}
                onInput={(event) => setInput(event.currentTarget.value)}
                spellcheck={false}
                autocapitalize="off"
                autocomplete="off"
                autocorrect="off"
                aria-label="AsciiMath 输入"
                placeholder="输入 AsciiMath，例如 sqrt(x^2 + y^2)"
              />
            </div>
            <div class="examples">
              <span class="examples-label">试试这些</span>
              <div class="example-list">
                <For each={EXAMPLES}>
                  {(example) => (
                    <button
                      class="example-button"
                      type="button"
                      onClick={() => selectExample(example.input)}
                    >
                      {example.label}
                    </button>
                  )}
                </For>
              </div>
            </div>
          </section>

          <section class="panel preview-panel" aria-labelledby="preview-heading">
            <div class="panel-head">
              <h2 id="preview-heading">KaTeX Preview</h2>
              <span
                class={`status ${statusGood() ? 'status-good' : 'status-bad'}`}
                aria-live="polite"
              >
                <span class="status-dot" aria-hidden="true" />
                {statusText()}
              </span>
            </div>
            <div class="preview-stage" aria-live="polite">
              {preview().error !== null ? (
                <div class="preview-placeholder preview-error">{preview().error}</div>
              ) : preview().html !== '' ? (
                <div class="preview-expression" innerHTML={preview().html} />
              ) : (
                <div class="preview-placeholder">
                  {result().diagnostics.length > 0
                    ? '暂时无法转换这段输入。'
                    : '输入公式后在此预览。'}
                </div>
              )}
            </div>
            <Show when={result().diagnostics.length > 0}>
              <div class="diagnostics" role="alert">
                <For each={result().diagnostics}>
                  {(diagnostic) => (
                    <p>
                      <span>{diagnostic.code}</span>
                      {diagnostic.message}
                    </p>
                  )}
                </For>
              </div>
            </Show>
          </section>
        </div>

        <section class="panel output-panel" aria-labelledby="output-heading">
          <div class="output-head">
            <div class="tabs" role="tablist" aria-label="输出格式">
              <button
                id="tab-latex"
                class={`tab ${tab() === 'latex' ? 'is-active' : ''}`}
                type="button"
                role="tab"
                aria-selected={tab() === 'latex' ? 'true' : 'false'}
                aria-controls="output"
                onClick={() => chooseTab('latex')}
              >
                LaTeX
              </button>
              <button
                id="tab-mathjson"
                class={`tab ${tab() === 'mathjson' ? 'is-active' : ''}`}
                type="button"
                role="tab"
                aria-selected={tab() === 'mathjson' ? 'true' : 'false'}
                aria-controls="output"
                onClick={() => chooseTab('mathjson')}
              >
                MathJSON
                <span class="optional-label">可选</span>
              </button>
            </div>
            <Show when={copyValue() !== null}>
              <button class="copy-button" type="button" onClick={() => void copyOutput(tab())}>
                {copied() === tab() ? '已复制 ✓' : '复制'}
              </button>
            </Show>
          </div>

          <div id="output" role="tabpanel" aria-labelledby={`tab-${tab()}`}>
            {tab() === 'latex' ? (
              <pre class="code-block">
                <code id="latex-output">{result().latex ?? '—'}</code>
              </pre>
            ) : mathJsonLoading() ? (
              <p class="output-message">正在加载可选的 MathJSON 转换器…</p>
            ) : mathJsonError() !== '' ? (
              <div class="output-message">
                <p>MathJSON 转换器加载失败：{mathJsonError()}</p>
                <button class="text-button" type="button" onClick={() => void loadMathJson()}>
                  重试
                </button>
              </div>
            ) : !mathJsonConverter() ? (
              <p class="output-message">点击 MathJSON 标签加载可选的语义转换器。</p>
            ) : mathJsonResult()?.mathJson != null ? (
              <pre class="code-block">
                <code id="mathjson-output">{jsonText()}</code>
              </pre>
            ) : (
              <div class="output-message">
                <p>这个输入暂时超出了可选的 MathJSON lowering 范围。</p>
                <p class="output-note">LaTeX 主路径不受影响；MathJSON 目前只覆盖基础语义子集。</p>
              </div>
            )}
            <Show when={copyError() !== ''}>
              <p class="copy-error" role="alert">
                {copyError()}
              </p>
            </Show>
          </div>
        </section>

        <CheatSheet am={props.am} onPick={pickFromCheatSheet} />

        <footer class="footer">
          <span>
            Rust 解析器 + <code>to_latex.rs</code> → WebAssembly
          </span>
          <span class="footer-divider" aria-hidden="true">
            ·
          </span>
          <span>HTML 排版由 KaTeX 完成</span>
          <span class="footer-divider" aria-hidden="true">
            ·
          </span>
          <a href="https://github.com/widcardw/asciimath-interop" target="_blank" rel="noreferrer">
            GitHub
          </a>
        </footer>
      </main>
    </div>
  );
}
