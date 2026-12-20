import katex from 'katex';
import type { AsciiMath } from '../../src/index.js';
import symbolsConfigJson from '../../packages/tree-sitter-asciimath/symbols-config.json';

export interface CheatSheetItem {
  readonly code: string;
  readonly label?: string;
  /** KaTeX-rendered preview, built once from the same Rust WASM converter. */
  readonly html: string;
}

export interface CheatSheetGroup {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly items: readonly CheatSheetItem[];
}

interface CuratedGroup {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly entries: ReadonlyArray<{ code: string; label: string }>;
}

interface SymbolEntry {
  readonly token: string;
}

type SymbolConfig = Record<string, Record<string, SymbolEntry>>;

const symbolConfig = symbolsConfigJson as unknown as SymbolConfig;

const CURATED_GROUPS: readonly CuratedGroup[] = [
  {
    id: 'basics',
    title: '常用语法',
    description: '写公式时最常出现的结构。',
    entries: [
      { code: 'a/b', label: '分数' },
      { code: 'sqrt x', label: '平方根' },
      { code: 'root 3 x', label: 'n 次根' },
      { code: 'x_1^2', label: '上下标' },
      { code: 'sum_(n=1)^n i^2', label: '求和' },
      { code: 'lim_(x->0) sin(x)/x', label: '极限' },
      { code: 'int_0^1 x^2 dx', label: '定积分' },
      { code: '[[a,b],[c,d]]', label: '矩阵' },
      { code: '(a,b]', label: '区间与集合' },
      { code: "f''(x)", label: '导数' },
      { code: 'vec(v)', label: '向量' },
      { code: '"hello world"', label: '文本' },
      { code: 'color(red)(x^2)', label: '着色' },
    ],
  },
  {
    id: 'structures',
    title: '括号、重音与排版',
    description: '定界符、取整、重音和文本样式。',
    entries: [
      { code: '(: x :)', label: '尖括号' },
      { code: '{:x:}', label: '花括号分组' },
      { code: '[x]', label: '方括号' },
      { code: '|x|', label: '竖线' },
      { code: 'abs(x)', label: '绝对值' },
      { code: 'floor(x)', label: '向下取整' },
      { code: 'ceil(x)', label: '向上取整' },
      { code: 'hat x', label: '帽子' },
      { code: 'bar x', label: '上横线' },
      { code: 'underline x', label: '下划线' },
      { code: 'dot x', label: '单点' },
      { code: 'ddot x', label: '双点' },
      { code: 'tilde x', label: '波浪' },
      { code: 'text(if)', label: '文本算子' },
    ],
  },
];

const SYMBOL_GROUPS: readonly {
  id: string;
  title: string;
  description: string;
  categories: readonly string[];
}[] = [
  {
    id: 'greek',
    title: '希腊字母',
    description: '原版 AsciiMath 的大小写希腊字母写法。',
    categories: ['greek_letters'],
  },
  {
    id: 'operators',
    title: '运算与关系',
    description: '算术、关系符、集合运算与常用符号。',
    categories: ['math_operators', 'set_operators'],
  },
  {
    id: 'functions',
    title: '函数与大型算符',
    description: '三角函数、对数、极限、求和、积分等。',
    categories: ['math_constants'],
  },
  {
    id: 'logic',
    title: '逻辑与箭头',
    description: '逻辑连接词、量词和不同形式的箭头。',
    categories: ['logic_symbols'],
  },
  {
    id: 'misc',
    title: '其他符号',
    description: '点、形状、省略号与排版间距。',
    categories: ['misc_symbols'],
  },
];

function renderItem(am: AsciiMath, code: string, label?: string): CheatSheetItem | null {
  const latex = am.tryToLatex(code).latex;
  if (latex === null) return null;
  try {
    const html = katex.renderToString(latex, {
      displayMode: true,
      throwOnError: true,
      strict: 'ignore',
    });
    return { code, label, html };
  } catch {
    // The converter can produce LaTeX commands that KaTeX does not know.
    // A cheat sheet should not present a card that cannot be previewed.
    return null;
  }
}

/**
 * Curated structural examples come first; the symbol lists are generated from
 * the grammar's own symbols-config.json so the reference follows the parser.
 * Only items accepted by both the Rust converter and KaTeX are included.
 */
export function buildCheatSheetGroups(am: AsciiMath): CheatSheetGroup[] {
  const groups: CheatSheetGroup[] = [];

  for (const group of CURATED_GROUPS) {
    const items = group.entries
      .map((entry) => renderItem(am, entry.code, entry.label))
      .filter((item): item is CheatSheetItem => item !== null);
    groups.push({
      id: group.id,
      title: group.title,
      description: group.description,
      items,
    });
  }

  for (const group of SYMBOL_GROUPS) {
    const seen = new Set<string>();
    const items: CheatSheetItem[] = [];
    for (const category of group.categories) {
      for (const entry of Object.values(symbolConfig[category] ?? {})) {
        if (!entry.token || seen.has(entry.token)) continue;
        seen.add(entry.token);
        const item = renderItem(am, entry.token);
        if (item) items.push(item);
      }
    }
    groups.push({
      id: group.id,
      title: group.title,
      description: group.description,
      items,
    });
  }

  return groups;
}
