import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Language, Parser } from 'web-tree-sitter';

interface CorpusCase {
  readonly file: string;
  readonly name: string;
  readonly input: string;
  readonly expected: string;
}

const corpusDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../packages/tree-sitter-asciimath/test/corpus',
);

/**
 * Read the small subset of the tree-sitter corpus format used by the upstream
 * grammar. Keeping this local means grammar-tree validation does not require
 * the tree-sitter CLI or the old repository's native bindings.
 */
function readCorpus(text: string, file: string): CorpusCase[] {
  const lines = text.split(/\r?\n/);
  const cases: CorpusCase[] = [];
  let i = 0;

  while (i < lines.length) {
    while (i < lines.length && lines[i].trim() === '') i++;
    if (i >= lines.length) break;
    assert.match(lines[i], /^={3,}$/, `${file}: expected a test header at line ${i + 1}`);
    i++;
    const name = lines[i++] ?? '';
    assert.match(lines[i] ?? '', /^={3,}$/, `${file}: expected a header underline`);
    i++;
    while (i < lines.length && lines[i].trim() === '') i++;

    const inputStart = i;
    while (i < lines.length && lines[i] !== '---') i++;
    const inputLines = lines.slice(inputStart, i);
    while (inputLines.length > 0 && inputLines.at(-1) === '') inputLines.pop();
    const input = inputLines.join('\n');
    assert.equal(lines[i], '---', `${file}: missing input/expected separator for ${name}`);
    i++;
    if (lines[i] === '') i++;

    const expectedStart = i;
    while (i < lines.length && !/^={3,}$/.test(lines[i])) i++;
    const expectedLines = lines.slice(expectedStart, i);
    while (expectedLines.length > 0 && expectedLines.at(-1)?.trim() === '') expectedLines.pop();
    const expected = expectedLines.join('\n').replace(/\s+/g, ' ').trim();
    assert.ok(expected.startsWith('(source_file'), `${file}: missing expected tree for ${name}`);
    cases.push({ file, name, input, expected });
  }
  return cases;
}

const cases = readdirSync(corpusDir)
  .filter((name) => name.endsWith('.txt'))
  .toSorted()
  .flatMap((file) => readCorpus(readFileSync(path.join(corpusDir, file), 'utf8'), file));

let grammar: Parser;
test.before(async () => {
  await Parser.init();
  const language = await Language.load(
    path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '../packages/tree-sitter-asciimath/tree-sitter-asciimath.wasm',
    ),
  );
  grammar = new Parser();
  grammar.setLanguage(language);
});

test('the upstream corpus is present', () => {
  assert.equal(cases.length, 29);
});

for (const corpusCase of cases) {
  test(`grammar tree: ${corpusCase.file} › ${corpusCase.name}`, () => {
    const tree = grammar.parse(corpusCase.input);
    assert.ok(tree, 'tree-sitter returned no tree');
    try {
      const actual = tree.rootNode.toString().replace(/\s+/g, ' ').trim();
      assert.equal(actual, corpusCase.expected);
    } finally {
      tree.delete();
    }
  });
}
