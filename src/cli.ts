#!/usr/bin/env node
import { createAsciiMath } from './ascii-math.js';

const HELP = `Usage:
  asciimath-interop to-latex <formula>
  asciimath-interop to-mathml <formula>

With no formula argument, the formula is read from stdin.
Both commands use the Rust converter compiled to WASM.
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

if (command !== 'to-latex' && command !== 'to-mathml') {
  process.stderr.write(`Unknown command: ${command}\n\n${HELP}`);
  process.exit(2);
}

const input = await readInput(args);
const am = await createAsciiMath();

if (command === 'to-latex') {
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
  const result = am.tryToMathML(input);
  if (result.mathml === null) {
    for (const diagnostic of result.diagnostics) {
      process.stderr.write(
        `${diagnostic.code} at ${diagnostic.span.start}..${diagnostic.span.end}: ${diagnostic.message}\n`,
      );
    }
    process.exit(1);
  }
  process.stdout.write(`${result.mathml}\n`);
}
