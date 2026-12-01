import { PROTOCOL, MAX_REQUEST_BYTES, MAX_ACTION_BYTES, safeId, validateRequest, sanitizeJSON, stableStringify } from './protocol.mjs';
import { collectState } from './state.mjs';

// Stay below the installed MCP read_text cap (120,000 characters), even as one JSON line.
export const MAX_RESPONSE_BYTES = 96 * 1024;
export const VERSION = '0.1.0';
const encoder = new TextEncoder();
const blockedDocuments = new Set(['User', 'Setting']);

export class BridgeError extends Error {
  constructor(code, message) { super(message); this.name = 'BridgeError'; this.code = code; }
}

const fail = (code, message) => { throw new BridgeError(code, message); };
const list = value => Array.isArray(value) ? value : value?.contents ?? (typeof value?.values === 'function' ? [...value.values()] : []);

/** No browser polling or side effects at import time. All I/O is injected. */
export class SatoshiBridge {
  constructor({ game, canvas, ui, foundry, io, clientId, sessionId, clock = Date.now,
    isAuthorized, commandsEnabled = () => true, actionsEnabled = () => true,
    confirmAction, runCode, hashCode, resolveDocument, captureState = collectState }) {
    Object.assign(this, { game, canvas, ui, foundry, io, clientId, sessionId, clock,
      isAuthorized, commandsEnabled, actionsEnabled, confirmAction, runCode, hashCode,
      resolveDocument, captureState });
    this.worldId = game.world.id;
    this.seen = new Set();
    this.pending = null;
    this.polling = false;
    this.publishing = false;
    this.publicationDone = null;
    this.lastPublished = 0;
    this.lastFingerprint = '';
    this.lastResult = null;
    this.lastError = null;
  }

  snapshot({ connected = true } = {}) {
    const snapshot = this.captureState({ game: this.game, canvas: this.canvas, ui: this.ui,
      foundry: this.foundry, clientId: this.clientId, sessionId: this.sessionId, now: this.clock() });
    return { ...snapshot, bridge: { version: VERSION, connected,
      commandsEnabled: this.commandsEnabled(), actionsEnabled: this.actionsEnabled(),
      actionApproval: 'every-request', heartbeatSeconds: 30, maxAgeSeconds: 45,
      state: connected ? (this.pending?.stage ?? 'ready') : 'paused',
      pending: this.pending ? { ...this.pending } : null,
      lastResult: this.lastResult, lastError: this.lastError } };
  }

  async publish({ force = false, connected = true } = {}) {
    if (!this.isAuthorized()) return false;
    if (this.publishing) {
      if (!force) return false;
      await this.drainPublications();
      return this.publish({ force, connected });
    }
    this.publishing = true;
    let finish;
    this.publicationDone = new Promise(resolve => { finish = resolve; });
    try {
      const state = this.snapshot({ connected });
      const { observedAtISO, ...comparable } = state;
      const fingerprint = stableStringify(comparable);
      if (!force && fingerprint === this.lastFingerprint && this.clock() - this.lastPublished < 30000) return false;
      this.assertSize(state);
      await this.io.writeJSON('status.json', state);
      this.lastPublished = this.clock();
      this.lastFingerprint = fingerprint;
      return true;
    } finally { this.publishing = false; finish(); this.publicationDone = null; }
  }

  async drainPublications() { await this.publicationDone; }

  assertSize(value) {
    if (encoder.encode(JSON.stringify(value)).byteLength > MAX_RESPONSE_BYTES) {
      fail('RESPONSE_TOO_LARGE', 'Ответ превышает 96 КиБ. Запросите меньшую часть данных.');
    }
  }

  remember(id) {
    this.seen.add(id);
    while (this.seen.size > 256) this.seen.delete(this.seen.values().next().value);
  }

  assertCurrent(request) {
    if (!this.isAuthorized() || this.game.world.id !== this.worldId) {
      fail('NOT_AUTHORIZED', 'Этот клиент больше не является ведущим клиентом Satoshi Live.');
    }
    if (!this.commandsEnabled()) fail('COMMANDS_DISABLED', 'Приём команд отключён в настройках Satoshi Live.');
    if (request.expiresAt <= this.clock()) fail('EXPIRED', 'Срок действия запроса истёк. Отправьте новый запрос.');
  }

  async poll() {
    if (this.polling || !this.isAuthorized() || !this.commandsEnabled()) return false;
    this.polling = true;
    let request;
    try {
      const raw = await this.io.readText('request.json', MAX_REQUEST_BYTES);
      if (raw === null) return false;
      let candidate;
      try { candidate = JSON.parse(raw); } catch { return false; } // A writer may be replacing the file.
      if (!safeId(candidate?.id) || this.seen.has(candidate.id)) return false;
      // Requests from a previous world/tab are deliberately ignored, never replayed.
      if (candidate.worldId !== this.worldId || candidate.sessionId !== this.sessionId) return false;
      this.remember(candidate.id);
      try {
        request = validateRequest(raw, { worldId: this.worldId, sessionId: this.sessionId, now: this.clock() });
      } catch (error) {
        await this.respond(candidate, 'error', undefined, error);
        return false;
      }
      this.assertCurrent(request);
      this.pending = { id: request.id, op: request.op, stage: 'running' };
      const result = await this.execute(request);
      await this.respond(request, result?.declined === true ? 'declined' : 'ok', result);
      return true;
    } catch (error) {
      this.lastError = String(error?.message ?? error).slice(0,1000);
      if (request) await this.respond(request, 'error', undefined, error).catch(() => {});
      else throw error;
      return false;
    } finally { this.pending = null; this.polling = false; }
  }

  async respond(request, status, result, error) {
    const response = { protocol: PROTOCOL, id: request.id, worldId: this.worldId,
      sessionId: this.sessionId, op: request.op, status,
      completedAtISO: new Date(this.clock()).toISOString() };
    if (result !== undefined) response.result = sanitizeJSON(result, { maxDepth: 14, maxEntries: 12000, maxStringLength: 64000 });
    if (error) response.error = { code: String(error.code ?? 'FAILED'), message: String(error.message ?? error).slice(0,2000) };
    try { this.assertSize(response); }
    catch (sizeError) {
      delete response.result;
      response.status = 'error';
      response.error = { code: sizeError.code, message: sizeError.message };
    }
    // Per-request responses prevent an unrelated old result being mistaken for this reply.
    await this.io.writeJSON(`responses/${request.id}.json`, response);
    this.lastResult = { id: request.id, op: request.op, status: response.status, at: response.completedAtISO };
    if (response.status === 'ok') this.lastError = null;
  }

  async execute(request) {
    this.assertCurrent(request);
    const args = request.args;
    switch (request.op) {
      case 'status': return this.snapshot();
      case 'list_compendiums': return { compendiums: this.snapshot().compendiums };
      case 'get_compendium_index': {
        const pack = this.game.packs.get(args.pack);
        if (!pack) fail('PACK_NOT_FOUND', `Компендиум не найден: ${args.pack}`);
        if (blockedDocuments.has(pack.documentName)) fail('DOCUMENT_NOT_ALLOWED', 'Этот тип документа не доступен через мост.');
        const index = await pack.getIndex({ fields: args.fields });
        this.assertCurrent(request);
        const entries = list(index);
        return { pack: args.pack, total: entries.length, offset: args.offset, limit: args.limit,
          nextOffset: args.offset + args.limit < entries.length ? args.offset + args.limit : null,
          entries: entries.slice(args.offset, args.offset + args.limit) };
      }
      case 'get_document': {
        const doc = await this.resolveDocument(args.uuid);
        this.assertCurrent(request);
        if (!doc) fail('DOCUMENT_NOT_FOUND', 'Документ не найден.');
        if (blockedDocuments.has(doc.documentName)) fail('DOCUMENT_NOT_ALLOWED', 'Пользователи и настройки не экспортируются через мост.');
        return { uuid: doc.uuid, documentName: doc.documentName, data: doc.toObject(false) };
      }
      case 'run_action': return this.executeAction(request);
      default: fail('UNKNOWN_OPERATION', 'Неизвестная операция.');
    }
  }

  async executeAction(request) {
    if (!this.actionsEnabled()) fail('ACTIONS_DISABLED', 'Запросы выполнения кода отключены в настройках Satoshi Live.');
    const code = await this.io.readText(`actions/${request.args.filename}`, MAX_ACTION_BYTES);
    if (code === null) fail('ACTION_NOT_FOUND', 'Файл действия не найден.');
    const digest = await this.hashCode(code);
    if (digest.toLowerCase() !== request.args.codeSha256.toLowerCase()) fail('HASH_MISMATCH', 'Код изменился или контрольная сумма не совпадает.');
    this.assertCurrent(request);
    this.pending.stage = 'awaiting-approval';
    await this.publish({ force: true });
    this.assertCurrent(request);
    const approved = await this.confirmAction({ title: request.args.title, code, digest, request });
    if (approved !== true) return { declined: true };
    // The user may disable the module, change world or take time to review the code.
    this.assertCurrent(request);
    if (!this.actionsEnabled()) fail('ACTIONS_DISABLED', 'Выполнение кода отключено, пока запрос ожидал подтверждения.');
    this.pending.stage = 'running';
    const lines = [];
    const log = (...parts) => {
      if (lines.length < 100) lines.push(parts.map(value => typeof value === 'string' ? value : JSON.stringify(sanitizeJSON(value))).join(' ').slice(0,2000));
    };
    // Execute the exact in-memory source that was previewed and approved. Do not fetch it again.
    const result = await this.runCode(code, { game: this.game, canvas: this.canvas, ui: this.ui,
      foundry: this.foundry, request, log, api: { version: VERSION, snapshot: () => this.snapshot() } });
    return { result, log: lines, codeSha256: digest };
  }
}
