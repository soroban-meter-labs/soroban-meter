import { parseArgs } from 'node:util';
import { resolve } from 'node:path';
import { checkLimits, findCapacity, parseSimulation } from '@soroban-meter/core';
import { getNetworkLimits, resolveRpcUrl, simulateTransaction } from '@soroban-meter/rpc';
import { formatNumber, renderTable } from '@soroban-meter/report';
import { buildTransaction } from '../build-transaction.js';
import { UsageError } from '../errors.js';
import { readJson } from '../io.js';

// Simulated CPU can be lower than what execution needs, so a result this close to the limit is flagged.
const CPU_WARNING_PCT = 80;

const isSize = (value) => Number.isInteger(value) && value >= 0;

function loadCapacity(path) {
  const config = readJson(path);
  if (!Array.isArray(config?.capacity) || config.capacity.length === 0) {
    throw new UsageError(`${path}: "capacity" must be a non-empty array`);
  }
  const seen = new Set();
  const entries = config.capacity.map((entry, index) => {
    const { name, from = 1, to, atLeast = null, build } = entry ?? {};
    if (typeof name !== 'string' || name === '') throw new UsageError(`${path}: capacity[${index}] needs a "name"`);
    if (seen.has(name)) throw new UsageError(`${path}: duplicate capacity name "${name}"`);
    seen.add(name);
    if (!isSize(from) || !isSize(to) || from > to) {
      throw new UsageError(`${path}: "${name}" needs whole numbers "from" and "to", with "from" not above "to"`);
    }
    if (atLeast !== null && (!isSize(atLeast) || atLeast < from || atLeast > to)) {
      throw new UsageError(`${path}: "${name}" needs "atLeast" between "from" and "to"`);
    }
    if (!Array.isArray(build) || build.length === 0 || !build.every((part) => typeof part === 'string' && part !== '')) {
      throw new UsageError(`${path}: "${name}" needs "build", an array with a program and its arguments`);
    }
    if (!build.slice(1).some((arg) => arg.includes('{size}'))) {
      throw new UsageError(`${path}: "${name}" needs {size} in one of the "build" arguments`);
    }
    return { name, from, to, atLeast, build };
  });
  return { ...config, entries };
}

function reasonFor(probe) {
  if (probe.error) return `simulation failed: ${probe.error}`;
  return probe.exceeded
    .map((row) => `${row.limit} ${formatNumber(row.used)} is over the limit of ${formatNumber(row.max)}`)
    .join('; ');
}

function renderText({ name, from, to, atLeast, passed, largest, smallestFailing, reason, simulations, limits, unchecked }) {
  const lines = [name];
  if (largest === null) {
    lines.push(`  does not fit even at ${from}: ${reason}`);
  } else {
    const end = smallestFailing === null ? ', the largest size searched' : '';
    lines.push(`  fits up to ${formatNumber(largest)}${end} (searched ${from} to ${to}, ${simulations} simulations)`);
    if (smallestFailing !== null) lines.push(`  ${formatNumber(smallestFailing)} does not fit: ${reason}`);
    const rows = limits.map((row) => [row.limit, formatNumber(row.used), formatNumber(row.max), `${row.pct.toFixed(1)}%`]);
    lines.push('', renderTable([`at ${largest}`, 'used', 'limit', 'share'], rows).replace(/^/gm, '  '));
    if (limits.some((row) => row.limit === 'cpuInsns' && row.pct >= CPU_WARNING_PCT)) {
      lines.push('', '  warning: CPU is close to the limit, and execution can need more than simulation reports');
    }
  }
  if (unchecked.length > 0) lines.push('', `  warning: not checked, because the RPC gave no value: ${unchecked.join(', ')}`);
  if (atLeast !== null) lines.push('', `  ${passed ? 'OK' : 'TOO SMALL'}: must fit at least ${formatNumber(atLeast)}`);
  return `${lines.join('\n')}\n`;
}

export async function capacityCommand(args, io) {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: { 'rpc-url': { type: 'string' }, network: { type: 'string' }, json: { type: 'boolean' } },
    });
  } catch (error) {
    throw new UsageError(error.message);
  }
  const { values, positionals } = parsed;
  if (positionals.length !== 1) throw new UsageError('usage: meter capacity <capacity.json> [options]');

  const config = loadCapacity(resolve(io.cwd, positionals[0]));
  const network = values.network ?? config.network ?? 'testnet';
  let rpcUrl;
  try {
    rpcUrl = resolveRpcUrl({ network, rpcUrl: values['rpc-url'] ?? config.rpcUrl });
  } catch (error) {
    throw new UsageError(error.message);
  }
  const rpc = { rpcUrl, fetchImpl: io.fetchImpl, retryDelayMs: io.retryDelayMs };
  const networkLimits = await getNetworkLimits(rpc);

  const results = [];
  for (const { name, from, to, atLeast, build } of config.entries) {
    // An RPC failure is not caught: it says nothing about whether a size fits.
    const measure = async (size) => {
      const transaction = await buildTransaction(build, size, { cwd: io.cwd, retryDelayMs: io.retryDelayMs });
      const measurement = parseSimulation(await simulateTransaction({ ...rpc, transaction }));
      if (!measurement.ok) return { fits: false, error: measurement.error, rows: [], exceeded: [], unchecked: [] };
      const check = checkLimits(measurement, networkLimits);
      return { ...check, error: null, fits: check.exceeded.length === 0 };
    };
    const probe = async (size) => {
      const result = await measure(size);
      io.stderr.write(`${name}: ${size} ${result.fits ? 'fits' : 'does not fit'}\n`);
      return result;
    };
    const found = await findCapacity({ from, to, probe });
    const result = {
      name,
      from,
      to,
      atLeast,
      passed: found.largest !== null && (atLeast === null || found.largest >= atLeast),
      largest: found.largest,
      smallestFailing: found.smallestFailing,
      reason: found.atFailing ? reasonFor(found.atFailing) : null,
      simulations: found.probes,
      limits: (found.atLargest ?? found.atFailing).rows,
      unchecked: (found.atLargest ?? found.atFailing).unchecked,
    };
    // Printed as soon as it is known, so a later failure does not lose it.
    if (!values.json) io.stdout.write(`${results.length > 0 ? '\n' : ''}${renderText(result)}`);
    results.push(result);
  }

  const { latestLedger, ...limits } = networkLimits;
  if (values.json) {
    const output = { version: 1, tool: 'soroban-meter', network, latestLedger, networkLimits: limits, capacity: results };
    io.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  }
  return results.every((result) => result.passed) ? 0 : 1;
}
