// Персональные ссылки.
//   npm run link:create -- --company "PAX" --lang ru      (--days 30 — срок действия, --owner — ссылка владелицы)
//   npm run link:list
//   npm run link:off -- --company "PAX"
//   npm run link:on -- --company "PAX"
import { newId, newToken, isUsable } from '../access/core.ts';
import { adminStorage } from '../access/netlify-blobs.ts';
import { args, credentials, fail, siteUrl } from './netlify-env.mjs';

const cmd = process.argv[2];
const opt = args();
const creds = credentials();
const db = adminStorage(creds);

const fmt = (iso) =>
  iso ? new Date(iso).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Moscow' }) : '—';

function byCompany(links) {
  if (!opt.company || opt.company === true) fail('Укажите компанию: --company "Название"');
  const name = String(opt.company).trim().toLowerCase();
  const found = links.filter((l) => l.company.trim().toLowerCase() === name);
  if (!found.length) fail(`Ссылок для «${opt.company}» нет. Список: npm run link:list`);
  return found;
}

if (cmd === 'create') {
  if (!opt.company || opt.company === true) fail('Укажите компанию: --company "Название"');
  const lang = opt.lang === 'ru' ? 'ru' : 'en';
  if (opt.lang && opt.lang !== 'ru' && opt.lang !== 'en') fail('Язык может быть только en или ru');
  const days = opt.days ? Number(opt.days) : 0;
  if (opt.days && !(days > 0)) fail('--days должно быть числом дней, например --days 30');
  const link = {
    id: newId(),
    token: newToken(),
    company: String(opt.company).trim(),
    lang,
    createdAt: new Date().toISOString(),
    ...(days ? { expiresAt: new Date(Date.now() + days * 864e5).toISOString() } : {}),
    active: true,
    owner: opt.owner === true,
  };
  await db.saveLink(link);
  const base = opt.base ? String(opt.base).replace(/\/$/, '') : await siteUrl(creds);
  console.log(`\n✓ Ссылка для «${link.company}» (${lang.toUpperCase()}${link.owner ? ', владелица — просмотры не считаются' : ''})`);
  if (link.expiresAt) console.log(`  Действует до ${fmt(link.expiresAt)}`);
  console.log(`\n  ${base}/i/${link.token}\n`);
} else if (cmd === 'list') {
  const links = await db.listLinks();
  if (!links.length) {
    console.log('\nСсылок пока нет. Создать: npm run link:create -- --company "Название"\n');
    process.exit(0);
  }
  const rows = [];
  for (const l of links) {
    const keys = l.owner ? [] : await db.eventKeys(l.id);
    const lastMs = keys.length ? Number(keys.at(-1).split('/')[1].split('-')[0]) : 0;
    const status = !l.active ? 'отключена' : isUsable(l) ? 'работает' : 'истекла';
    rows.push({
      Компания: l.company + (l.owner ? ' (владелица)' : ''),
      Язык: l.lang.toUpperCase(),
      Статус: status,
      Создана: fmt(l.createdAt),
      'Последний визит': l.owner ? 'не считается' : lastMs ? fmt(new Date(lastMs).toISOString()) : '—',
    });
  }
  console.log();
  console.table(rows);
} else if (cmd === 'off' || cmd === 'on') {
  const found = byCompany(await db.listLinks());
  for (const l of found) await db.saveLink({ ...l, active: cmd === 'on' });
  const n = found.length;
  console.log(
    cmd === 'off'
      ? `\n✓ Доступ для «${found[0].company}» отключён${n > 1 ? ` (ссылок: ${n})` : ''}. У тех, кто уже вошёл, он закроется в течение минуты.\n`
      : `\n✓ Доступ для «${found[0].company}» снова включён${n > 1 ? ` (ссылок: ${n})` : ''}.\n`,
  );
} else {
  fail('Команды: create, list, off, on');
}
