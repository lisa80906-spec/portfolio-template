// Где команды берут доступ к Netlify. Ключи в чат не вводятся и в git не попадают.
// 1) .env в корне проекта (NETLIFY_AUTH_TOKEN, NETLIFY_SITE_ID) — если владелица его создала;
// 2) иначе — вход, сделанный через `npx netlify login`, и сайт, привязанный через `netlify link`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

export function credentials() {
  try {
    process.loadEnvFile(path.join(root, '.env'));
  } catch {}

  let token = process.env.NETLIFY_AUTH_TOKEN;
  if (!token) {
    const candidates = [
      path.join(os.homedir(), 'Library/Preferences/netlify/config.json'),
      path.join(os.homedir(), '.config/netlify/config.json'),
      path.join(process.env.APPDATA ?? '', 'netlify/Config/config.json'),
    ];
    for (const f of candidates) {
      try {
        const c = JSON.parse(fs.readFileSync(f, 'utf8'));
        token = c.users?.[c.userId]?.auth?.token;
        if (token) break;
      } catch {}
    }
  }

  let siteID = process.env.NETLIFY_SITE_ID;
  if (!siteID) {
    try {
      siteID = JSON.parse(fs.readFileSync(path.join(root, '.netlify/state.json'), 'utf8')).siteId;
    } catch {}
  }

  if (!token) fail('Нет входа в Netlify. Выполните: npx netlify login');
  if (!siteID) fail('Сайт не привязан к Netlify. Выполните: npx netlify link');
  return { token, siteID };
}

/** Основной адрес сайта, например https://your-name.netlify.app */
export async function siteUrl({ token, siteID }) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const res = await fetch(`https://api.netlify.com/api/v1/sites/${siteID}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) fail(`Netlify не ответил (${res.status}). Попробуйте ещё раз через минуту.`);
  const site = await res.json();
  return (site.ssl_url || site.url).replace(/\/$/, '');
}

export function fail(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}

/** --company "PAX" --lang ru --owner → { company: 'PAX', lang: 'ru', owner: true } */
export function args(argv = process.argv.slice(3)) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true;
    else {
      out[key] = next;
      i++;
    }
  }
  return out;
}
