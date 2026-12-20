/*
 * Browser builds use wasm-bindgen without a WASI/libc runtime. tree-sitter
 * references these symbols for optional debug logging and timing. They are
 * not part of the AsciiMath conversion algorithm.
 */
#include <stdarg.h>
#include <stddef.h>

typedef struct wasm_shim_FILE FILE;

void abort(void) { __builtin_trap(); }

void __assert_fail(const char *a, const char *f, unsigned l, const char *fn) {
  __builtin_trap();
}

int fprintf(FILE *file, const char *format, ...) { return 0; }

int fputc(int ch, FILE *file) { return ch; }

size_t fwrite(const void *ptr, size_t size, size_t count, FILE *file) {
  return 0;
}

int snprintf(char *buffer, size_t size, const char *format, ...) {
  if (buffer != 0 && size > 0) buffer[0] = 0;
  return 0;
}

int vsnprintf(char *buffer, size_t size, const char *format, va_list args) {
  if (buffer != 0 && size > 0) buffer[0] = 0;
  return 0;
}

int clock_gettime(int clock_id, void *time) {
  char *bytes = (char *)time;
  for (int i = 0; i < 16; i++) bytes[i] = 0;
  return 0;
}
