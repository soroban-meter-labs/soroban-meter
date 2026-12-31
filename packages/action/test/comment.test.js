import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MARKER, upsertPrComment } from '../src/comment.js';

function fakeResponse(status, data = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return data;
    },
  };
}

test('creates a new PR comment with the hidden marker when none exists', async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
    if (init.method === 'GET') return fakeResponse(200, [{ id: 1, body: 'unrelated' }]);
    if (init.method === 'POST') return fakeResponse(201, { id: 42 });
    throw new Error(`unexpected ${init.method}`);
  };

  const logs = [];
  const result = await upsertPrComment({
    token: 'tok',
    repo: 'org/repo',
    prNumber: '12',
    body: '### Diff\nAll good.',
    fetchImpl: fakeFetch,
    log: (msg) => logs.push(msg),
  });

  assert.deepEqual(result, { action: 'created', id: 42 });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].method, 'POST');
  assert.ok(calls[1].body.body.startsWith(MARKER));
  assert.match(calls[1].body.body, /All good\./);
  assert.match(logs[0], /Created PR comment #42/);
});

test('updates an existing PR comment found by the hidden marker', async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
    if (init.method === 'GET') {
      return fakeResponse(200, [
        { id: 10, body: 'other comment' },
        { id: 99, body: `${MARKER}\nold diff` },
      ]);
    }
    if (init.method === 'PATCH') return fakeResponse(200, { id: 99 });
    throw new Error(`unexpected ${init.method}`);
  };

  const result = await upsertPrComment({
    token: 'tok',
    repo: 'org/repo',
    prNumber: '12',
    body: 'new diff',
    fetchImpl: fakeFetch,
    log: () => {},
  });

  assert.deepEqual(result, { action: 'updated', id: 99 });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].method, 'PATCH');
  assert.match(calls[1].url, /\/issues\/comments\/99$/);
  assert.ok(calls[1].body.body.includes(MARKER));
  assert.ok(calls[1].body.body.includes('new diff'));
});

test('skips without failing when write access is denied (403 on fork PR)', async () => {
  const logs = [];
  const fakeFetch = async (_url, init) => {
    if (init.method === 'GET') return fakeResponse(200, []);
    if (init.method === 'POST') return fakeResponse(403, { message: 'Resource not accessible by integration' });
    throw new Error(`unexpected ${init.method}`);
  };

  const result = await upsertPrComment({
    token: 'tok',
    repo: 'org/repo',
    prNumber: '12',
    body: 'diff',
    fetchImpl: fakeFetch,
    log: (msg) => logs.push(msg),
  });

  assert.deepEqual(result, { action: 'skipped', status: 403 });
  assert.match(logs[0], /Skipping PR comment/);
});
