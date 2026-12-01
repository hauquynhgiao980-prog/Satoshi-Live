import { VERSION, SatoshiBridge } from './bridge.mjs';
import { FoundryFileIO } from './transport.mjs';

const ID = 'satoshi-live';
const { ApplicationV2, DialogV2 } = foundry.applications.api;
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
const randomId = () => crypto.randomUUID();
let panel;

const controller = {
  clientId: null, bridge: null, timer: null, acquiring: false, held: false,
  release: null, releasing: false, error: null, lastWarn: 0, lastSample: 0,
  setting(key) { return game.settings.get(ID, key); },
  isGM() { return game.user?.isGM === true; },
  chosen() { return this.isGM() && game.user?.isActiveGM === true; },
  enabled() { return this.isGM() && this.setting('enabled'); },
  authorized(sessionId) { return this.held && !this.releasing && this.chosen() && this.enabled() && this.bridge?.sessionId === sessionId; },

  async stopLeadership() {
    if (!this.held || this.releasing) return;
    this.releasing = true;
    // Keep the cross-tab lock until the last old upload has completed. A new
    // tab must never have its status overwritten by an old in-flight upload.
    await this.bridge?.drainPublications();
    this.release?.();
  },

  configure() {
    clearInterval(this.timer);
    if (!this.isGM()) return;
    this.timer = setInterval(() => this.tick(), 2000);
    void this.tick();
  },

  warn(error) {
    this.error = String(error?.message ?? error).slice(0,1000);
    if (Date.now() - this.lastWarn > 60000) {
      console.warn('Satoshi Live |', error);
      ui.notifications.warn(`Satoshi Live: ${this.error}`);
      this.lastWarn = Date.now();
    }
  },

  async tick() {
    try {
      if (!this.enabled() || !this.chosen()) {
        void this.stopLeadership();
        return;
      }
      if (!this.held) { this.acquire(); return; }
      const bridge = this.bridge;
      if (!bridge) return;
      const interval = Math.max(5, Number(this.setting('snapshotSeconds')) || 10) * 1000;
      const heartbeatDue = Date.now() - bridge.lastPublished >= 25000;
      if (heartbeatDue || Date.now() - this.lastSample >= interval) {
        this.lastSample = Date.now();
        if (await bridge.publish({ force: heartbeatDue })) this.error = null;
      }
      // Approval can remain open while the independent status heartbeat continues.
      void bridge.poll().catch(error => this.warn(error));
    } catch (error) { this.warn(error); }
  },

  acquire() {
    if (this.acquiring || this.held) return;
    if (!navigator.locks?.request || !globalThis.crypto?.randomUUID || !globalThis.crypto?.subtle?.digest) {
      this.warn(new Error('Для фонового канала нужен браузер с Web Locks и защищённое соединение HTTPS (или localhost).'));
      return;
    }
    this.clientId ??= randomId();
    this.acquiring = true;
    const name = `${ID}:${game.world.id}`;
    void navigator.locks.request(name, { ifAvailable: true }, async lock => {
      if (!lock || !this.enabled() || !this.chosen()) return;
      this.held = true;
      const sessionId = randomId();
      const releasePromise = new Promise(resolve => { this.release = resolve; });
      const picker = foundry.applications.apps.FilePicker.implementation;
      const io = new FoundryFileIO({ picker, route: path => foundry.utils.getRoute(path) });
      this.bridge = new SatoshiBridge({ game, canvas, ui, foundry, io,
        clientId: this.clientId, sessionId,
        isAuthorized: () => this.authorized(sessionId),
        commandsEnabled: () => this.setting('commands'), actionsEnabled: () => this.setting('actions'),
        resolveDocument: uuid => fromUuid(uuid),
        hashCode: async code => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)))].map(byte => byte.toString(16).padStart(2,'0')).join(''),
        confirmAction: ({ title, code, digest, request }) => DialogV2.confirm({
          window: { title: 'Satoshi Live — выполнить действие?' }, position: { width: 720 },
          modal: true, rejectClose: false,
          content: `<section class="satoshi-live-approval"><h3>${escapeHTML(title)}</h3>
            <p>Действие выполняется с правами ведущего и может менять данные мира. Проверь код перед запуском.</p>
            <p class="sl-muted">Мир: ${escapeHTML(game.world.title)} · Запрос: ${escapeHTML(request.id)}</p>
            <pre tabindex="0">${escapeHTML(code)}</pre>
            <p class="sl-digest">SHA-256: ${escapeHTML(digest)}</p></section>`,
          yes: { label: 'Выполнить этот код', icon: 'fa-solid fa-play', default: false },
          no: { label: 'Отклонить', icon: 'fa-solid fa-xmark', default: true }
        }),
        runCode: (code, context) => new AsyncFunction('api', 'game', 'canvas', 'ui', 'foundry', 'request', 'log', `"use strict";\n${code}`)(
          context.api, context.game, context.canvas, context.ui, context.foundry, context.request, context.log)
      });
      try {
        await io.prepare();
        await this.bridge.publish({ force: true });
        this.error = null;
        this.lastSample = Date.now();
        await releasePromise;
      } finally {
        this.held = false;
        this.releasing = false;
        this.release = null;
        this.bridge = null;
      }
    }).catch(error => this.warn(error)).finally(() => { this.acquiring = false; });
  },

  async publish() {
    if (!this.bridge || !this.held) throw new Error('В этой вкладке нет активного канала. Откройте пульт во вкладке активного ведущего.');
    const bridge = this.bridge;
    const written = await bridge.publish({ force: true });
    if (!written || !this.authorized(bridge.sessionId)) throw new Error('Активный клиент изменился. Откройте пульт ведущей вкладки.');
    return bridge.snapshot();
  },

  label() {
    if (!this.isGM()) return 'Доступно ведущему';
    if (!this.setting('enabled')) return 'Наблюдение выключено';
    if (this.error) return 'Нужна проверка';
    if (!this.chosen()) return 'Канал ведёт другой GM';
    if (!this.held) return 'Ожидание ведущей вкладки';
    if (this.bridge?.pending?.stage === 'awaiting-approval') return 'Ждёт подтверждения';
    if (this.bridge?.pending) return 'Выполняется запрос';
    return 'Наблюдение активно';
  }
};

class SatoshiPanel extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: 'satoshi-live-panel', classes: ['satoshi-live-panel'], tag: 'section',
    window: { title: 'Satoshi Live', icon: 'fa-solid fa-satellite-dish', resizable: true },
    position: { width: 620, height: 'auto' }
  };

  async _renderHTML() {
    const content = document.createElement('section');
    content.className = 'sl-panel';
    const snapshot = controller.bridge?.snapshot();
    const state = snapshot?.bridge;
    const rows = [
      ['Мир', snapshot?.world?.title ?? game.world.title],
      ['Просматриваемая сцена', snapshot?.scene?.name ?? 'Нет готового снимка'],
      ['Игровая система', `${game.system.title ?? game.system.id} · ${game.system.version}`],
      ['Foundry', game.version],
      ['Открытые окна Foundry', snapshot ? String(snapshot.openWindows?.length ?? 0) : '—'],
      ['Последняя запись', controller.bridge?.lastPublished ? new Date(controller.bridge.lastPublished).toLocaleTimeString() : '—']
    ];
    content.innerHTML = `<header class="sl-header"><div class="sl-eyebrow">МАСТЕРСКАЯ САТОШИ · v${VERSION}</div>
      <h2>Satoshi <span>Live</span></h2><p>Связь с открытым миром Foundry.</p>
      <span class="sl-badge ${controller.held && !controller.error ? 'sl-badge-live' : ''}">${escapeHTML(controller.label())}</span></header>
      <dl class="sl-facts">${rows.map(([name,value]) => `<div><dt>${escapeHTML(name)}</dt><dd>${escapeHTML(value)}</dd></div>`).join('')}</dl>
      ${controller.error ? `<p class="sl-error">${escapeHTML(controller.error)}</p>` : ''}
      <section class="sl-channel"><h3>Состояние для помощника</h3><code>Data/satoshi-live/status.json</code>
        <p>Снимок обновляется при изменениях; подтверждение работы — не реже раза в 30 секунд при активной вкладке.</p></section>
      <div class="sl-options"><span>Чтение команд: <strong>${controller.setting('commands') ? 'включено' : 'выключено'}</strong></span>
        <span>Выполнение кода: <strong>${controller.setting('actions') ? 'с подтверждением' : 'выключено'}</strong></span></div>
      ${state?.pending ? `<p class="sl-pending">Запрос: ${escapeHTML(state.pending.op)} · ${escapeHTML(state.pending.id)}</p>` : ''}
      <footer class="sl-buttons"><button type="button" data-sl="publish"><i class="fa-solid fa-arrows-rotate"></i> Обновить снимок</button>
        <button type="button" data-sl="copy"><i class="fa-regular fa-copy"></i> Скопировать диагностику</button>
        <button type="button" data-sl="refresh" class="sl-secondary">Обновить пульт</button></footer>
      <p class="sl-footnote">Satoshi Live показывает состояние выбранного GM-клиента. Подтверждение требуется для каждого действия с кодом.</p>`;
    content.querySelector('[data-sl="publish"]').addEventListener('click', async () => {
      try { await controller.publish(); await this.render({ force: true }); ui.notifications.info('Satoshi Live: снимок обновлён.'); }
      catch(error) { ui.notifications.warn(error.message); }
    });
    content.querySelector('[data-sl="copy"]').addEventListener('click', async () => {
      try {
        const value = controller.bridge?.snapshot();
        if (!value) throw new Error('В этой вкладке ещё нет готового снимка.');
        await navigator.clipboard.writeText(JSON.stringify(value, null, 2));
        ui.notifications.info('Диагностика Satoshi Live скопирована.');
      } catch(error) { ui.notifications.warn(error.message); }
    });
    content.querySelector('[data-sl="refresh"]').addEventListener('click', () => this.render({ force: true }));
    return content;
  }

  _replaceHTML(result, content) { content.replaceChildren(result); }
}

const api = Object.freeze({
  version: VERSION,
  open() {
    if (!controller.isGM()) return ui.notifications.warn('Satoshi Live: пульт доступен ведущему.');
    panel ??= new SatoshiPanel();
    return panel.render({ force: true });
  },
  status() { return controller.isGM() ? controller.bridge?.snapshot() ?? null : null; },
  publish() { return controller.publish(); }
});

Hooks.once('init', () => {
  const onChange = () => { if (game.ready) controller.configure(); };
  game.settings.register(ID, 'enabled', { name: 'Satoshi Live: наблюдение',
    hint: 'Активный ведущий сохраняет состояние мира, сцены и открытых окон в Data/satoshi-live/status.json.',
    scope: 'world', config: true, type: Boolean, default: true, onChange });
  game.settings.register(ID, 'snapshotSeconds', { name: 'Интервал проверки состояния, секунды',
    hint: 'Новый файл записывается при изменениях или для подтверждения работы канала каждые 30 секунд.',
    scope: 'world', config: true, type: Number, default: 10, range: { min: 5, max: 30, step: 1 }, onChange });
  game.settings.register(ID, 'commands', { name: 'Принимать запросы Satoshi Live',
    hint: 'Разрешает диагностические запросы и чтение документов через отдельный файл satoshi-live/request.json.',
    scope: 'world', config: true, type: Boolean, default: true, onChange });
  game.settings.register(ID, 'actions', { name: 'Показывать запросы выполнения кода',
    hint: 'Каждое действие требует отдельного подтверждения ведущего с предварительным просмотром кода. Отключите для режима наблюдения.',
    scope: 'world', config: true, type: Boolean, default: true, onChange });
  game.settings.registerMenu(ID, 'panel', { name: 'Satoshi Live', label: 'Открыть пульт Satoshi Live',
    hint: 'Состояние канала и диагностика открытого мира.', icon: 'fa-solid fa-satellite-dish', type: SatoshiPanel, restricted: true });
  game.keybindings.register(ID, 'open', { name: 'Открыть Satoshi Live', restricted: true, editable: [], onDown: () => { api.open(); return true; } });
});

Hooks.once('ready', () => {
  game.modules.get(ID).api = api;
  globalThis.SatoshiLive = api;
  if (game.user.isGM) controller.configure();
  console.info(`Satoshi Live | v${VERSION} готов`);
});

Hooks.on('renderSettings', (_application, html) => {
  if (!game.user?.isGM) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root || root.querySelector('[data-satoshi-live]')) return;
  const button = document.createElement('button');
  button.type = 'button'; button.dataset.satoshiLive = 'open';
  button.innerHTML = '<i class="fa-solid fa-satellite-dish"></i> Satoshi Live';
  button.addEventListener('click', () => api.open());
  (root.querySelector('#game-settings') ?? root).append(button);
});

window.addEventListener('pagehide', () => { clearInterval(controller.timer); void controller.stopLeadership(); });
