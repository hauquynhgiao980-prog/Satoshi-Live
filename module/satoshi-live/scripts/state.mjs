/**
 * Read-only, metadata-only observation of this Foundry browser client.
 * No document serialization, compendium indexing, DOM scans, or network calls.
 *
 * Foundry v13 public API references:
 * https://foundryvtt.com/api/v13/variables/foundry.applications.instances.html
 * https://foundryvtt.com/api/v13/classes/foundry.applications.api.ApplicationV2.html
 * https://foundryvtt.com/api/v13/classes/foundry.appv1.api.Application.html
 * https://foundryvtt.com/api/v13/classes/foundry.applications.sidebar.Sidebar.html
 * https://foundryvtt.com/api/v13/classes/foundry.canvas.Canvas.html
 * https://foundryvtt.com/api/v13/classes/foundry.documents.collections.Scenes.html
 * https://foundryvtt.com/api/v13/classes/foundry.documents.collections.CompendiumCollection.html
 * https://foundryvtt.com/api/v13/interfaces/foundry.documents.types.SceneDimensions.html
 */

const LIMITS = Object.freeze({
  openWindows: 50,
  users: 100,
  activeModules: 300,
  compendiums: 500,
  selectedTokens: 100,
  metadataCharacters: 256,
  // Leave room for bridge fields and stay below the installed MCP's text-read cap.
  snapshotBytes: 80 * 1024,
  scanPerCollection: 10000
});

const isObject = value => value !== null && (typeof value === "object" || typeof value === "function");

// Some getters are unavailable while Foundry tears down a scene or closes a UI.
// Never stringify a source object or an exception: either could contain content.
function read(object, key) {
  try { return object?.[key]; }
  catch { return undefined; }
}

function at(object, ...keys) {
  for (const key of keys) object = read(object, key);
  return object;
}

function text(value, maximum = LIMITS.metadataCharacters) {
  if (typeof value !== "string") return null;
  if (value.length <= maximum) return value;
  let end = maximum - 1;
  // Do not split a UTF-16 surrogate pair when shortening a title.
  if (value.charCodeAt(end - 1) >= 0xD800 && value.charCodeAt(end - 1) <= 0xDBFF) end--;
  return `${value.slice(0, end)}…`;
}

const id = value => text(value, 128);
const number = value => typeof value === "number" && Number.isFinite(value) ? value : null;
const boolean = value => typeof value === "boolean" ? value : null;

function identity(value) {
  return isObject(value) ? {id: id(read(value, "id")), name: text(read(value, "name"))} : null;
}

function count(value) {
  const size = number(read(value, "size")) ?? number(read(value, "length"));
  return size !== null && size >= 0 ? Math.floor(size) : null;
}

/** Iterate values without materializing a Foundry Collection's contents. */
function visitValues(collection, visit) {
  if (!isObject(collection)) return true;
  try {
    // Foundry Collections and Maps expose values(); arrays do too. Calling this
    // iterator does not call getIndex(), getDocuments(), toObject(), or toJSON().
    const values = read(collection, "values");
    const iteratorFactory = typeof values === "function" ? values : read(collection, Symbol.iterator);
    if (typeof iteratorFactory === "function") {
      const iterator = iteratorFactory.call(collection);
      const next = read(iterator, "next");
      if (typeof next !== "function") return false;
      for (let scanned = 0; scanned < LIMITS.scanPerCollection; scanned++) {
        const step = next.call(iterator);
        if (read(step, "done") === true) return true;
        if (!isObject(step)) return false;
        if (visit(read(step, "value")) === false) return false;
      }
      return false;
    }
    // ui.windows is a dictionary in the legacy Application API.
    let scanned = 0;
    for (const key of Object.keys(collection)) {
      if (scanned++ >= LIMITS.scanPerCollection) return false;
      if (visit(read(collection, key)) === false) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function collectList(sources, maximum, project) {
  const items = [];
  let truncated = false;
  for (const [collection, kind] of sources) {
    const complete = visitValues(collection, value => {
      if (!isObject(value)) return true;
      const item = project(value, kind);
      if (item === null) return true;
      if (items.length >= maximum) return false;
      items.push(item);
      return true;
    });
    if (!complete) {
      truncated = true;
      // Other sources may still contain useful entries if this iterator failed.
      if (items.length >= maximum) break;
    }
  }
  return {items, truncated};
}

function collectWindows(foundry, ui) {
  const seenObjects = new Set();
  const seenIds = new Set();
  const v2States = at(foundry, "applications", "api", "ApplicationV2", "RENDER_STATES");
  return collectList([
    [at(foundry, "applications", "instances"), "ApplicationV2"],
    [read(ui, "windows"), "Application"]
  ], LIMITS.openWindows, (app, type) => {
    if (seenObjects.has(app) || read(app, "rendered") !== true || read(app, "closing") === true) return null;
    if (type === "ApplicationV2") {
      if (read(app, "hasFrame") === false || at(app, "options", "window", "frame") === false) return null;
      const states = at(app, "constructor", "RENDER_STATES") ?? v2States;
      const state = number(read(app, "state"));
      if (state !== null && ["CLOSING", "CLOSED", "ERROR"].some(key => number(read(states, key)) === state)) return null;
    } else if (read(app, "popOut") === false || at(app, "options", "popOut") === false) return null;

    // Read only DOM attachment, never text/content or an unrelated selector.
    const element = read(app, "element");
    const connected = boolean(read(element, "isConnected")) ?? boolean(at(element, 0, "isConnected"));
    if (connected === false || (connected === null && read(element, "length") === 0)) return null;

    const appId = number(read(app, "appId"));
    const windowId = id(read(app, "id")) ?? (appId === null ? null : String(appId));
    if (windowId !== null && seenIds.has(windowId)) return null;
    seenObjects.add(app);
    if (windowId !== null) seenIds.add(windowId);
    return {
      id: windowId,
      title: text(read(app, "title")),
      type,
      // v1 only exposes its documented internal _minimized flag.
      minimized: boolean(read(app, "minimized")) ?? (type === "Application" ? boolean(read(app, "_minimized")) : null)
    };
  });
}

function sceneState(scene, canvas) {
  if (!isObject(scene)) return null;
  const grid = read(scene, "grid");
  const dimensions = read(canvas, "dimensions") ?? read(scene, "dimensions");
  const counts = {};
  for (const key of ["tokens", "tiles", "walls", "lights", "sounds", "drawings", "notes", "templates", "regions"]) {
    counts[key] = count(read(scene, key));
  }
  return {
    ...identity(scene),
    active: boolean(read(scene, "active")),
    counts,
    grid: {
      type: number(read(grid, "type")),
      size: number(read(grid, "size")),
      distance: number(read(grid, "distance")),
      units: text(read(grid, "units"), 64)
    },
    dimensions: {
      width: number(read(dimensions, "width")),
      height: number(read(dimensions, "height")),
      sceneWidth: number(read(dimensions, "sceneWidth")),
      sceneHeight: number(read(dimensions, "sceneHeight")),
      sceneX: number(read(dimensions, "sceneX")),
      sceneY: number(read(dimensions, "sceneY"))
    }
  };
}

function packState(pack) {
  const metadata = read(pack, "metadata");
  const ownership = read(pack, "ownership");
  let roles = null;
  if (isObject(ownership)) {
    roles = {};
    for (const role of ["PLAYER", "TRUSTED", "ASSISTANT", "GAMEMASTER"]) {
      roles[role] = text(read(ownership, role), 16);
    }
  }
  return {
    collection: id(read(pack, "collection")),
    label: text(read(pack, "title")) ?? text(read(metadata, "label")),
    type: text(read(pack, "documentName"), 64) ?? text(read(metadata, "type"), 64),
    packageName: id(read(metadata, "packageName")),
    locked: boolean(read(pack, "locked")),
    // v13 uses role-based ownership. A GM's visible=true is NOT public access.
    // Keep an absent legacy private flag unknown, rather than invent a boolean.
    private: boolean(read(pack, "private")),
    ownership: roles
  };
}

function viewportState(window, canvas, ready) {
  const screen = ready ? read(canvas, "screenDimensions") : null;
  const stage = ready ? read(canvas, "stage") : null;
  return {
    width: number(read(window, "innerWidth")),
    height: number(read(window, "innerHeight")),
    devicePixelRatio: number(read(window, "devicePixelRatio")),
    canvas: ready ? {
      width: number(read(screen, 0)),
      height: number(read(screen, 1)),
      x: number(at(stage, "pivot", "x")),
      y: number(at(stage, "pivot", "y")),
      scale: number(at(stage, "scale", "x"))
    } : null
  };
}

function utf8Bytes(value) {
  let bytes = 0;
  for (const character of value) {
    const point = character.codePointAt(0);
    bytes += point <= 0x7F ? 1 : point <= 0x7FF ? 2 : point <= 0xFFFF ? 3 : 4;
  }
  return bytes;
}

function fitPayload(snapshot) {
  let bytes = utf8Bytes(JSON.stringify(snapshot));
  if (bytes <= LIMITS.snapshotBytes) return snapshot;
  snapshot.truncated.snapshotBytes = true;
  bytes--; // JSON false -> true.
  // Preserve the most useful live UI observations before package inventories.
  for (const key of ["compendiums", "activeModules", "users", "selectedTokens", "openWindows"]) {
    const items = snapshot[key];
    while (bytes > LIMITS.snapshotBytes && items.length) {
      const removed = items.pop(); // These are newly constructed arrays only.
      bytes -= utf8Bytes(JSON.stringify(removed)) + (items.length ? 1 : 0);
      if (!snapshot.truncated[key]) {
        snapshot.truncated[key] = true;
        bytes--;
      }
    }
    if (bytes <= LIMITS.snapshotBytes) break;
  }
  return snapshot;
}

/**
 * Snapshot for status.json. Missing scalar metadata is null, collections are
 * arrays, and truncated flags indicate bounds or interrupted enumeration.
 * `gm` identifies this client, not the elected activeGM of a different tab.
 * `scene` is a successfully drawn view; `activeScene` is the world activation.
 * `document` is deliberately unused: registries suffice without DOM scraping.
 */
export function collectState({
  game,
  canvas,
  ui,
  foundry,
  clientId,
  sessionId,
  now = Date.now(),
  document = globalThis.document,
  window = globalThis.window
} = {}) {
  void document;
  let observedAtISO = null;
  try { if (number(now) !== null) observedAtISO = new Date(now).toISOString(); }
  catch { /* Invalid dates remain unknown. */ }

  const canvasReady = read(canvas, "ready") === true;
  const viewedScene = canvasReady ? read(canvas, "scene") : null;
  const user = read(game, "user");
  const world = read(game, "world");
  const system = read(game, "system");
  const combat = read(game, "combat");
  const sidebar = read(ui, "sidebar");
  const users = collectList([[read(game, "users")]], LIMITS.users, value => read(value, "active") === true ? {
    ...identity(value),
    isGM: boolean(read(value, "isGM")),
    character: identity(read(value, "character"))
  } : null);
  const activeModules = collectList([[read(game, "modules")]], LIMITS.activeModules, value => read(value, "active") === true ? {
    id: id(read(value, "id")),
    title: text(read(value, "title")),
    version: text(read(value, "version"), 64)
  } : null);
  const compendiums = collectList([[read(game, "packs")]], LIMITS.compendiums, packState);
  const selectedTokens = collectList([
    [canvasReady && isObject(viewedScene) ? at(canvas, "tokens", "controlled") : null]
  ], LIMITS.selectedTokens, token => ({
    id: id(read(token, "id")) ?? id(at(token, "document", "id")),
    name: text(read(token, "name")) ?? text(at(token, "document", "name"))
  }));
  const openWindows = collectWindows(foundry, ui);

  return fitPayload({
    protocol: "satoshi-live/1",
    observedAtISO,
    clientId: id(clientId),
    sessionId: id(sessionId),
    foundry: {version: text(read(game, "version"), 64)},
    world: isObject(world) ? {id: id(read(world, "id")), title: text(read(world, "title"))} : null,
    system: isObject(system) ? {
      id: id(read(system, "id")), title: text(read(system, "title")), version: text(read(system, "version"), 64)
    } : null,
    gm: read(user, "isGM") === true ? identity(user) : null,
    canvasReady,
    scene: sceneState(viewedScene, canvas),
    activeScene: identity(at(game, "scenes", "active")),
    users: users.items,
    selectedTokens: selectedTokens.items,
    compendiums: compendiums.items,
    activeModules: activeModules.items,
    openWindows: openWindows.items,
    sidebar: {activeTab: text(at(sidebar, "tabGroups", "primary"), 128) ?? text(read(sidebar, "activeTab"), 128)},
    combat: isObject(combat) ? {
      round: number(read(combat, "round")), turn: number(read(combat, "turn")), started: boolean(read(combat, "started"))
    } : null,
    viewport: viewportState(window, canvas, canvasReady),
    limits: {...LIMITS},
    truncated: {
      users: users.truncated,
      selectedTokens: selectedTokens.truncated,
      compendiums: compendiums.truncated,
      activeModules: activeModules.truncated,
      openWindows: openWindows.truncated,
      snapshotBytes: false
    }
  });
}
