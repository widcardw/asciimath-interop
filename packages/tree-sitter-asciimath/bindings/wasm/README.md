# Browser WASM binding

This target reuses the Rust parser and `to_latex.rs` conversion core. It does
not use the native C/Node/Python FFI wrappers.

From the repository root:

```sh
./bindings/wasm/build.sh
```

In the monorepo this package is `packages/tree-sitter-asciimath`; run the
command from that directory. From the monorepo root, copy the result into the
JS wrapper with:

```sh
cd packages/tree-sitter-asciimath
WASM_OUT=../../vendor/rust-wasm ./bindings/wasm/build.sh
```

Requirements:

- the Rust target `wasm32-unknown-unknown`;
- `wasm-bindgen` CLI matching the Rust `wasm-bindgen` dependency;
- a C compiler and wasi-libc **headers** (only headers are used; the module
  does not import WASI at runtime);
- an LLVM `ar`/`ranlib` that understands wasm objects.

Override discovery with `WASI_LIBC_INCLUDE`, `LLVM_AR`, `LLVM_RANLIB`,
`CC_wasm32_unknown_unknown`, `CFLAGS_wasm32_unknown_unknown`, and `WASM_OUT`.
On the development machine, install headers with `brew install wasi-libc`;
`LLVM_AR` falls back to the sibling `emsdk/upstream/bin/llvm-ar`.

The browser build uses `wasm-bindgen`'s `web` target. The generated
`asciimath.js` exports:

```js
import init, { toLatex } from './pkg/asciimath.js';
await init();
toLatex('x^2'); // "x^{2}"
```

`toLatex(input)` is a string-to-string call. Parsing and conversion both
remain inside the WASM module; no tree or pointer is passed across the JS
boundary. Errors are returned as JavaScript exceptions with the Rust
converter's message.

The tiny C file `shims.c` supplies unused debug/logging libc symbols for a
libc-free wasm32 build. The allocator wrappers in
`bindings/rust/wasm_alloc.rs` forward tree-sitter's C allocations to Rust's
allocator. Neither changes the conversion algorithm or native bindings.
