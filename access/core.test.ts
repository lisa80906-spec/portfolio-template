// Проверки логики доступа: npm run test:access
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { handle, newToken, type LinkRecord, type Storage, type ViewEvent } from './core.ts';

function fakeStorage(links: LinkRecord[], opts: { broken?: boolean } = {}) {
  const events: { id: string; ev: ViewEvent }[] = [];
  const storage: Storage = {
    async getLink(token) {
      if (opts.broken) throw new Error('storage down');
      return links.find((l) => l.token === token) ?? null;
    },
    async saveEvent(id, ev) {
      events.push({ id, ev });
    },
  };
  return { storage, events };
}

function link(over: Partial<LinkRecord> = {}): LinkRecord {
  return {
    id: Math.random().toString(16).slice(2, 10),
    token: newToken(),
    company: 'PAX',
    lang: 'en',
    createdAt: new Date().toISOString(),
    active: true,
    owner: false,
    ...over,
  };
}

const req = (path: string, init: RequestInit & { cookie?: string } = {}) =>
  new Request(`https://your-name.netlify.app${path}`, {
    ...init,
    headers: { ...(init.cookie ? { cookie: `pf_access=${init.cookie}` } : {}), ...(init.headers ?? {}) },
  });

const status = (r: Awaited<ReturnType<typeof handle>>) => ('response' in r ? r.response.status : 200);

test('без ссылки закрыты главная, кейс, картинка и PDF', async () => {
  const { storage } = fakeStorage([link()]);
  for (const p of ['/en/', '/ru/cases/example-launch/', '/_astro/1-chat.abc.webp', '/cv/CV-en.pdf', '/']) {
    const r = await handle(req(p), storage);
    assert.equal(status(r), 403, p);
    const body = 'response' in r ? await r.response.text() : '';
    assert.match(body, /available by personal link|доступно по персональной ссылке/);
    assert.doesNotMatch(body, /example-launch|cases/i);
    assert.equal('response' in r && r.response.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive');
  }
});

test('ссылка ставит cookie и ведёт на язык ссылки', async () => {
  const ru = link({ lang: 'ru' });
  const en = link();
  const { storage } = fakeStorage([ru, en]);
  const r1 = await handle(req(`/i/${ru.token}`), storage);
  assert.ok('response' in r1);
  assert.equal(r1.response.status, 302);
  assert.equal(r1.response.headers.get('location'), '/ru/');
  const c = r1.response.headers.get('set-cookie')!;
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Max-Age=2592000', `pf_access=${ru.token}`]) assert.ok(c.includes(part), part);
  const r2 = await handle(req(`/i/${en.token}`), storage);
  assert.ok('response' in r2 && r2.response.headers.get('location') === '/en/');
  // с cookie страницы открываются
  assert.ok('pass' in (await handle(req('/ru/cases/example-launch/', { cookie: ru.token }), storage)));
});

test('неверная, отключённая и истекшая ссылки не пускают', async () => {
  const off = link({ active: false });
  const old = link({ expiresAt: new Date(Date.now() - 1000).toISOString() });
  const { storage } = fakeStorage([off, old]);
  assert.equal(status(await handle(req(`/i/${off.token}`), storage)), 403);
  assert.equal(status(await handle(req(`/i/${old.token}`), storage)), 403);
  assert.equal(status(await handle(req(`/i/${newToken()}`), storage)), 403);
  assert.equal(status(await handle(req('/i/short'), storage)), 403);
  assert.equal(status(await handle(req('/en/', { cookie: off.token }), storage)), 403);
});

test('отключение срабатывает у вошедшего не позже чем через минуту', async () => {
  mock.timers.enable({ apis: ['Date'], now: Date.now() });
  try {
    const l = link();
    const { storage } = fakeStorage([l]);
    assert.ok('pass' in (await handle(req('/en/', { cookie: l.token }), storage)));
    l.active = false; // владелица выполнила link:off
    mock.timers.tick(16_000);
    assert.equal(status(await handle(req('/en/', { cookie: l.token }), storage)), 403);
  } finally {
    mock.timers.reset();
  }
});

test('хранилище недоступно — доступ закрыт', async () => {
  const l = link();
  const { storage } = fakeStorage([l], { broken: true });
  assert.equal(status(await handle(req(`/i/${l.token}`), storage)), 503);
  assert.equal(status(await handle(req('/en/', { cookie: newToken() }), storage)), 503);
});

test('события сохраняются, просмотры владелицы — нет', async () => {
  const guest = link();
  const owner = link({ owner: true });
  const { storage, events } = fakeStorage([guest, owner]);
  const body = JSON.stringify({ type: 'view', path: '/en/cases/example-launch/', sid: 'abc12345', ip: '1.2.3.4' });
  assert.equal(status(await handle(req('/api/event', { method: 'POST', body, cookie: guest.token }), storage)), 204);
  assert.equal(status(await handle(req('/api/event', { method: 'POST', body, cookie: owner.token }), storage)), 204);
  assert.equal(events.length, 1);
  assert.equal(events[0].id, guest.id);
  assert.equal((events[0].ev as unknown as Record<string, unknown>).ip, undefined, 'лишние поля отбрасываются');
  // без cookie события не принимаются
  assert.equal(status(await handle(req('/api/event', { method: 'POST', body }), storage)), 403);
  // мусор не сохраняется
  await handle(req('/api/event', { method: 'POST', body: '{"type":"hack"}', cookie: guest.token }), storage);
  assert.equal(events.length, 1);
});

test('корень ведёт на язык ссылки', async () => {
  const l = link({ lang: 'ru' });
  const { storage } = fakeStorage([l]);
  const r = await handle(req('/', { cookie: l.token }), storage);
  assert.ok('response' in r && r.response.headers.get('location') === '/ru/');
});
