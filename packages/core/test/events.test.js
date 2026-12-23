import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countEventBytes, parseSimulation } from '../src/index.js';
import { makeTransactionData } from './helpers.js';

const payout = JSON.parse(readFileSync(new URL('./fixtures/testnet-payout-events.json', import.meta.url), 'utf8'));

// DiagnosticEvent: success flag, ext, optional contract id, type, then the body.
function event({ success = 1, type = 1, contractId = true, bodyBytes = 8 }) {
  const head = Buffer.alloc(12 + (contractId ? 32 : 0) + 4);
  head.writeUInt32BE(success, 0);
  head.writeUInt32BE(contractId ? 1 : 0, 8);
  head.writeUInt32BE(type, head.length - 4);
  return Buffer.concat([head, Buffer.alloc(bodyBytes)]).toString('base64');
}

test('counts contract events and the return value of a real testnet simulation', () => {
  assert.equal(countEventBytes(payout.result), payout.eventBytes);
});

test('counts system and contract events without the success flag, and skips diagnostics', () => {
  const contract = event({ type: 1 });
  const system = event({ type: 0, contractId: false });
  const diagnostic = event({ type: 2 });
  assert.equal(countEventBytes({ events: [contract, system, diagnostic] }), 52 + 20);
});

test('skips events from calls that failed and were rolled back', () => {
  assert.equal(countEventBytes({ events: [event({ success: 0 })] }), 0);
});

test('returns null when the RPC gives no events or unreadable ones', () => {
  assert.equal(countEventBytes({}), null);
  assert.equal(countEventBytes({ events: ['AAAA'] }), null);
  assert.equal(countEventBytes({ events: [event({ type: 9 })] }), null);
  assert.equal(countEventBytes({ events: [42] }), null);
});

test('parseSimulation reports eventBytes, and null for a failed call', () => {
  const transactionData = makeTransactionData({ instructions: 1, readBytes: 2, writeBytes: 3 });
  assert.equal(parseSimulation({ transactionData, ...payout.result }).eventBytes, payout.eventBytes);
  assert.equal(parseSimulation({ transactionData }).eventBytes, null);
  assert.equal(parseSimulation({ error: 'boom' }).eventBytes, null);
});
