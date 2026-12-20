#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="${WASM_OUT:-$ROOT/bindings/wasm/pkg}"
cd "$ROOT"

if [[ -z "${WASI_LIBC_INCLUDE:-}" ]]; then
  WASI_PREFIX="$(brew --prefix wasi-libc 2>/dev/null || true)"
  if [[ -n "$WASI_PREFIX" ]]; then
    WASI_LIBC_INCLUDE="$WASI_PREFIX/share/wasi-sysroot/include/wasm32-wasip1"
  fi
fi
if [[ -z "${WASI_LIBC_INCLUDE:-}" || ! -f "$WASI_LIBC_INCLUDE/stdio.h" ]]; then
  echo "Set WASI_LIBC_INCLUDE to the wasi-libc wasm32-wasip1 include directory." >&2
  exit 1
fi

if [[ -z "${LLVM_AR:-}" ]]; then
  if command -v llvm-ar >/dev/null 2>&1; then
    LLVM_AR="$(command -v llvm-ar)"
  elif [[ -x "$ROOT/../emsdk/upstream/bin/llvm-ar" ]]; then
    LLVM_AR="$ROOT/../emsdk/upstream/bin/llvm-ar"
  elif [[ -x "$ROOT/../../../emsdk/upstream/bin/llvm-ar" ]]; then
    LLVM_AR="$ROOT/../../../emsdk/upstream/bin/llvm-ar"
  fi
fi
if [[ -z "${LLVM_AR:-}" || ! -x "$LLVM_AR" ]]; then
  echo "Set LLVM_AR to an LLVM ar that supports wasm object files (for example from emsdk)." >&2
  exit 1
fi
LLVM_RANLIB="${LLVM_RANLIB:-$(dirname "$LLVM_AR")/llvm-ranlib}"

export CC_wasm32_unknown_unknown="${CC_wasm32_unknown_unknown:-clang}"
export CFLAGS_wasm32_unknown_unknown="${CFLAGS_wasm32_unknown_unknown:--I$WASI_LIBC_INCLUDE -D__wasi__}"
export AR_wasm32_unknown_unknown="$LLVM_AR"
export RANLIB_wasm32_unknown_unknown="$LLVM_RANLIB"

cargo build --lib --release --target wasm32-unknown-unknown --features wasm

mkdir -p "$OUT"
wasm-bindgen \
  target/wasm32-unknown-unknown/release/tree_sitter_asciimath.wasm \
  --target web \
  --out-dir "$OUT" \
  --out-name asciimath
printf '{"type":"module"}\n' > "$OUT/package.json"

echo "WASM binding: $OUT/asciimath.js"
echo "WASM module : $OUT/asciimath_bg.wasm"
