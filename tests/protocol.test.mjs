import test from "node:test";
import assert from "node:assert/strict";
import {
  PROTOCOL, MAX_REQUEST_BYTES, MAX_ACTION_BYTES,
  validateRequest, safeId, sanitizeJSON, stableStringify,
} from "../module/satoshi-live/scripts/protocol.mjs";

const context = { worldId: "workshop", sessionId: "current-session", now: 1000000 };
function request(overrides = {}) {
  return {
    protocol: PROTOCOL, id: "command-1", worldId: context.worldId,
    sessionId: context.sessionId, createdAt: context.now, expiresAt: context.now + 60000,
    op: "status", args: {}, ...overrides,
  };
}
function rejects(value, code) {
  assert.throws(() => validateRequest(value, context), error => error instanceof Error && error.code === code);
}
function plain(value) { return JSON.parse(JSON.stringify(value)); }

test("protocol constants and ID path boundaries", () => {
  assert.equal(PROTOCOL, "satoshi-live/1");
  assert.equal(MAX_REQUEST_BYTES, 32768);
  assert.equal(MAX_ACTION_BYTES, 65536);
  for (const value of ["a", "A0_-z", "a".repeat(80)]) assert.equal(safeId(value), true);
  for (const value of ["", "_a", "-a", "../a", "a/b", "a\\b", "a.js", "а", "a".repeat(81), 123, null]) {
    assert.equal(safeId(value), false);
  }
});

test("accepts JSON and object envelopes and returns an independent normalized request", () => {
  const raw = request();
  assert.deepEqual(validateRequest(JSON.stringify(raw), context), raw);
  const result = validateRequest(raw, context);
  assert.deepEqual(result, raw);
  assert.notEqual(result, raw);
  assert.notEqual(result.args, raw.args);
  rejects("{broken", "INVALID_JSON");
  rejects([], "INVALID_REQUEST");
  rejects(request({ unexpected: true }), "INVALID_REQUEST");
  rejects(request({ protocol: "other/1" }), "UNSUPPORTED_PROTOCOL");
  rejects(request({ op: "eval" }), "UNKNOWN_OPERATION");
  rejects(request({ args: { code: "doAnything()" } }), "INVALID_ARGUMENTS");
});

test("stale requests, another world and an earlier session are rejected", () => {
  rejects(request({ expiresAt: context.now }), "REQUEST_EXPIRED");
  rejects(request({ createdAt: context.now - 200000, expiresAt: context.now - 1 }), "REQUEST_EXPIRED");
  rejects(request({ worldId: "nepreklonny" }), "WORLD_MISMATCH");
  rejects(request({ sessionId: "previous-session" }), "SESSION_MISMATCH");
  assert.throws(() => validateRequest(request(), { ...context, now: NaN }), { code: "INVALID_CONTEXT" });
});

test("TTL and clock-skew boundaries are enforced", () => {
  validateRequest(request({ expiresAt: context.now + 120000 }), context);
  rejects(request({ expiresAt: context.now + 120001 }), "INVALID_TTL");
  rejects(request({ createdAt: context.now + 1000, expiresAt: context.now + 500 }), "INVALID_TTL");
  validateRequest(request({ createdAt: context.now + 5000 }), context);
  rejects(request({ createdAt: context.now + 5001 }), "REQUEST_FROM_FUTURE");
  for (const value of ["1000000", NaN, Infinity, null]) {
    rejects(request({ createdAt: value }), "INVALID_TIMESTAMP");
    rejects(request({ expiresAt: value }), "INVALID_TIMESTAMP");
  }
});

test("wire byte limit counts UTF-8 bytes and includes JSON whitespace", () => {
  const json = JSON.stringify(request());
  validateRequest(" ".repeat(MAX_REQUEST_BYTES - Buffer.byteLength(json)) + json, context);
  rejects(" ".repeat(MAX_REQUEST_BYTES - Buffer.byteLength(json) + 1) + json, "REQUEST_TOO_LARGE");
  const largeWorld = "я".repeat(17000);
  const raw = JSON.stringify(request({ worldId: largeWorld }));
  assert.ok(raw.length < MAX_REQUEST_BYTES);
  assert.ok(Buffer.byteLength(raw) > MAX_REQUEST_BYTES);
  rejects(raw, "REQUEST_TOO_LARGE");
});

test("compendium index normalizes defaults, deduplicates safe fields and accepts paging boundaries", () => {
  assert.deepEqual(validateRequest(request({ op: "get_compendium_index", args: { pack: " world.test " } }), context).args,
    { pack: "world.test", fields: [], limit: 100, offset: 0 });
  const args = { pack: "world.test", fields: ["name", "system.details.level", "flags.satoshi-live.role", "name", "_id"], limit: 500, offset: 100000 };
  assert.deepEqual(validateRequest(request({ op: "get_compendium_index", args }), context).args,
    { ...args, fields: ["name", "system.details.level", "flags.satoshi-live.role", "_id"] });
  for (const patch of [{ limit: 0 }, { limit: 501 }, { limit: 1.5 }, { offset: -1 }, { offset: 100001 }, { offset: "0" }, { pack: " " }, { pack: "a".repeat(201) }]) {
    rejects(request({ op: "get_compendium_index", args: { pack: "world.test", ...patch } }), "INVALID_ARGUMENTS");
  }
});

test("field names cannot traverse prototypes or contain selectors", () => {
  for (const field of ["__proto__", "system.constructor.name", "prototype.x", "a..b", "a[0]", "a/b", "a()", " a", "a".repeat(201)]) {
    rejects(request({ op: "get_compendium_index", args: { pack: "world.test", fields: [field] } }), "INVALID_ARGUMENTS");
  }
  rejects(request({ op: "get_compendium_index", args: { pack: "world.test", fields: Array(9).fill("name") } }), "INVALID_ARGUMENTS");
  rejects(request({ op: "get_compendium_index", args: { pack: "world.test", fields: Array(1) } }), "INVALID_ARGUMENTS");
});

test("document UUIDs exclude User and Setting and do not accept paths or relative UUIDs", () => {
  for (const uuid of ["Actor.actor1", "Scene.scene1.Token.token1", "Compendium.world.monsters.Actor.actor1"]) {
    assert.equal(validateRequest(request({ op: "get_document", args: { uuid } }), context).args.uuid, uuid);
  }
  for (const uuid of ["User.user1", "Setting.secret", "user.user1", "Compendium.world.pack.Setting.secret"]) {
    rejects(request({ op: "get_document", args: { uuid } }), "DOCUMENT_FORBIDDEN");
  }
  for (const uuid of ["", ".Item.item1", "Actor", "../Config/key", "https://example.test/Actor.x", "Actor." + "a".repeat(300)]) {
    rejects(request({ op: "get_document", args: { uuid } }), "INVALID_ARGUMENTS");
  }
});

test("actions require a path-safe JS filename and a complete content hash", () => {
  const args = { filename: "create-items.js", codeSha256: "A".repeat(64), title: " Create items " };
  assert.deepEqual(validateRequest(request({ op: "run_action", args }), context).args,
    { filename: "create-items.js", codeSha256: "a".repeat(64), title: "Create items" });
  assert.equal(validateRequest(request({ op: "run_action", args: { ...args, title: undefined } }), context).args.title, args.filename);
  for (const filename of ["../test.js", "nested/test.js", "a\\test.js", "a.mjs", "a.JS", ".hidden.js", "a%2fb.js", "a".repeat(98) + ".js"]) {
    rejects(request({ op: "run_action", args: { ...args, filename } }), "INVALID_ARGUMENTS");
  }
  for (const codeSha256 of [undefined, "", "a".repeat(63), "a".repeat(65), "g".repeat(64)]) {
    rejects(request({ op: "run_action", args: { ...args, codeSha256 } }), "INVALID_ARGUMENTS");
  }
  rejects(request({ op: "run_action", args: { ...args, title: "a".repeat(161) } }), "INVALID_ARGUMENTS");
});

test("validation does not invoke object or array getters or toJSON", () => {
  let calls = 0;
  const raw = request();
  Object.defineProperty(raw, "id", { enumerable: true, get() { calls++; return "id"; } });
  rejects(raw, "INVALID_REQUEST");
  const withToJSON = request({ toJSON() { calls++; return request(); } });
  rejects(withToJSON, "INVALID_REQUEST");
  const selectedFields = ["name"];
  Object.defineProperty(selectedFields, "0", { get() { calls++; return "name"; } });
  rejects(request({ op: "get_compendium_index", args: { pack: "world.test", fields: selectedFields } }), "INVALID_ARGUMENTS");
  assert.equal(calls, 0);
});

test("failed inspection rejects with a protocol code without evaluating thrown accessors", () => {
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  rejects(revoked.proxy, "INVALID_REQUEST");
  const selectedFields = Proxy.revocable([], {});
  selectedFields.revoke();
  rejects(request({ op: "get_compendium_index", args: { pack: "world.test", fields: selectedFields.proxy } }), "INVALID_ARGUMENTS");
  let calls = 0;
  const thrown = { get code() { calls++; return "INVALID_REQUEST"; } };
  rejects(new Proxy({}, { getPrototypeOf() { throw thrown; } }), "INVALID_REQUEST");
  assert.equal(calls, 0);
  assert.equal(sanitizeJSON(revoked.proxy), "[Uninspectable]");
});

test("sanitizer marks cycles while preserving repeated, non-circular references", () => {
  const shared = { x: 1 };
  const raw = { first: shared, second: shared };
  raw.self = raw;
  raw.array = [raw];
  assert.deepEqual(plain(sanitizeJSON(raw)), {
    first: { x: 1 }, second: { x: 1 }, self: "[Circular]", array: ["[Circular]"],
  });
});

test("sanitizer never calls getters or toJSON and removes pollution keys", () => {
  let calls = 0;
  const raw = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"x":1},"prototype":{},"value":5}');
  Object.defineProperty(raw, "accessor", { enumerable: true, get() { calls++; throw new Error("must not run"); } });
  raw.toJSON = () => { calls++; throw new Error("must not run"); };
  const clean = sanitizeJSON(raw);
  assert.equal(Object.getPrototypeOf(clean), null);
  assert.deepEqual(plain(clean), { value: 5, accessor: "[Accessor]", toJSON: "[Function]" });
  assert.equal(calls, 0);
  assert.equal({}.polluted, undefined);
});

test("sanitizer bounds depth, total entries and string length, including sparse arrays", () => {
  assert.deepEqual(plain(sanitizeJSON({ child: { value: 1 } }, { maxDepth: 1 })), { child: "[MaxDepth]" });
  assert.deepEqual(plain(sanitizeJSON({ a: 1, b: 2, c: 3 }, { maxEntries: 2 })), { a: 1, b: 2, "[Truncated]": "[MaxEntries]" });
  assert.deepEqual(sanitizeJSON([1, 2, 3], { maxEntries: 2 }), [1, 2, "[MaxEntries]"]);
  assert.equal(sanitizeJSON("abcdef", { maxStringLength: 4 }), "abc…");
  assert.equal(sanitizeJSON("abcdef", { maxStringLength: 0 }), "");
  assert.deepEqual(sanitizeJSON(Array(2)), [null, null]);
  assert.throws(() => sanitizeJSON({}, { maxEntries: -1 }), TypeError);
});

test("sanitizer produces valid JSON for non-JSON primitives and hostile inspection", () => {
  assert.deepEqual(plain(sanitizeJSON([undefined, NaN, Infinity, -Infinity, 12n, Symbol("s"), () => 1])),
    [null, null, null, null, "12", "[Symbol]", "[Function]"]);
  const proxy = new Proxy({}, { ownKeys() { throw new Error("private"); } });
  assert.equal(sanitizeJSON(proxy), "[Uninspectable]");
});

test("stableStringify sorts keys recursively and retains array order without evaluating hooks", () => {
  const a = { z: [{ y: 1, a: 2 }, "last"], "2": true, "10": false, a: 1 };
  const b = { a: 1, "10": false, z: [{ a: 2, y: 1 }, "last"], "2": true };
  assert.equal(stableStringify(a), stableStringify(b));
  assert.equal(stableStringify(a), '{"10":false,"2":true,"a":1,"z":[{"a":2,"y":1},"last"]}');
  const cycle = { b: 1 }; cycle.a = cycle;
  assert.equal(stableStringify(cycle), '{"a":"[Circular]","b":1}');
  let calls = 0;
  const hooks = { get value() { calls++; return 1; }, toJSON() { calls++; return 1; } };
  assert.equal(stableStringify(hooks), '{"toJSON":"[Function]","value":"[Accessor]"}');
  assert.equal(calls, 0);
});
