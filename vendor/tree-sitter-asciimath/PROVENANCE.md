# Upstream grammar snapshot

Copied from `tree-sitter-asciimath` at commit
`d035a190fe677d2553f88d027ff61c0c6921bf55` (2025-12-28) so the new package
can validate parsing without depending on the old checkout's runtime bindings.

Copied files: `grammar.js`, `identifiers/`, `tree-sitter.json`,
`symbols-config.json`, `scripts/generate-symbols.js`, `LICENSE`, `test/`, and
the generated `tree-sitter-asciimath.wasm`. The old checkout's generated C
parser, native bindings, Rust converter and multi-language build files are not
part of this snapshot.

The grammar tests in `test/corpus/` originally validate `grammar.js` with the
tree-sitter CLI. This package also runs them through `web-tree-sitter` against
the bundled WASM; see `test/grammar.test.ts`.
