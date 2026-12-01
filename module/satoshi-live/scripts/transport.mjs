const encoder = new TextEncoder();

/** The module's file channel is wholly contained in Data/satoshi-live. */
export class FoundryFileIO {
  constructor({ picker, route, fetchImpl = globalThis.fetch.bind(globalThis), root = 'satoshi-live' }) {
    // Browser fetch requires its Window receiver when stored on another object.
    Object.assign(this, { picker, route, fetchImpl, root });
    this.directories = new Set();
  }

  path(relative) {
    if (typeof relative !== 'string' || relative.includes('..') || !/^[a-zA-Z0-9_./-]+$/.test(relative) || relative.startsWith('/')) {
      throw new Error('Недопустимый путь Satoshi Live.');
    }
    return `${this.root}/${relative}`;
  }

  async ensureDirectory(path) {
    if (this.directories.has(path)) return;
    const exists = async () => {
      try {
        const result = await this.picker.browse('data', path);
        return !result?.error && String(result?.target ?? '').replace(/\/$/, '') === path;
      } catch { return false; }
    };
    if (!(await exists())) {
      try {
        const result = await this.picker.createDirectory('data', path);
        if (result?.error) throw new Error(String(result.error));
      } catch (error) {
        if (!(await exists())) throw error;
      }
      if (!(await exists())) throw new Error(`Foundry не подтвердил создание папки ${path}.`);
    }
    this.directories.add(path);
  }

  async prepare() {
    await this.ensureDirectory(this.root);
    await this.ensureDirectory(`${this.root}/responses`);
    await this.ensureDirectory(`${this.root}/actions`);
  }

  async readText(relative, maxBytes = 32768) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const url = `${this.route(this.path(relative))}?satoshi_live=${Date.now()}`;
      const response = await this.fetchImpl(url, { cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Чтение ${relative}: HTTP ${response.status}`);
      if (Number(response.headers.get('content-length')) > maxBytes) throw new Error('Файл превышает допустимый размер.');
      if (!response.body?.getReader) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.byteLength > maxBytes) throw new Error('Файл превышает допустимый размер.');
        return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
      let bytes = 0, text = '';
      try {
        while (true) {
          const part = await reader.read();
          if (part.done) break;
          bytes += part.value.byteLength;
          if (bytes > maxBytes) { await reader.cancel(); throw new Error('Файл превышает допустимый размер.'); }
          text += decoder.decode(part.value, { stream: true });
        }
        return text + decoder.decode();
      } finally { reader.releaseLock(); }
    } finally { clearTimeout(timeout); }
  }

  async writeJSON(relative, value) {
    const full = this.path(relative);
    const slash = full.lastIndexOf('/');
    const directory = full.slice(0, slash), name = full.slice(slash + 1);
    const text = JSON.stringify(value);
    if (encoder.encode(text).byteLength > 96 * 1024) throw new Error('Ответ превышает 96 КиБ.');
    await this.ensureDirectory(directory);
    const result = await this.picker.upload('data', directory,
      new File([text], name, { type: 'application/json' }), {}, { notify: false });
    if (!result || result.error || !result.path) throw new Error(String(result?.error ?? 'Foundry не подтвердил сохранение файла.'));
    return result.path;
  }
}
