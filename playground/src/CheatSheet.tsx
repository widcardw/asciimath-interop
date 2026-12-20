import { For, createMemo, createSignal } from 'solid-js';
import type { AsciiMath } from '../../src/index.js';
import { buildCheatSheetGroups } from './cheat-data';

export default function CheatSheet(props: {
  am: AsciiMath;
  onPick: (code: string) => void;
}) {
  const [query, setQuery] = createSignal('');
  const [activeGroup, setActiveGroup] = createSignal('basics');
  const groups = createMemo(() => buildCheatSheetGroups(props.am));

  const visibleGroups = createMemo(() => {
    const all = groups();
    const needle = query().trim().toLowerCase();
    if (needle === '') return all.filter((group) => group.id === activeGroup());

    return all
      .map((group) => {
        const groupMatches = `${group.title} ${group.description}`.toLowerCase().includes(needle);
        if (groupMatches) return group;
        return {
          ...group,
          items: group.items.filter((item) => {
            return `${item.code} ${item.label ?? ''}`.toLowerCase().includes(needle);
          }),
        };
      })
      .filter((group) => group.items.length > 0);
  });

  const shownCount = createMemo(() => {
    return visibleGroups().reduce((count, group) => count + group.items.length, 0);
  });

  function chooseGroup(id: string): void {
    setQuery('');
    setActiveGroup(id);
  }

  return (
    <section class="panel cheat-sheet" id="cheatsheet" aria-labelledby="cheat-heading">
      <div class="cheat-intro">
        <div>
          <p class="intro-kicker">CHEAT SHEET</p>
          <h2 id="cheat-heading">速查表</h2>
          <p class="cheat-description">
            点击任意一项，把它填回上方的编辑器。符号列表来自 grammar 的
            <code>symbols-config.json</code>，并且只显示能由当前转换器和 KaTeX 正确渲染的条目。
          </p>
        </div>
        <label class="cheat-search">
          <span class="visually-hidden">搜索速查表</span>
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            <path
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              d="m13.5 13.5 3.5 3.5m-3.2-7.3a5.1 5.1 0 1 1-10.2 0 5.1 5.1 0 0 1 10.2 0Z"
            />
          </svg>
          <input
            type="search"
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
            placeholder="搜索符号或语法，如 alpha、积分、箭头"
            aria-label="搜索速查表"
          />
        </label>
      </div>

      <div class="cheat-categories" role="group" aria-label="速查表分类">
        <For each={groups()}>
          {(group) => (
            <button
              type="button"
              class={`cheat-category ${query().trim() === '' && activeGroup() === group.id ? 'is-active' : ''}`}
              aria-pressed={query().trim() === '' && activeGroup() === group.id ? 'true' : 'false'}
              onClick={() => chooseGroup(group.id)}
            >
              {group.title}
              <span>{group.items.length}</span>
            </button>
          )}
        </For>
      </div>

      <p class="cheat-count" aria-live="polite">
        {query().trim() === ''
          ? `${visibleGroups()[0]?.title ?? ''} · ${shownCount()} 项`
          : `搜索到 ${shownCount()} 项`}
      </p>

      <div class="cheat-results">
        <For
          each={visibleGroups()}
          fallback={<p class="cheat-empty">没有匹配的符号，换一个关键词试试。</p>}
        >
          {(group) => (
            <section class="cheat-group" aria-labelledby={`cheat-${group.id}`}>
              <div class="cheat-group-head">
                <h3 id={`cheat-${group.id}`}>{group.title}</h3>
                <p>{group.description}</p>
              </div>
              <div class="cheat-grid">
                <For each={group.items}>
                  {(item) => (
                    <button
                      class="cheat-item"
                      type="button"
                      title={`把 ${item.code} 填入编辑器`}
                      onClick={() => props.onPick(item.code)}
                    >
                      <span class="cheat-preview" innerHTML={item.html} />
                      <span class="cheat-caption">
                        {item.label ? <span class="cheat-label">{item.label}</span> : null}
                        <code>{item.code}</code>
                      </span>
                    </button>
                  )}
                </For>
              </div>
            </section>
          )}
        </For>
      </div>
    </section>
  );
}
