/** Pure protocol validation and JSON handling. No Foundry or browser dependencies. */
export const PROTOCOL = "satoshi-live/1";
export const MAX_REQUEST_BYTES = 32768;
export const MAX_ACTION_BYTES = 65536;

const MAX_TTL_MS = 120000;
const FUTURE_SKEW_MS = 5000;
const ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
const FIELD = /^[a-zA-Z_][a-zA-Z0-9_-]*(?:\.[a-zA-Z0-9_-]+)*$/;
const ACTION = /^[a-zA-Z0-9][a-zA-Z0-9_-]*\.js$/;
const DANGEROUS_KEYS = new Set(["__proto__", "prototype", "constructor"]);
const ENVELOPE_KEYS = new Set([
  "protocol", "id", "worldId", "sessionId", "createdAt", "expiresAt", "op", "args",
]);
const OPERATIONS = new Set([
  "status", "list_compendiums", "get_compendium_index", "get_document", "run_action",
]);

function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

function utf8Size(value) {
  let bytes = 0;
  for (const character of value) {
    const point = character.codePointAt(0);
    bytes += point < 0x80 ? 1 : point < 0x800 ? 2 : point < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/** Request IDs are safe as a single file-name component, without an extension. */
export function safeId(value) {
  return typeof value === "string" && ID.test(value);
}

// Inspect data properties rather than evaluating user-provided accessors/toJSON.
function record(value, allowed, label, code = "INVALID_ARGUMENTS") {
  if (!value || typeof value !== "object") {
    fail(code, `${label} must be a plain object`);
  }
  let descriptors, prototype, isArray;
  try {
    isArray = Array.isArray(value);
    prototype = Object.getPrototypeOf(value);
    descriptors = Object.getOwnPropertyDescriptors(value);
  } catch {
    fail(code, `${label} could not be inspected`);
  }
  if (isArray || (prototype !== Object.prototype && prototype !== null)) {
    fail(code, `${label} must be a plain object`);
  }
  const result = Object.create(null);
  for (const key of Reflect.ownKeys(descriptors)) {
    if (typeof key !== "string" || !allowed.has(key)) {
      fail(code, `${label} contains an unknown property`);
    }
    const descriptor = descriptors[key];
    if (!Object.hasOwn(descriptor, "value") || !descriptor.enumerable) {
      fail(code, `${label} must contain enumerable data properties only`);
    }
    result[key] = descriptor.value;
  }
  return result;
}

function string(value, label, maximum) {
  if (typeof value !== "string" || value.length > maximum || !value.trim()) {
    fail("INVALID_ARGUMENTS", `${label} must be a non-empty string of at most ${maximum} characters`);
  }
  return value.trim();
}

function integer(value, label, minimum, maximum, fallback) {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    fail("INVALID_ARGUMENTS", `${label} must be an integer from ${minimum} to ${maximum}`);
  }
  return value;
}

function fields(value) {
  if (value === undefined) return [];
  let descriptors, isArray;
  try {
    isArray = Array.isArray(value);
    if (isArray) descriptors = Object.getOwnPropertyDescriptors(value);
  }
  catch { fail("INVALID_ARGUMENTS", "fields could not be inspected"); }
  if (!isArray) fail("INVALID_ARGUMENTS", "fields must be an array");
  const length = descriptors.length.value;
  if (length > 8) fail("INVALID_ARGUMENTS", "fields may contain at most 8 entries");
  for (const key of Reflect.ownKeys(descriptors)) {
    if (key !== "length" && (typeof key !== "string" || !/^[0-7]$/.test(key) || Number(key) >= length)) {
      fail("INVALID_ARGUMENTS", "fields contains a non-index property");
    }
  }
  const result = [];
  for (let index = 0; index < length; index++) {
    const descriptor = descriptors[index];
    if (!descriptor || !Object.hasOwn(descriptor, "value")) {
      fail("INVALID_ARGUMENTS", "fields must contain string data properties");
    }
    const field = descriptor.value;
    if (typeof field !== "string" || field.length > 200 || !FIELD.test(field)
      || field.split(".").some(part => DANGEROUS_KEYS.has(part))) {
      fail("INVALID_ARGUMENTS", "fields contains an unsafe field name");
    }
    if (!result.includes(field)) result.push(field);
  }
  return result;
}

function normalizeArgs(op, value) {
  if (op === "status" || op === "list_compendiums") {
    record(value, new Set(), "args");
    return {};
  }
  if (op === "get_compendium_index") {
    const args = record(value, new Set(["pack", "fields", "limit", "offset"]), "args");
    return {
      pack: string(args.pack, "pack", 200),
      fields: fields(args.fields),
      limit: integer(args.limit, "limit", 1, 500, 100),
      offset: integer(args.offset, "offset", 0, 100000, 0),
    };
  }
  if (op === "get_document") {
    const args = record(value, new Set(["uuid"]), "args");
    const uuid = string(args.uuid, "uuid", 300);
    if (!/^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)+$/.test(uuid)) {
      fail("INVALID_ARGUMENTS", "uuid must be an absolute document UUID");
    }
    if (uuid.split(".").some(part => /^(?:user|setting)$/i.test(part))) {
      fail("DOCUMENT_FORBIDDEN", "User and Setting UUIDs are not available");
    }
    return { uuid };
  }
  const args = record(value, new Set(["filename", "title", "codeSha256"]), "args");
  if (typeof args.filename !== "string" || args.filename.length > 100 || !ACTION.test(args.filename)) {
    fail("INVALID_ARGUMENTS", "filename must be a single safe .js file name of at most 100 characters");
  }
  if (typeof args.codeSha256 !== "string" || !/^[a-fA-F0-9]{64}$/.test(args.codeSha256)) {
    fail("INVALID_ARGUMENTS", "codeSha256 must contain exactly 64 hexadecimal characters");
  }
  if (args.title !== undefined && (typeof args.title !== "string" || args.title.length > 160)) {
    fail("INVALID_ARGUMENTS", "title must be a string of at most 160 characters");
  }
  return {
    filename: args.filename,
    title: args.title?.trim() || args.filename,
    codeSha256: args.codeSha256.toLowerCase(),
  };
}

/**
 * Validate a JSON string or plain data object against the active world/session.
 * All protocol failures throw Error with a machine-readable .code.
 */
export function validateRequest(raw, { worldId, sessionId, now = Date.now() } = {}) {
  if (typeof worldId !== "string" || !worldId || typeof sessionId !== "string" || !sessionId
    || !Number.isFinite(now)) {
    fail("INVALID_CONTEXT", "A current world, session and finite time are required");
  }
  if (typeof raw === "string") {
    if (utf8Size(raw) > MAX_REQUEST_BYTES) fail("REQUEST_TOO_LARGE", "Request exceeds the 32 KiB limit");
    try { raw = JSON.parse(raw); }
    catch { fail("INVALID_JSON", "Request is not valid JSON"); }
  }
  const request = record(raw, ENVELOPE_KEYS, "request", "INVALID_REQUEST");
  if (request.protocol !== PROTOCOL) fail("UNSUPPORTED_PROTOCOL", "Unsupported protocol");
  if (!safeId(request.id)) fail("INVALID_ID", "Invalid request ID");
  if (request.worldId !== worldId) fail("WORLD_MISMATCH", "Request targets another world");
  if (request.sessionId !== sessionId) fail("SESSION_MISMATCH", "Request targets another session");
  if (!Number.isFinite(request.createdAt) || !Number.isFinite(request.expiresAt)) {
    fail("INVALID_TIMESTAMP", "createdAt and expiresAt must be finite millisecond timestamps");
  }
  if (request.expiresAt <= now) fail("REQUEST_EXPIRED", "Request has expired");
  if (request.expiresAt <= request.createdAt || request.expiresAt - request.createdAt > MAX_TTL_MS) {
    fail("INVALID_TTL", "Request lifetime must be positive and no longer than 120 seconds");
  }
  if (request.createdAt > now + FUTURE_SKEW_MS) {
    fail("REQUEST_FROM_FUTURE", "Request was created more than 5 seconds in the future");
  }
  if (!OPERATIONS.has(request.op)) fail("UNKNOWN_OPERATION", "Unsupported operation");
  const result = {
    protocol: PROTOCOL,
    id: request.id,
    worldId,
    sessionId,
    createdAt: request.createdAt,
    expiresAt: request.expiresAt,
    op: request.op,
    args: normalizeArgs(request.op, request.args),
  };
  if (utf8Size(stableStringify(result)) > MAX_REQUEST_BYTES) {
    fail("REQUEST_TOO_LARGE", "Request exceeds the 32 KiB limit");
  }
  return result;
}

/**
 * Copy enumerable data into JSON-compatible values without calling getters or
 * toJSON. Objects have null prototypes; dangerous property names are omitted.
 * Shared references are copied; ancestor cycles become "[Circular]".
 * Bounds use explicit [MaxDepth]/[MaxEntries] markers and ellipsized strings.
 * Functions, symbols and accessors are represented by descriptive strings.
 */
export function sanitizeJSON(value, { maxDepth = 8, maxEntries = 1000, maxStringLength = 8000 } = {}) {
  for (const limit of [maxDepth, maxEntries, maxStringLength]) {
    if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 0)) {
      throw new TypeError("JSON sanitizer limits must be non-negative integers");
    }
  }
  const ancestors = new WeakSet();
  let entries = 0;
  function visit(item, depth) {
    if (item === null || item === undefined) return null;
    if (typeof item === "boolean") return item;
    if (typeof item === "number") return Number.isFinite(item) ? item : null;
    if (typeof item === "bigint") return String(item);
    if (typeof item === "string") {
      return item.length <= maxStringLength ? item
        : maxStringLength === 0 ? "" : item.slice(0, maxStringLength - 1) + "…";
    }
    if (typeof item === "function") return "[Function]";
    if (typeof item === "symbol") return "[Symbol]";
    if (ancestors.has(item)) return "[Circular]";
    if (depth >= maxDepth) return "[MaxDepth]";
    let descriptors, isArray;
    try {
      isArray = Array.isArray(item);
      descriptors = Object.getOwnPropertyDescriptors(item);
    }
    catch { return "[Uninspectable]"; }
    ancestors.add(item);
    try {
      if (isArray) {
        const out = [];
        for (let index = 0; index < descriptors.length.value; index++) {
          if (entries >= maxEntries) { out.push("[MaxEntries]"); break; }
          entries++;
          const descriptor = descriptors[index];
          out.push(!descriptor ? null : Object.hasOwn(descriptor, "value")
            ? visit(descriptor.value, depth + 1) : "[Accessor]");
        }
        return out;
      }
      const out = Object.create(null);
      for (const key of Object.keys(descriptors)) {
        const descriptor = descriptors[key];
        if (!descriptor.enumerable || DANGEROUS_KEYS.has(key)) continue;
        if (entries >= maxEntries) { out["[Truncated]"] = "[MaxEntries]"; break; }
        entries++;
        out[key] = Object.hasOwn(descriptor, "value")
          ? visit(descriptor.value, depth + 1) : "[Accessor]";
      }
      return out;
    } finally { ancestors.delete(item); }
  }
  return visit(value, 0);
}

/** Deterministic JSON: lexical object-key ordering, original array ordering. */
export function stableStringify(value) {
  const safe = sanitizeJSON(value, { maxDepth: Infinity, maxEntries: Infinity, maxStringLength: Infinity });
  function encode(item) {
    if (item === null || typeof item !== "object") return JSON.stringify(item);
    if (Array.isArray(item)) return "[" + item.map(encode).join(",") + "]";
    return "{" + Object.keys(item).sort().map(key => JSON.stringify(key) + ":" + encode(item[key])).join(",") + "}";
  }
  return encode(safe);
}
