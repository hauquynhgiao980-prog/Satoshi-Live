import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { SatoshiBridge } from '../module/satoshi-live/scripts/bridge.mjs';

const digest = text => createHash('sha256').update(text, 'utf8').digest('hex');

function fixture() {
  const f = { now: 1800000000000, authorized: true, commands: true, actions: true,
    reads: new Map(), writes: [], approvals: [], executions: [], approved: true };
  f.game = { world: { id: 'my-world' }, packs: new Map() };
  f.captureState = ({ now }) => ({ protocol: 'satoshi-live/1', observedAtISO: new Date(now).toISOString(),
    world: { id: 'my-world' }, scene: { id: 'viewed-scene' }, compendiums: [] });
  f.bridge = new SatoshiBridge({ game: f.game, canvas: {}, ui: {}, foundry: {},
    io: { readText: async path => f.reads.get(path) ?? null,
      writeJSON: async (path, data) => f.writes.push({ path, data: JSON.parse(JSON.stringify(data)) }) },
    clientId: 'client', sessionId: 'session', clock: () => f.now,
    isAuthorized: () => f.authorized, commandsEnabled: () => f.commands, actionsEnabled: () => f.actions,
    hashCode: async code => digest(code), captureState: f.captureState,
    confirmAction: async args => { f.approvals.push(args); return f.approved; },
    runCode: async (code, context) => { f.executions.push(code); context.log('done'); return { value: 42 }; },
    resolveDocument: async () => f.document });
  f.request = (overrides = {}) => ({ protocol: 'satoshi-live/1', id: 'test-1', worldId: 'my-world', sessionId: 'session',
    createdAt: f.now, expiresAt: f.now + 60000, op: 'status', args: {}, ...overrides });
  f.send = request => f.reads.set('request.json', JSON.stringify(request));
  f.action = (overrides = {}) => {
    const code = 'return { value: 42 };';
    f.reads.set('actions/inspect.js', code);
    return f.request({ op: 'run_action', args: { filename: 'inspect.js', title: 'Inspect', codeSha256: digest(code) }, ...overrides });
  };
  f.response = () => f.writes.findLast(w => w.path.startsWith('responses/'))?.data;
  return f;
}

test('ordinary observation writes only its status and uses a heartbeat', async () => {
  const f = fixture();
  await f.bridge.publish();
  assert.deepEqual(f.writes.map(w => w.path), ['status.json']);
  f.now += 10000;
  await f.bridge.publish();
  assert.equal(f.writes.length, 1);
  f.now += 21000;
  await f.bridge.publish();
  assert.equal(f.writes.length, 2);
  assert.equal(f.writes[1].data.bridge.maxAgeSeconds, 45);
});

test('leadership shutdown can drain an old upload before a replacement session writes', async () => {
  const f = fixture(); let completeUpload;
  f.bridge.io.writeJSON = () => new Promise(resolve => { completeUpload = resolve; });
  const uploading = f.bridge.publish({ force: true });
  f.authorized = false;
  let drained = false;
  const draining = f.bridge.drainPublications().then(() => { drained = true; });
  await Promise.resolve();
  assert.equal(drained, false);
  assert.equal(await f.bridge.publish({ force: true }), false);
  completeUpload(); await uploading; await draining;
  assert.equal(drained, true);
});

test('forced refresh waits for an older publication and then saves a new snapshot', async () => {
  const f = fixture(); let completeFirst;
  f.bridge.io.writeJSON = async (path, data) => {
    f.writes.push({ path, data: JSON.parse(JSON.stringify(data)) });
    if (f.writes.length === 1) await new Promise(resolve => { completeFirst = resolve; });
  };
  const first = f.bridge.publish();
  f.now += 1000;
  const second = f.bridge.publish({ force: true });
  await Promise.resolve(); assert.equal(f.writes.length, 1);
  completeFirst(); await first; assert.equal(await second, true);
  assert.equal(f.writes.length, 2);
  assert.equal(f.writes[1].data.observedAtISO, new Date(f.now).toISOString());
});

test('foreign world and old browser session never execute or produce a misleading reply', async () => {
  for (const change of [{ worldId: 'other-world' }, { sessionId: 'previous-session' }]) {
    const f = fixture(); f.send(f.action(change));
    await f.bridge.poll();
    assert.equal(f.approvals.length, 0); assert.equal(f.writes.length, 0);
  }
});

test('a stale matching request gets one error and cannot repeat', async () => {
  const f = fixture(); f.send(f.action({ createdAt: f.now - 20000, expiresAt: f.now - 1 }));
  await f.bridge.poll(); await f.bridge.poll();
  assert.equal(f.response().status, 'error');
  assert.equal(f.approvals.length, 0); assert.equal(f.executions.length, 0);
  assert.equal(f.writes.filter(w => w.path.startsWith('responses/')).length, 1);
});

test('diagnostic reply is bound to the exact request and session', async () => {
  const f = fixture(); f.send(f.request()); await f.bridge.poll();
  assert.equal(f.response().id, 'test-1'); assert.equal(f.response().sessionId, 'session');
  assert.equal(f.response().status, 'ok');
  assert.equal(f.response().result.scene.id, 'viewed-scene');
  assert.equal(f.approvals.length, 0);
});

test('approved action executes the exact previewed bytes even if its file changes', async () => {
  const f = fixture(), request = f.action();
  f.bridge.confirmAction = async ({ code }) => {
    f.approvals.push(code); f.reads.set('actions/inspect.js', 'throw new Error("changed");'); return true;
  };
  f.send(request); await f.bridge.poll(); await f.bridge.poll();
  assert.deepEqual(f.executions, ['return { value: 42 };']);
  assert.equal(f.approvals.length, 1); assert.equal(f.response().status, 'ok');
  assert.deepEqual(f.response().result.log, ['done']);
});

test('wrong hash is rejected before approval or execution', async () => {
  const f = fixture(), request = f.action(); request.args.codeSha256 = '0'.repeat(64);
  f.send(request); await f.bridge.poll();
  assert.equal(f.response().error.code, 'HASH_MISMATCH');
  assert.equal(f.approvals.length, 0); assert.equal(f.executions.length, 0);
});

test('No, close and non-boolean approval never execute code', async () => {
  for (const decision of [false, null, undefined, 'yes', { approved: true }]) {
    const f = fixture(); f.approved = decision; f.send(f.action()); await f.bridge.poll();
    assert.equal(f.response().status, 'declined'); assert.equal(f.executions.length, 0);
  }
});

test('expiry, lost GM leadership, or settings changed while reviewing block execution', async () => {
  for (const mutate of [f => { f.now += 61000; }, f => { f.authorized = false; },
    f => { f.actions = false; }, f => { f.commands = false; }, f => { f.game.world.id = 'changed'; }]) {
    const f = fixture(); f.send(f.action());
    f.bridge.confirmAction = async () => { mutate(f); return true; };
    await f.bridge.poll();
    assert.equal(f.response().status, 'error'); assert.equal(f.executions.length, 0);
  }
});

test('approval does not stop snapshots and concurrent polling cannot duplicate execution', async () => {
  const f = fixture(); let approve, reached;
  const ready = new Promise(resolve => { reached = resolve; });
  f.bridge.confirmAction = () => { reached(); return new Promise(resolve => { approve = resolve; }); };
  f.send(f.action()); const first = f.bridge.poll(); await ready;
  assert.equal(await f.bridge.poll(), false);
  await f.bridge.publish({ force: true });
  assert.equal(f.writes.findLast(w => w.path === 'status.json').data.bridge.state, 'awaiting-approval');
  approve(true); await first;
  assert.equal(f.executions.length, 1);
});

test('compendium index pagination returns only the requested page', async () => {
  const f = fixture(); f.game.packs.set('module.items', { documentName: 'Item',
    getIndex: async () => ({ contents: Array.from({ length: 10 }, (_, n) => ({ _id: String(n), name: `Item ${n}` })) }) });
  f.send(f.request({ op: 'get_compendium_index', args: { pack: 'module.items', offset: 3, limit: 2 } }));
  await f.bridge.poll();
  assert.deepEqual(f.response().result.entries.map(e => e._id), ['3','4']);
  assert.equal(f.response().result.nextOffset, 5); assert.equal(f.response().result.total, 10);
});

test('resolved User and Setting documents are never serialized even behind a different UUID', async () => {
  for (const documentName of ['User','Setting']) {
    const f = fixture(); let serialized = false;
    f.document = { documentName, toObject() { serialized = true; return { secret: true }; } };
    f.send(f.request({ op: 'get_document', args: { uuid: 'Actor.example' } }));
    await f.bridge.poll(); assert.equal(f.response().error.code, 'DOCUMENT_NOT_ALLOWED'); assert.equal(serialized, false);
  }
});

test('large document becomes a bounded error reply instead of an oversized upload', async () => {
  const f = fixture(); f.document = { uuid: 'Actor.example', documentName: 'Actor',
    toObject() { return { parts: Array.from({ length: 10 }, () => 'x'.repeat(60000)) }; } };
  f.send(f.request({ op: 'get_document', args: { uuid: 'Actor.example' } }));
  await f.bridge.poll(); assert.equal(f.response().error.code, 'RESPONSE_TOO_LARGE');
  assert.ok(JSON.stringify(f.response()).length < 1000);
});

test('disabled command channel makes no file read or write', async () => {
  const f = fixture(); f.commands = false;
  f.bridge.io.readText = async () => { throw new Error('must not read'); };
  assert.equal(await f.bridge.poll(), false); assert.equal(f.writes.length, 0);
});
