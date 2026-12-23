import { readFileSync } from 'node:fs';
import { UsageError } from './errors.js';
import { runCommand } from './commands/run.js';
import { showCommand } from './commands/show.js';
import { diffCommand } from './commands/diff.js';
import { capacityCommand } from './commands/capacity.js';

export const HELP = `meter — measure Soroban contract resource usage and fail CI on regressions

Usage:
  meter run <scenarios.json> [--out report.json] [--network testnet] [--rpc-url URL] [--leeway N] [--json]
  meter show <report.json> [--markdown]
  meter diff <base.json> <head.json> [--max-increase 5%] [--metrics cpuInsns,minResourceFee] [--markdown]
  meter capacity <capacity.json> [--network testnet] [--rpc-url URL] [--json]
  meter --help | --version

Exit codes: 0 success, 1 failed scenario, regression or too little capacity, 2 usage or input error, 3 unexpected error.
`;

const COMMANDS = { run: runCommand, show: showCommand, diff: diffCommand, capacity: capacityCommand };

function readVersion() {
  const url = new URL('../package.json', import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8')).version;
}

/**
 * Run the CLI and return its exit code. Nothing here calls process.exit, so it can be tested in-process.
 *
 * @param {string[]} argv arguments after the program name
 * @param {{ stdout?: { write(s: string): unknown }, stderr?: { write(s: string): unknown }, fetchImpl?: typeof fetch, cwd?: string, retryDelayMs?: number }} [io]
 */
export async function main(argv, io = {}) {
  const context = {
    stdout: io.stdout ?? process.stdout,
    stderr: io.stderr ?? process.stderr,
    fetchImpl: io.fetchImpl ?? globalThis.fetch,
    cwd: io.cwd ?? process.cwd(),
    retryDelayMs: io.retryDelayMs,
  };
  const [command, ...rest] = argv;
  try {
    if (command === undefined || command === '--help' || command === '-h' || command === 'help') {
      context.stdout.write(HELP);
      return command === undefined ? 2 : 0;
    }
    if (command === '--version' || command === '-v') {
      context.stdout.write(`${readVersion()}\n`);
      return 0;
    }
    const handler = COMMANDS[command];
    if (!handler) throw new UsageError(`unknown command "${command}" (try: meter --help)`);
    return await handler(rest, context);
  } catch (error) {
    context.stderr.write(`meter: ${error.message}\n`);
    return error instanceof UsageError ? 2 : 3;
  }
}
