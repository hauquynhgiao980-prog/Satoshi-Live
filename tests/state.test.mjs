import test from "node:test";
import assert from "node:assert/strict";
import {collectState} from "../module/satoshi-live/scripts/state.mjs";

const NOW = Date.parse("2026-12-01T12:34:56.789Z");
const defaults = {now: NOW, document: null, window: null};
const collect = input => collectState({...defaults, ...input});
const dict = values => Object.fromEntries(values.map((value, i) => [String(i), value]));
const map = values => new Map(values.map((value, i) => [String(i), value]));

function application(id, extra = {}) {
  return {id, title: `Window ${id}`, rendered: true, hasFrame: true, minimized: false, element: {isConnected: true}, ...extra};
}

function freezeTree(value, seen = new Set()) {
  if (value === null || typeof value !== "object" || seen.has(value)) return value;
  seen.add(value);
  if (value instanceof Map) for (const item of value.values()) freezeTree(item, seen);
  for (const descriptor of Object.values(Object.getOwnPropertyDescriptors(value))) {
    if ("value" in descriptor) freezeTree(descriptor.value, seen);
  }
  return Object.freeze(value);
}

function failGetter(object, key, report = () => {}) {
  Object.defineProperty(object, key, {enumerable: true, get() { report(); throw new Error(`unavailable ${key}`); }});
  return object;
}

test("v13 ApplicationV2 registry and legacy windows are combined, deduplicated and filtered", () => {
  const open = application("actor-sheet", {title: "Captain"});
  const legacy = application("legacy-sheet", {_minimized: true, minimized: undefined, element: {0: {isConnected: true}, length: 1}});
  const snapshot = collect({
    foundry: {applications: {
      instances: map([
        open,
        application("closed", {rendered: false}),
        application("detached", {element: {isConnected: false}}),
        application("closing", {state: 9}),
        application("sidebar", {hasFrame: false}),
        application("no-frame", {options: {window: {frame: false}}}),
        application("minimized", {minimized: true}),
        application("dialog", {title: "Confirm", state: 2})
      ]),
      api: {ApplicationV2: {RENDER_STATES: {CLOSING: 9, CLOSED: 10, ERROR: -3}, instances: map([application("wrong-registry")])}}
    }},
    ui: {windows: dict([
      open, application("actor-sheet"), legacy,
      application("legacy-closing", {closing: true}),
      application("legacy-inline", {popOut: false}),
      application("legacy-detached", {element: {0: {isConnected: false}, length: 1}}),
      application("legacy-empty", {element: {length: 0}})
    ])}
  });
  assert.deepEqual(snapshot.openWindows.map(w => w.id), ["actor-sheet", "minimized", "dialog", "legacy-sheet"]);
  assert.deepEqual(snapshot.openWindows[0], {id: "actor-sheet", title: "Captain", type: "ApplicationV2", minimized: false});
  assert.equal(snapshot.openWindows[1].minimized, true);
  assert.equal(snapshot.openWindows[3].type, "Application");
  assert.equal(snapshot.openWindows[3].minimized, true);
  assert.equal(snapshot.truncated.openWindows, false);
});

test("closed V2 states use the application's public render-state constants", () => {
  class CustomApplication { static RENDER_STATES = {CLOSED: 40}; }
  const closed = new CustomApplication();
  Object.assign(closed, application("closing-v2", {state: 40}));
  const snapshot = collect({foundry: {applications: {instances: map([closed, application("open")])}}});
  assert.deepEqual(snapshot.openWindows.map(w => w.id), ["open"]);
});

test("a not-ready canvas neither reports a stale view nor touches its scene, tokens or renderer", () => {
  let forbiddenReads = 0;
  const canvas = {ready: false};
  for (const field of ["scene", "dimensions", "tokens", "stage", "screenDimensions"]) failGetter(canvas, field, () => forbiddenReads++);
  const snapshot = collect({canvas, game: {scenes: {active: {id: "active", name: "Players' scene"}}}});
  assert.equal(snapshot.canvasReady, false);
  assert.equal(snapshot.scene, null);
  assert.deepEqual(snapshot.activeScene, {id: "active", name: "Players' scene"});
  assert.deepEqual(snapshot.selectedTokens, []);
  assert.equal(snapshot.viewport.canvas, null);
  assert.equal(forbiddenReads, 0);
});

test("viewed scene is distinct from active scene; metadata, selections and viewport are projected", () => {
  const snapshot = collect({
    clientId: "client-1", sessionId: "session-1",
    game: {
      version: "13.351",
      world: {id: "test-world", title: "Test World"},
      system: {id: "system", title: "Example", version: "1.2.3"},
      user: {id: "gm", name: "GM", isGM: true},
      users: map([
        {id: "gm", name: "GM", active: true, isGM: true, character: null},
        {id: "player", name: "Player", active: true, isGM: false, character: {id: "actor", name: "Hero", system: {secret: true}}},
        {id: "offline", name: "Offline", active: false, isGM: false}
      ]),
      scenes: {active: {id: "active-scene", name: "Active"}},
      modules: map([{id: "on", title: "Active module", version: "1", active: true}, {id: "off", active: false}]),
      combat: {round: 0, turn: 0, started: false}
    },
    canvas: {
      ready: true,
      scene: {id: "viewed-scene", name: "GM preview", active: false, tokens: map([{}, {}]), walls: [], grid: {type: 1, size: 100, distance: 5, units: "ft"}},
      dimensions: {width: 2400, height: 1400, sceneWidth: 2000, sceneHeight: 1000, sceneX: 200, sceneY: 200},
      tokens: {controlled: [{id: "token", name: "Hero", document: {system: {secret: true}}}]},
      screenDimensions: [1200, 800], stage: {pivot: {x: 400, y: 200}, scale: {x: 0.75}}
    },
    ui: {sidebar: {tabGroups: {primary: "compendium"}, activeTab: "stale-legacy-tab"}},
    window: {innerWidth: 1280, innerHeight: 900, devicePixelRatio: 2}
  });
  assert.equal(snapshot.protocol, "satoshi-live/1");
  assert.equal(snapshot.observedAtISO, "2026-12-01T12:34:56.789Z");
  assert.equal(snapshot.clientId, "client-1");
  assert.equal(snapshot.sessionId, "session-1");
  assert.deepEqual(snapshot.foundry, {version: "13.351"});
  assert.deepEqual(snapshot.gm, {id: "gm", name: "GM"});
  assert.equal(snapshot.scene.id, "viewed-scene");
  assert.equal(snapshot.activeScene.id, "active-scene");
  assert.equal(snapshot.scene.active, false);
  assert.equal(snapshot.scene.counts.tokens, 2);
  assert.equal(snapshot.scene.counts.walls, 0);
  assert.equal(snapshot.scene.counts.tiles, null);
  assert.deepEqual(snapshot.scene.grid, {type: 1, size: 100, distance: 5, units: "ft"});
  assert.equal(snapshot.scene.dimensions.sceneWidth, 2000);
  assert.deepEqual(snapshot.selectedTokens, [{id: "token", name: "Hero"}]);
  assert.equal(snapshot.users.length, 2);
  assert.deepEqual(snapshot.users[1].character, {id: "actor", name: "Hero"});
  assert.deepEqual(snapshot.activeModules, [{id: "on", title: "Active module", version: "1"}]);
  assert.deepEqual(snapshot.sidebar, {activeTab: "compendium"});
  assert.deepEqual(snapshot.combat, {round: 0, turn: 0, started: false});
  assert.deepEqual(snapshot.viewport, {width: 1280, height: 900, devicePixelRatio: 2, canvas: {width: 1200, height: 800, x: 400, y: 200, scale: 0.75}});
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot)), snapshot);
});

test("compendium visibility is reported as role metadata, not inferred from a GM's visibility", () => {
  const snapshot = collect({game: {packs: map([
    {collection: "module.actors", title: "Actors", documentName: "Actor", metadata: {packageName: "module"}, locked: true, visible: true,
      ownership: {PLAYER: "NONE", TRUSTED: "NONE", ASSISTANT: "OBSERVER", GAMEMASTER: "OWNER"}},
    {collection: "world.items", metadata: {label: "Items", type: "Item", packageName: "world"}, locked: false, private: false}
  ])}});
  assert.deepEqual(snapshot.compendiums[0], {
    collection: "module.actors", label: "Actors", type: "Actor", packageName: "module", locked: true, private: null,
    ownership: {PLAYER: "NONE", TRUSTED: "NONE", ASSISTANT: "OBSERVER", GAMEMASTER: "OWNER"}
  });
  assert.equal(snapshot.compendiums[1].private, false);
  assert.equal(snapshot.compendiums[1].label, "Items");
  assert.equal(snapshot.compendiums[1].ownership, null);
});

test("throwing getters, missing APIs and non-JSON values cannot break the snapshot", () => {
  const user = failGetter({id: "online", active: true, isGM: false}, "name");
  const pack = failGetter({collection: "pack"}, "metadata");
  const app = failGetter(application("unavailable-title"), "title");
  const canvas = failGetter({}, "ready");
  const snapshot = collect({
    game: failGetter({users: [user], packs: [pack], user: {isGM: false}, world: {id: Symbol("id"), title: {toString() { throw new Error("must not coerce"); }}}}, "system"),
    canvas,
    foundry: {applications: {instances: map([app])}},
    window: failGetter({innerHeight: NaN, devicePixelRatio: Infinity}, "innerWidth"),
    now: Infinity, clientId: 1n
  });
  assert.equal(snapshot.observedAtISO, null);
  assert.equal(snapshot.clientId, null);
  assert.equal(snapshot.users[0].name, null);
  assert.equal(snapshot.compendiums[0].label, null);
  assert.equal(snapshot.openWindows[0].title, null);
  assert.equal(snapshot.gm, null);
  assert.equal(snapshot.system, null);
  assert.deepEqual(snapshot.world, {id: null, title: null});
  assert.deepEqual(snapshot.viewport, {width: null, height: null, devicePixelRatio: null, canvas: null});
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot)), snapshot);
  assert.doesNotThrow(() => collect());
});

test("collection iteration failures preserve other snapshot fields and mark partial output", () => {
  const badUsers = {values() { throw new Error("teardown"); }};
  const badPacks = {values() { return {next() { throw new Error("teardown"); }}; }};
  const snapshot = collect({game: {users: badUsers, packs: badPacks, world: {id: "world", title: "Still available"}}});
  assert.deepEqual(snapshot.users, []);
  assert.deepEqual(snapshot.compendiums, []);
  assert.equal(snapshot.truncated.users, true);
  assert.equal(snapshot.truncated.compendiums, true);
  assert.equal(snapshot.world.title, "Still available");
});

test("collection caps are applied to matching rows and all output remains bounded", () => {
  const users = Array.from({length: 105}, (_, i) => ({id: `u${i}`, active: true}));
  const modules = Array.from({length: 305}, (_, i) => ({id: `m${i}`, active: true}));
  const packs = Array.from({length: 505}, (_, i) => ({collection: `p${i}`}));
  const tokens = Array.from({length: 105}, (_, i) => ({id: `t${i}`}));
  const snapshot = collect({
    game: {users: [{id: "offline", active: false}, ...users], modules: [{id: "off", active: false}, ...modules], packs},
    canvas: {ready: true, scene: {id: "scene"}, tokens: {controlled: tokens}},
    foundry: {applications: {instances: map(Array.from({length: 55}, (_, i) => application(`w${i}`)))}}
  });
  for (const [key, maximum] of Object.entries({openWindows: 50, users: 100, activeModules: 300, compendiums: 500, selectedTokens: 100})) {
    assert.equal(snapshot[key].length, maximum, key);
    assert.equal(snapshot.truncated[key], true, key);
  }
  assert.equal(snapshot.users[0].id, "u0");
  assert.equal(snapshot.activeModules[0].id, "m0");
});

test("Unicode metadata cannot exceed the payload budget, and current UI is preserved first", () => {
  const long = "漢😀".repeat(500);
  const snapshot = collect({
    game: {
      world: {id: long, title: long},
      packs: Array.from({length: 500}, (_, i) => ({collection: `${i}${long}`, title: long, documentName: long, metadata: {packageName: long}})),
      modules: Array.from({length: 300}, (_, i) => ({id: `${i}${long}`, title: long, version: long, active: true})),
      users: Array.from({length: 100}, (_, i) => ({id: `${i}${long}`, name: long, active: true, character: {id: long, name: long}}))
    },
    foundry: {applications: {instances: map([application("current-window", {title: long})])}}
  });
  assert.ok(snapshot.world.title.length <= 256);
  assert.ok(snapshot.world.id.length <= 128);
  assert.ok(Buffer.byteLength(JSON.stringify(snapshot), "utf8") <= snapshot.limits.snapshotBytes);
  assert.ok(snapshot.limits.snapshotBytes <= 80 * 1024);
  assert.equal(snapshot.truncated.snapshotBytes, true);
  assert.equal(snapshot.truncated.compendiums, true);
  assert.equal(snapshot.openWindows[0].id, "current-window");
  assert.equal(snapshot.openWindows[0].title.at(-1), "…");
});

test("collectState does not mutate sources, retain document references, or inspect content/credentials", () => {
  let forbiddenReads = 0;
  const forbid = () => forbiddenReads++;
  const actor = {id: "actor", name: "Hero"};
  const tokenDocument = {id: "token", name: "Hero"};
  const pack = {collection: "module.pack", title: "Pack", metadata: {packageName: "module"}};
  const app = application("sheet");
  for (const key of ["system", "flags", "toJSON", "toObject"]) failGetter(actor, key, forbid);
  for (const key of ["system", "flags", "toJSON", "toObject"]) failGetter(tokenDocument, key, forbid);
  for (const key of ["contents", "index", "getIndex", "getDocuments"]) failGetter(pack, key, forbid);
  failGetter(app, "document", forbid);
  failGetter(app.element, "textContent", forbid);
  const document = {};
  for (const key of ["body", "querySelectorAll", "cookie", "title"]) failGetter(document, key, forbid);
  const window = {innerWidth: 800, innerHeight: 600, devicePixelRatio: 1};
  for (const key of ["location", "localStorage", "sessionStorage", "parent", "frames"]) failGetter(window, key, forbid);
  const scene = {id: "scene", name: "Scene", tokens: [tokenDocument], grid: {size: 100}};
  const input = freezeTree({
    game: {users: [{id: "user", name: "User", active: true, character: actor}], packs: [pack]},
    canvas: {ready: true, scene, tokens: {controlled: [{document: tokenDocument}]}},
    ui: {windows: {sheet: app}}, document, window
  });
  const snapshot = collect(input);
  snapshot.users[0].character.name = "Changed snapshot";
  snapshot.selectedTokens[0].name = "Changed snapshot";
  snapshot.scene.grid.size = 999;
  snapshot.compendiums[0].label = "Changed snapshot";
  snapshot.openWindows[0].title = "Changed snapshot";
  assert.equal(actor.name, "Hero");
  assert.equal(tokenDocument.name, "Hero");
  assert.equal(scene.grid.size, 100);
  assert.equal(pack.title, "Pack");
  assert.equal(app.title, "Window sheet");
  assert.equal(forbiddenReads, 0);
});
