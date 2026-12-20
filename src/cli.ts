#!/usr/bin/env node
import { createAsciiMath } from './parser.js';

const HELP = `Usage:
  asciimath-interop to-latex <formula>
  asciimath-interop to-mathjson <formula>
  asciimath-interop parse <formula>

With no formula argument, the formula is read from stdin.
This first slice understands the original AsciiMath grammar subset listed in
the README. Unsupported syntax exits with code 1 and a diagnostic.
`;

async function readInput(parts: string[]): Promise<string> {
  if (parts.length > 0) return parts.join(' ');
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
}

const [, , command = 'help', ...args] = process.argv;
if (command === '--help' || command === '-h' || command === 'help') {
  process.stdout.write(HELP);
  process.exit(0);
}

if (!['to-latex', 'to-mathjson', 'parse'].includes(command)) {
  process.stderr.write(`Unknown command: ${command}\n\n${HELP}`);
  process.exit(2);
}

const input = await readInput(args);
const am = await createAsciiMath();
const result = am.parse(input);

if (result.diagnostics.length > 0) {
  for (const diagnostic of result.diagnostics) {
    process.stderr.write(
      `${diagnostic.code} at ${diagnostic.span.start}..${diagnostic.span.end}: ${diagnostic.message}\n`,
    );
  }
  process.exit(1);
}

if (command === 'to-latex') process.stdout.write(`${result.latex}\n`);
else if (command === 'to-mathjson') process.stdout.write(`${JSON.stringify(result.mathJson, null, 2)}\n`);
else process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
