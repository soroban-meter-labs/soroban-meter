import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as rpc from '../src/index.js';

const KEYED = 'https://user:SECRETPW@rpc.example/v1/SECRETKEY?token=SECRETTOKEN';

const failure = (options) =>
  rpc.simulateTransaction({ transaction: 'AAAA', retries: 0, ...options }).then(
    () => assert.fail('expected a rejection'),
    (error) => error,
  );

const reply = (status, text) => async () => ({ status, ok: status === 200, text: async () => text });

test('redactUrl keeps the protocol and host and hides everything else', () => {
  assert.equal(rpc.redactUrl('https://user:pw@rpc.example/v1/KEY?x=1'), 'https://rpc.example/***');
  assert.equal(rpc.redactUrl('https://rpc.example/?key=1'), 'https://rpc.example/***');
  assert.equal(rpc.redactUrl('https://user@rpc.example'), 'https://rpc.example/***');
  assert.equal(rpc.redactUrl('https://rpc.example/#KEY'), 'https://rpc.example/***');
  assert.equal(rpc.redactUrl('http://localhost:8000/rpc'), 'http://localhost:8000/***');
});

test('redactUrl leaves a URL with nothing to hide unchanged', () => {
  for (const url of ['https://soroban-testnet.stellar.org', 'https://rpc.example/', 'http://localhost:8000']) {
    assert.equal(rpc.redactUrl(url), url);
  }
});

test('redactUrl never returns text it cannot parse', () => {
  assert.equal(rpc.redactUrl('not a url/SECRETKEY'), '***');
});

test('URL validation errors do not repeat the URL', async () => {
  const invalid = await failure({ rpcUrl: 'not a url/SECRETKEY' });
  assert.match(invalid.message, /invalid RPC URL/);
  assert.doesNotMatch(invalid.message, /SECRET/);

  const protocol = await failure({ rpcUrl: 'ftp://x.test/SECRETKEY' });
  assert.match(protocol.message, /must be http\(s\)/);
  assert.doesNotMatch(protocol.message, /SECRET/);
});

test('a real fetch error for a URL with credentials does not leak it, not even in the stack', async () => {
  const error = await failure({ rpcUrl: KEYED });
  assert.match(error.message, /network error/);
  assert.doesNotMatch(`${error.message}\n${error.stack}`, /SECRET/);
});

test('text echoed by the server is stripped of parts of the URL', async () => {
  const rpcUrl = 'https://rpc.example/v1/SECRETKEY?token=SECRETTOKEN';
  const replies = [
    'Cannot POST /v1/SECRETKEY?token=SECRETTOKEN',
    'unknown project SECRETKEY',
    JSON.stringify({ error: { code: -1, message: 'bad token SECRETTOKEN' } }),
  ];
  for (const text of replies) {
    const error = await failure({ rpcUrl, fetchImpl: reply(200, text) });
    assert.match(error.message, /\*\*\*/);
    assert.doesNotMatch(error.message, /SECRET/);
  }
});

test('the request still goes to the full URL', async () => {
  let requested;
  const fetchImpl = async (url) => {
    requested = String(url);
    return { status: 200, ok: true, text: async () => '{"result":{}}' };
  };
  await rpc.simulateTransaction({ rpcUrl: KEYED, transaction: 'AAAA', fetchImpl });
  assert.equal(requested, KEYED);
});

test('a key that crosses the end of the body snippet is not partly shown', async () => {
  const error = await failure({
    rpcUrl: 'https://rpc.example/v1/SECRETKEY',
    fetchImpl: reply(200, `${'x'.repeat(194)}SECRETKEY`),
  });
  assert.doesNotMatch(error.message, /SECRET/);
});
