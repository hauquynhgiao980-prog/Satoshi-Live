import test from 'node:test';
import assert from 'node:assert/strict';
import { FoundryFileIO } from '../module/satoshi-live/scripts/transport.mjs';

function fixture() {
  const dirs = new Set(), calls = [];
  const picker = {
    browse: async (_source, target) => ({ target: dirs.has(target) ? target : '' }),
    createDirectory: async (_source, target) => { dirs.add(target); return { path: target }; },
    upload: async (...args) => { calls.push(args); return { path: `${args[1]}/${args[2].name}` }; }
  };
  const io = new FoundryFileIO({ picker, route: path => `/prefix/${path}`,
    fetchImpl: async () => new Response('{}', { status: 200 }) });
  return { io, dirs, calls };
}

test('default fetch retains the browser global receiver', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async function (url, options) {
    if (this !== globalThis) throw new TypeError('Illegal invocation: fetch receiver');
    assert.match(url, /^\/prefix\/satoshi-live\/request.json\?/);
    assert.equal(options.credentials, 'same-origin');
    calls++;
    return new Response('{"ok":true}');
  });
  const io = new FoundryFileIO({ picker: {}, route: path => `/prefix/${path}` });
  assert.equal(await io.readText('request.json'), '{"ok":true}');
  assert.equal(calls, 1);
});

test('directories and uploads remain inside the Satoshi namespace', async () => {
  const f = fixture(); await f.io.prepare(); await f.io.writeJSON('responses/job-1.json', { ok: true });
  assert.deepEqual([...f.dirs], ['satoshi-live','satoshi-live/responses','satoshi-live/actions']);
  const call = f.calls[0]; assert.equal(call[1], 'satoshi-live/responses');
  assert.equal(call[2].name, 'job-1.json'); assert.deepEqual(call[4], { notify: false });
  assert.equal(await call[2].text(), '{"ok":true}');
});

test('path traversal, external URLs and leading slash are rejected', () => {
  const { io } = fixture();
  for (const path of ['../claude-live/cue.json','/etc/passwd','https://example.com/a','actions/%2e%2e/a']) {
    assert.throws(() => io.path(path));
  }
});

test('an absent request is normal, while HTTP errors are surfaced', async () => {
  const { io } = fixture(); io.fetchImpl = async () => new Response(null, { status: 404 });
  assert.equal(await io.readText('request.json'), null);
  io.fetchImpl = async () => new Response(null, { status: 403 });
  await assert.rejects(io.readText('request.json'), /403/);
});

test('streamed response size is enforced even without Content-Length', async () => {
  const { io } = fixture(); io.fetchImpl = async () => new Response('я'.repeat(20));
  await assert.rejects(io.readText('request.json', 30), /размер/);
});

test('UTF-8 BOM is preserved so SHA-256 matches the exact uploaded bytes', async () => {
  const { io } = fixture(); const code = '\uFEFFreturn 1;\r\n';
  io.fetchImpl = async () => new Response(code);
  assert.equal(await io.readText('actions/inspect.js'), code);
});

test('route prefix is preserved and requests never use external credentials', async () => {
  const { io } = fixture(); let actual;
  io.fetchImpl = async (url, options) => { actual = { url, options }; return new Response('{"id":1}'); };
  assert.equal(await io.readText('request.json'), '{"id":1}');
  assert.match(actual.url, /^\/prefix\/satoshi-live\/request.json\?/);
  assert.equal(actual.options.cache, 'no-store'); assert.equal(actual.options.credentials, 'same-origin');
});

test('a failed upload does not claim that a status was saved', async () => {
  const { io } = fixture(); io.picker.upload = async () => ({ error: 'Permission denied' });
  await assert.rejects(io.writeJSON('status.json', {}), /Permission denied/);
});
