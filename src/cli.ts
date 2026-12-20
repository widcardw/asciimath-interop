#!/usr/bin/env node
import { createAsciiMath } from './ascii-math.js';

const HELP = `Usage:
  asciimath-interop to-latex <formula>
  asciimath-interop to-mathjson <formula>

With no formula argument, the formula is read from stdin.
to-latex uses the Rust converter compiled to WASM. to-mathjson uses the
separate, optional TypeScript semantic lowering and currently supports less.
An error exits with code 1 and a diagnostic.
`;

async function readInput(parts: string[]): Promise<string> {
  if (parts.length > 0) return parts.join(' ');
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks)
    .toString('utf8')
    .replace(/\r?\n$/, '');
}

const [, , command = 'help', ...args] = process.argv;
if (command === '--help' || command === '-h' || command === 'help') {
  process.stdout.write(HELP);
  process.exit(0);
}

if (!['to-latex', 'to-mathjson'].includes(command)) {
  process.stderr.write(`Unknown command: ${command}\n\n${HELP}`);
  process.exit(2);
}

const input = await readInput(args);
if (command === 'to-latex') {
  const am = await createAsciiMath();
  const result = am.tryToLatex(input);
  if (result.latex === null) {
    for (const diagnostic of result.diagnostics) {
      process.stderr.write(
        `${diagnostic.code} at ${diagnostic.span.start}..${diagnostic.span.end}: ${diagnostic.message}\n`,
      );
    }
    process.exit(1);
  }
  process.stdout.write(`${result.latex}\n`);
} else {
  const { createMathJsonConverter } = await import('./mathjson.js');
  const converter = await createMathJsonConverter();
  const result = converter.tryToMathJSON(input);
  if (result.mathJson === null) {
    for (const diagnostic of result.diagnostics) {
      process.stderr.write(
        `${diagnostic.code} at ${diagnostic.span.start}..${diagnostic.span.end}: ${diagnostic.message}\n`,
      );
    }
    process.exit(1);
  }
  process.stdout.write(`${JSON.stringify(result.mathJson, null, 2)}\n`);
}
