const CHECKS = ['cpuInsns', 'readBytes', 'writeBytes', 'readWriteEntries', 'footprintEntries', 'eventBytes'];

/**
 * Compare one measured call with the network's per-transaction limits.
 *
 * @param {import('./parse.js').Measurement} measurement
 * @param {Record<string, number>} limits from `getNetworkLimits`
 * @returns {{ rows: { limit: string, used: number, max: number, pct: number }[], exceeded: object[], unchecked: string[] }}
 *   `unchecked` names the limits this measurement has no value for
 */
export function checkLimits(measurement, limits) {
  const { readOnlyEntries, readWriteEntries } = measurement;
  const footprintKnown = typeof readOnlyEntries === 'number' && typeof readWriteEntries === 'number';
  const used = { ...measurement, footprintEntries: footprintKnown ? readOnlyEntries + readWriteEntries : null };

  const rows = [];
  const unchecked = [];
  for (const limit of CHECKS) {
    if (typeof used[limit] !== 'number' || typeof limits[limit] !== 'number') unchecked.push(limit);
    else rows.push({ limit, used: used[limit], max: limits[limit], pct: (used[limit] / limits[limit]) * 100 });
  }
  return { rows, exceeded: rows.filter((row) => row.used > row.max), unchecked };
}

/**
 * Find the largest size that fits, by binary search. Assumes that if one size does not fit,
 * no larger size fits either.
 *
 * @template {{ fits: boolean }} Probe
 * @param {{ from: number, to: number, probe: (size: number) => Promise<Probe> }} options
 * @returns {Promise<{ largest: number|null, atLargest: Probe|null, smallestFailing: number|null, atFailing: Probe|null, probes: number }>}
 *   `largest` is null when `from` does not fit; `smallestFailing` is null when `to` fits
 */
export async function findCapacity({ from, to, probe }) {
  const first = await probe(from);
  if (!first.fits) return { largest: null, atLargest: null, smallestFailing: from, atFailing: first, probes: 1 };
  if (from === to) return { largest: from, atLargest: first, smallestFailing: null, atFailing: null, probes: 1 };
  const last = await probe(to);
  if (last.fits) return { largest: to, atLargest: last, smallestFailing: null, atFailing: null, probes: 2 };

  let [low, atLow, high, atHigh, probes] = [from, first, to, last, 2];
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    const result = await probe(middle);
    probes += 1;
    if (result.fits) [low, atLow] = [middle, result];
    else [high, atHigh] = [middle, result];
  }
  return { largest: low, atLargest: atLow, smallestFailing: high, atFailing: atHigh, probes };
}
