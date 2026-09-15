import type { SupabaseClient } from '@supabase/supabase-js';

const EDITOR = /^(https:\/\/([a-z0-9-]+\.)*(lovable\.dev|gptengineer\.app)|http:\/\/localhost:\d+)$/;

export function createPreviewAuthStorage(dev = false): Storage {
  const memory = new Map<string, string>();
  const storage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, value); },
    removeItem: (key: string) => { memory.delete(key); },
    clear: () => { memory.clear(); },
    key: (index: number) => Array.from(memory.keys())[index] ?? null,
    get length() { return memory.size; },
  } as Storage;

  if (typeof window === 'undefined') return storage;

  const ancestor = (location.ancestorOrigins && location.ancestorOrigins[0]) || (document.referrer ? new URL(document.referrer).origin : '');
  const editorOrigins = ancestor && EDITOR.test(ancestor)
    ? [ancestor]
    : (dev ? ['https://lovable.dev', 'http://localhost:3000'] : ['https://lovable.dev']);
  const RESULT = 'lovable-preview-auth:result';
  const TIMEOUT = 2000;
  const newId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

  const request = (type: string, key: string, value?: string): Promise<{ ok: boolean; value?: string | null } | null> =>
    new Promise((resolve) => {
      const requestId = newId();
      let done = false;
      const timer: ReturnType<typeof setTimeout> = setTimeout(() => finish(null), TIMEOUT);
      const finish = (r: { ok: boolean; value?: string | null } | null) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener('message', onMessage);
        resolve(r);
      };
      const onMessage = (e: MessageEvent) => {
        if (editorOrigins.indexOf(e.origin) < 0) return;
        const d = e.data;
        if (d && d.type === RESULT && d.requestId === requestId) finish(d);
      };
      window.addEventListener('message', onMessage);
      window.parent.postMessage({ type: `lovable-preview-auth:${type}`, requestId, key, value }, '*');
    });

  return {
    getItem: (key) => { void request('get', key).then((r) => { if (r?.ok && r.value != null) memory.set(key, r.value); }); return memory.get(key) ?? null; },
    setItem: (key, value) => { memory.set(key, value); void request('set', key, value); },
    removeItem: (key) => { memory.delete(key); void request('remove', key); },
    clear: () => { memory.clear(); void request('clear', ''); },
    key: (index) => Array.from(memory.keys())[index] ?? null,
    get length() { return memory.size; },
  } as Storage;
}

export function createSupabasePreviewAuthStorage<T>(client: SupabaseClient<T>) {
  return client;
}
