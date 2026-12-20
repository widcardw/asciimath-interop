# asciimath-interop

Original AsciiMath → MathJSON-aligned semantic expression → LaTeX.

This is the initial vertical slice described in
[`../实施计划-2026-12-20-AsciiMath互转.md`](../实施计划-2026-12-20-AsciiMath互转.md).
It is private and unpublished. The original `am-parser` and
`tree-sitter-asciimath` checkouts are not modified by this package.

## Status

The first slice supports a small, deliberately chosen set of original
AsciiMath syntax:

- numbers and plain identifiers;
- lower-case Greek letters (with `pi` represented as the MathJSON symbol
  `"Pi"`);
- `+`, `-`, `*`, juxtaposition and `=` at the expression level;
- `a/b` and `frac a b`; `sqrt x`; `root n x`;
- superscripts, subscripts and combined scripts;
- parentheses for grouping.

It does **not** yet lower matrices, most named operators/functions, accents,
text, colors, spacing, multiline input or raw TeX. Those return a structured
`unsupported-syntax` diagnostic; they are never converted through the old
Rust/Python converters.

On the copied 163-case upstream conversion corpus the current slice produces
38 byte-identical legacy LaTeX results, 3 deliberately normalized results and
exports structured diagnostics for the remaining 122 inputs. Run
`npm run corpus:status` for the current numbers and `-- --diff` for the
three differences.

## Grammar, syntax trees and conversion tests

`grammar.js` is the grammar source of truth. This checkout vendors a snapshot
of it, its generated WASM and the upstream corpus under
`vendor/tree-sitter-asciimath/`; see `PROVENANCE.md` there. At runtime the
package loads the compiled WASM with `web-tree-sitter`. The grammar's
`node-types.json`/CST is an implementation detail and is not re-exported.

The two upstream test sets validate different things:

- `tree-sitter-asciimath/test/corpus` validates **syntax-tree shape**. All 26
  parse cases (from 20 corpus files) pass against the bundled WASM in
  `test/grammar.test.ts`.
- `bindings/test_cases/common_cases.yml` validates **legacy conversion output**.
  It is copied to `test/fixtures/upstream/` as a regression/triage baseline,
  not treated as a normative semantic specification. For example its
  `x/-2` expectation looks like an old malformed result and is not copied as
  desired behaviour.

The grammar snapshot was taken from
`tree-sitter-asciimath` commit `d035a190fe677d2553f88d027ff61c0c6921bf55`.
Changes to `grammar.js` are not part of this first slice; when the grammar is
extended, regenerate its WASM with the tree-sitter CLI in the upstream grammar
environment and update the vendored snapshot and provenance.

## Architecture

```text
AsciiMath source
    → tree-sitter CST (private; grammar WASM)
    → MathJSON-aligned semantic expression
    → LaTeX / MathJSON
```

`src/lower.ts` is the semantic lowering layer. `src/emit-latex.ts` serializes
that same semantic expression; it does not call a second converter.
`ParseResult` separately exposes `mathJson`, `latex`, and diagnostics. Parse
failure and unsupported syntax are returned from `parse()` rather than
thrown; the convenience methods `toLatex()` and `toMathJSON()` throw
`AsciiMathConversionError` in those cases.

A future rendering-only node/presentation channel is not in this slice. The
current supported subset has no presentation-only semantics, so MathJSON and
LaTeX are both produced from one semantic value. Before adding color, fonts,
alignment or multiline, those details must be kept outside the MathJSON
semantic payload instead of being encoded as fake mathematical operations.

## Usage

```ts
import { createAsciiMath } from 'asciimath-interop';

const am = await createAsciiMath();
const result = am.parse('sqrt(x^2 + y^2)');

result.latex;      // "\\sqrt{x^{2} + y^{2}}"
result.mathJson;   // ["Sqrt", ["Add", ["Power", "x", 2], ["Power", "y", 2]]]
result.diagnostics // []
```

For a browser bundle, pass the URLs of the two WASM files:

```ts
const am = await createAsciiMath({
  grammarWasm: new URL('./tree-sitter-asciimath.wasm', import.meta.url),
  runtimeWasm: new URL('./web-tree-sitter.wasm', import.meta.url),
});
```

The initial API is asynchronous because `web-tree-sitter` initializes
asynchronously. It is hidden behind `createAsciiMath()` so a synchronous
TypeScript parser can replace the backend later without changing callers.

### CLI

```sh
npm run cli -- to-latex 'x^2'
npm run cli -- to-mathjson 'a/b'
printf 'sqrt x' | npm run cli -- parse
```

Or after `npm run build`: `node dist/cli.js to-latex 'x^2'`.

## Development

```sh
npm test                 # grammar-tree checks + first-slice conversion tests
npm run test:grammar     # only the 26 upstream grammar-tree checks
npm run test:browser     # build and smoke-test the page in headless Chrome
npm run build            # Node dist + browser demo bundle and WASM copies
npm run preview          # serve demo at http://127.0.0.1:4173
npm run corpus:status    # current coverage of the 163-case legacy corpus
```

`test:browser` uses `playwright-core`. It uses `CHROME_PATH` if set, otherwise
a Playwright-cached Chromium or a system Chrome/Chromium. If no browser is
available it reports that clearly instead of skipping silently.

## Next work

The next lowering categories are functions/calculus operators, relation and
set symbols, then matrices and presentation-only constructs. Before adding a
wide set of symbols, replace the initial handwritten dictionary with a
checked-in generated table from the upstream `symbols-config.json`. MathJSON
output only covers nodes with a defined semantic mapping; presentation-only
nodes must not silently disappear from it.
