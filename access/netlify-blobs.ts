/**
 * Хранилище ссылок и событий в Netlify Blobs.
 * Единственный файл, который нужно заменить при переезде с Netlify.
 *
 * Хранилище «links»:  t/<токен>              → LinkRecord
 * Хранилище «events»: <id ссылки>/<время>-<случайное> → ViewEvent
 * Каждое событие — отдельная запись: общий счётчик терял бы данные при одновременных визитах.
 */
import { getStore } from '@netlify/blobs';
import type { LinkRecord, Storage, ViewEvent } from './core.ts';

export interface Credentials {
  siteID: string;
  token: string;
}

function stores(creds?: Credentials) {
  const extra = creds ? { siteID: creds.siteID, token: creds.token } : {};
  return {
    links: getStore({ name: 'links', consistency: 'strong', ...extra }),
    events: getStore({ name: 'events', ...extra }),
  };
}

/** Для Edge Function: настройки берутся из окружения Netlify */
export function netlifyStorage(creds?: Credentials): Storage {
  const s = stores(creds);
  return {
    async getLink(token) {
      return (await s.links.get(`t/${token}`, { type: 'json' })) as LinkRecord | null;
    },
    async saveEvent(linkId, event) {
      const rand = Math.random().toString(36).slice(2, 8);
      await s.events.setJSON(`${linkId}/${Date.now()}-${rand}`, event);
    },
  };
}

/** Для команд на компьютере владелицы */
export function adminStorage(creds: Credentials) {
  const s = stores(creds);
  return {
    async listLinks(): Promise<LinkRecord[]> {
      const { blobs } = await s.links.list({ prefix: 't/' });
      const out = await Promise.all(blobs.map((b) => s.links.get(b.key, { type: 'json' }) as Promise<LinkRecord | null>));
      return out.filter((x): x is LinkRecord => !!x).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async saveLink(link: LinkRecord) {
      await s.links.setJSON(`t/${link.token}`, link);
    },
    async eventKeys(linkId: string): Promise<string[]> {
      const { blobs } = await s.events.list({ prefix: `${linkId}/` });
      return blobs.map((b) => b.key).sort();
    },
    async events(linkId: string): Promise<ViewEvent[]> {
      const keys = await this.eventKeys(linkId);
      const out: ViewEvent[] = [];
      for (let i = 0; i < keys.length; i += 20) {
        const part = await Promise.all(keys.slice(i, i + 20).map((k) => s.events.get(k, { type: 'json' })));
        out.push(...(part.filter(Boolean) as ViewEvent[]));
      }
      return out.sort((a, b) => a.t.localeCompare(b.t));
    },
  };
}
