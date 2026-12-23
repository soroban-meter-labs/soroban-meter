import { execFile } from 'node:child_process';
import { UsageError } from './errors.js';

const TIMEOUT_MS = 60000;
const ATTEMPTS = 3;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * Run a build command with `{size}` replaced, and return the base64 transaction it prints.
 * The command is started directly, not through a shell, so nothing in it is expanded.
 * It is tried up to 3 times, because it usually talks to the network.
 *
 * @param {string[]} command program followed by its arguments
 * @param {number} size
 * @param {{ cwd: string, retryDelayMs?: number }} options
 * @returns {Promise<string>}
 */
export async function buildTransaction(command, size, { cwd, retryDelayMs = 1000 }) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await buildOnce(command, size, cwd);
    } catch (error) {
      if (attempt === ATTEMPTS) throw error;
      await sleep(retryDelayMs * attempt);
    }
  }
}

function buildOnce([program, ...args], size, cwd) {
  const filled = args.map((arg) => arg.replaceAll('{size}', String(size)));
  return new Promise((resolve, reject) => {
    execFile(program, filled, { cwd, timeout: TIMEOUT_MS, windowsHide: true }, (error, stdout, stderr) => {
      if (error) {
        const detail = stderr.trim().split(/\r?\n/).pop() || (error.killed ? 'timed out' : error.code);
        reject(new UsageError(`build command "${program}" failed at size ${size}: ${detail}`));
        return;
      }
      const transaction = stdout.trim();
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(transaction)) {
        reject(new UsageError(`build command "${program}" did not print only a base64 transaction at size ${size}`));
        return;
      }
      resolve(transaction);
    });
  });
}
