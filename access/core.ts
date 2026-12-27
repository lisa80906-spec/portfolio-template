/**
 * Доступ по персональным ссылкам: общая логика без привязки к хостингу.
 *
 * Здесь нет ничего специфичного для Netlify — только стандартные Web API
 * (Request, Response, crypto). Хранилище подключается через интерфейс Storage,
 * поэтому при переезде на свой сервер достаточно написать другой адаптер
 * хранилища и вызвать handle() из своего сервера. Страницы сайта не меняются.
 */

export type Lang = 'en' | 'ru';

export interface LinkRecord {
  id: string;
  token: string;
  company: string;
  lang: Lang;
  createdAt: string;
  expiresAt?: string;
  active: boolean;
  /** ссылка владелицы: её просмотры не считаются */
  owner: boolean;
}

export type EventType = 'view' | 'time' | 'click';

export interface ViewEvent {
  t: string; // время события, ISO
  type: EventType;
  path: string; // адрес страницы, например /ru/cases/example-launch/
  sid: string; // случайный номер вкладки — чтобы считать визиты, а не просмотры
  ms?: number; // для type=time: сколько миллисекунд страница была видна
  target?: string; // для type=click: telegram | email | email-copy | cv | case-link
}

export interface Storage {
  /** Ссылка по токену или null. Ошибка хранилища — исключение (тогда доступ закрыт). */
  getLink(token: string): Promise<LinkRecord | null>;
  saveEvent(linkId: string, event: ViewEvent): Promise<void>;
}

export const COOKIE = 'pf_access';
export const COOKIE_MAX_AGE = 30 * 24 * 60 * 60; // 30 дней
/** Сколько секунд функция помнит ответ хранилища. Отключение ссылки срабатывает не позже. */
export const CACHE_SECONDS = 15;

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/; // 32 случайных байта = 256 бит в base64url
const CLICK_TARGETS = new Set(['telegram', 'email', 'email-copy', 'cv', 'case-link']);

import { SITE, contacts as CONTACTS } from './site.ts';
export { CONTACTS };

export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function newId(): string {
  return [...crypto.getRandomValues(new Uint8Array(6))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isTokenFormat(token: string | undefined | null): token is string {
  return !!token && TOKEN_RE.test(token);
}

/** Ссылка действует: включена и не истекла */
export function isUsable(link: LinkRecord | null, now = Date.now()): link is LinkRecord {
  if (!link || !link.active) return false;
  if (link.expiresAt && Date.parse(link.expiresAt) <= now) return false;
  return true;
}

/** Проверяет и очищает событие от страницы. Всё лишнее отбрасывается. */
export function parseEvent(raw: unknown): ViewEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const type = r.type;
  if (type !== 'view' && type !== 'time' && type !== 'click') return null;
  const path = typeof r.path === 'string' ? r.path : '';
  if (!/^\/[A-Za-z0-9\-_/.]{0,150}$/.test(path)) return null;
  const sid = typeof r.sid === 'string' ? r.sid : '';
  if (!/^[a-z0-9]{8,32}$/.test(sid)) return null;
  const ev: ViewEvent = { t: new Date().toISOString(), type, path, sid };
  if (type === 'time') {
    const ms = Number(r.ms);
    if (!Number.isFinite(ms) || ms < 0 || ms > 4 * 60 * 60 * 1000) return null;
    ev.ms = Math.round(ms);
  }
  if (type === 'click') {
    const target = typeof r.target === 'string' ? r.target : '';
    if (!CLICK_TARGETS.has(target)) return null;
    ev.target = target;
  }
  return ev;
}

export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

const GATE_TEXT: Record<Lang, { name: string; phrase: string; telegram: string; email: string; title: string; unavailable: string }> = {
  en: {
    name: SITE.name.en,
    phrase: 'This portfolio is available by personal link',
    telegram: 'Message on Telegram',
    email: 'Email',
    title: `${SITE.name.en} — portfolio`,
    unavailable: 'The site is temporarily unavailable. Please try again in a few minutes.',
  },
  ru: {
    name: SITE.name.ru,
    phrase: 'Портфолио доступно по персональной ссылке',
    telegram: 'Написать в Telegram',
    email: 'Почта',
    title: `${SITE.name.ru} — портфолио`,
    unavailable: 'Сайт временно недоступен. Попробуйте через несколько минут.',
  },
};

/**
 * Страница без доступа. Полностью самостоятельная: стили внутри,
 * без шрифтов, картинок и скриптов сайта. Ничего не говорит о кейсах.
 */
export function gatePage(lang: Lang, opts: { unavailable?: boolean } = {}): string {
  const s = GATE_TEXT[lang];
  const tg = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.3 13 1.5 11.5c-1-.3-1-1 .2-1.5l18.8-7.2c.9-.3 1.6.2 1.4 1.5Z"/></svg>`;
  const mail = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<title>${s.title}</title>
<style>
  *{box-sizing:border-box;margin:0}
  html{color-scheme:light}
  body{min-height:100vh;display:grid;place-items:center;padding:1.25rem;background:#f6f9fb;color:#2d3a4b;
    font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  main{width:100%;max-width:520px;background:#fff;border-radius:24px;padding:clamp(1.75rem,6vw,3rem);
    box-shadow:0 1px 2px rgba(45,72,105,.03),0 10px 30px rgba(45,72,105,.05);text-align:center}
  h1{font-size:clamp(1.5rem,5vw,1.875rem);line-height:1.2;letter-spacing:-.01em;margin-bottom:.75rem}
  p{color:#546478;margin-bottom:2rem}
  .row{display:flex;flex-wrap:wrap;gap:.75rem;justify-content:center}
  a{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:50px;padding:0 1.5rem;
    border-radius:999px;font-weight:700;font-size:.875rem;text-decoration:none}
  .tg{background:#2c78a8;color:#fff}
  .tg:hover{background:#25688f}
  .em{background:#edf4f9;color:#2c78a8}
  .em:hover{background:#e1ecf5}
  a:focus-visible{outline:3px solid #3d8fc0;outline-offset:3px}
  @media (max-width:420px){.row{flex-direction:column}a{width:100%}}
</style>
</head>
<body>
<main>
  <h1>${s.name}</h1>
  <p>${opts.unavailable ? s.unavailable : s.phrase}</p>
  <div class="row">
    <a class="tg" href="${CONTACTS.telegram}" target="_blank" rel="noopener">${tg}${s.telegram}</a>
    <a class="em" href="mailto:${CONTACTS.email}">${mail}${s.email}</a>
  </div>
</main>
</body>
</html>`;
}

/** Язык страницы без доступа: по адресу (/ru/…), иначе по языку браузера */
export function guessLang(req: Request): Lang {
  const path = new URL(req.url).pathname;
  if (path.startsWith('/ru/') || path === '/ru') return 'ru';
  if (path.startsWith('/en/') || path === '/en') return 'en';
  const al = (req.headers.get('accept-language') ?? '').toLowerCase();
  return al.startsWith('ru') ? 'ru' : 'en';
}

const BASE_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'private, no-store',
};

function gateResponse(req: Request, status: number, unavailable = false): Response {
  return new Response(gatePage(guessLang(req), { unavailable }), {
    status,
    headers: { ...BASE_HEADERS, 'Content-Type': 'text/html; charset=utf-8' },
  });
}

/** Короткая память ответов хранилища, чтобы не обращаться к нему на каждую картинку */
const cache = new Map<string, { link: LinkRecord | null; at: number }>();

async function lookup(storage: Storage, token: string): Promise<LinkRecord | null> {
  const hit = cache.get(token);
  if (hit && Date.now() - hit.at < CACHE_SECONDS * 1000) return hit.link;
  const link = await storage.getLink(token); // ошибка уходит наверх → доступ закрыт
  cache.set(token, { link, at: Date.now() });
  if (cache.size > 500) cache.delete(cache.keys().next().value as string);
  return link;
}

export function cookieHeader(token: string, secure: boolean): string {
  return `${COOKIE}=${token}; Path=/; Max-Age=${COOKIE_MAX_AGE}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
}

/**
 * Главный обработчик. Возвращает готовый ответ (страница без доступа, редирект,
 * ответ на событие) или null — тогда сервер отдаёт запрошенный файл сайта,
 * добавив заголовки из withAccessHeaders().
 */
export async function handle(
  req: Request,
  storage: Storage,
): Promise<{ response: Response } | { pass: true; link: LinkRecord }> {
  const url = new URL(req.url);
  const path = url.pathname;
  const secure = url.protocol === 'https:';

  try {
    // 1. Вход по персональной ссылке
    const m = path.match(/^\/i\/([^/]+)\/?$/);
    if (m) {
      const token = m[1];
      const link = isTokenFormat(token) ? await storage.getLink(token) : null;
      if (!isUsable(link)) return { response: gateResponse(req, 403) };
      cache.set(token, { link, at: Date.now() });
      return {
        response: new Response(null, {
          status: 302,
          headers: { ...BASE_HEADERS, Location: `/${link.lang}/`, 'Set-Cookie': cookieHeader(token, secure) },
        }),
      };
    }

    // 2. Все остальные адреса — только с действующей cookie
    const token = readCookie(req.headers.get('cookie'), COOKIE);
    const link = isTokenFormat(token) ? await lookup(storage, token) : null;
    if (!isUsable(link)) {
      if (path === '/api/event') return { response: new Response(null, { status: 403, headers: BASE_HEADERS }) };
      return { response: gateResponse(req, 403) };
    }

    // 3. События просмотров от страницы
    if (path === '/api/event') {
      if (req.method !== 'POST') return { response: new Response(null, { status: 405, headers: BASE_HEADERS }) };
      if (!link.owner) {
        const body = await req.text();
        if (body.length <= 1024) {
          let ev: ViewEvent | null = null;
          try {
            ev = parseEvent(JSON.parse(body));
          } catch {
            ev = null;
          }
          if (ev) await storage.saveEvent(link.id, ev);
        }
      }
      return { response: new Response(null, { status: 204, headers: BASE_HEADERS }) };
    }

    // 4. Корень сайта — на главную на языке ссылки
    if (path === '/') {
      return { response: new Response(null, { status: 302, headers: { ...BASE_HEADERS, Location: `/${link.lang}/` } }) };
    }

    return { pass: true, link };
  } catch {
    // Хранилище недоступно — доступ закрыт, а не открыт
    return { response: gateResponse(req, 503, true) };
  }
}

/** Заголовки для разрешённого ответа: запрет индексации и без общих кэшей */
export function withAccessHeaders(res: Response): Response {
  const out = new Response(res.body, res);
  out.headers.set('X-Robots-Tag', BASE_HEADERS['X-Robots-Tag']);
  out.headers.set('Referrer-Policy', BASE_HEADERS['Referrer-Policy']);
  out.headers.set('Cache-Control', 'private, no-cache');
  return out;
}
