// Отчёт о просмотрах: npm run stats
// Собирает события из Netlify Blobs, создаёт stats-report.html на компьютере и открывает его.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import YAML from 'yaml';
import { isUsable } from '../access/core.ts';
import { adminStorage } from '../access/netlify-blobs.ts';
import { credentials } from './netlify-env.mjs';

const root = path.resolve(import.meta.dirname, '..');
const db = adminStorage(credentials());

// Названия кейсов по адресу страницы
const titles = {};
for (const lang of ['ru', 'en']) {
  const dir = path.join(root, 'src/content/cases', lang);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const fm = fs.readFileSync(path.join(dir, f), 'utf8').match(/^---\n([\s\S]*?)\n---/);
    const slug = f.replace(/\.md$/, '');
    if (fm) titles[slug] ??= YAML.parse(fm[1]).title?.split(':')[0];
    if (lang === 'ru' && fm) titles[slug] = YAML.parse(fm[1]).title?.split(':')[0];
  }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const when = (iso) =>
  iso ? new Date(iso).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow' }) : '—';
const dur = (ms) => {
  if (!ms) return '—';
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} с`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} мин ${s % 60 ? `${s % 60} с` : ''}`.trim();
  return `${Math.floor(m / 60)} ч ${m % 60} мин`;
};
const pageName = (p) => {
  const m = p.match(/^\/(en|ru)\/cases\/([^/]+)\/?$/);
  if (m) return { kind: 'case', slug: m[2], label: titles[m[2]] ?? m[2] };
  if (/^\/(en|ru)\/?$/.test(p)) return { kind: 'home', label: 'Главная' };
  return { kind: 'other', label: p };
};

const links = (await db.listLinks()).filter((l) => !l.owner);
const cards = [];
let totalVisits = 0;

for (const l of links) {
  const evs = await db.events(l.id);
  const views = evs.filter((e) => e.type === 'view');
  const sessions = new Set(views.map((e) => e.sid));
  totalVisits += sessions.size;
  const clicks = { telegram: 0, email: 0, cv: 0 };
  for (const e of evs.filter((e) => e.type === 'click')) {
    if (e.target === 'telegram') clicks.telegram++;
    else if (e.target === 'email' || e.target === 'email-copy') clicks.email++;
    else if (e.target === 'cv') clicks.cv++;
  }
  // Время по страницам
  const pages = new Map();
  for (const e of evs) {
    const p = pageName(e.path);
    const key = p.kind === 'case' ? `case:${p.slug}` : p.label;
    const row = pages.get(key) ?? { ...p, views: 0, ms: 0, first: e.t };
    if (e.type === 'view') row.views++;
    if (e.type === 'time') row.ms += e.ms ?? 0;
    pages.set(key, row);
  }
  const rows = [...pages.values()].filter((r) => r.views > 0 || r.ms > 0);
  const caseRows = rows.filter((r) => r.kind === 'case').sort((a, b) => b.views - a.views || b.ms - a.ms);
  const otherRows = rows.filter((r) => r.kind !== 'case');
  const totalMs = rows.reduce((s, r) => s + r.ms, 0);
  const status = !l.active ? 'off' : isUsable(l) ? 'on' : 'expired';

  cards.push({ l, views, sessions, clicks, caseRows, otherRows, totalMs, status, last: views.at(-1)?.t ?? evs.at(-1)?.t });
}

cards.sort((a, b) => (b.last ?? '').localeCompare(a.last ?? ''));

const statusLabel = { on: 'работает', off: 'отключена', expired: 'истекла' };
const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Статистика портфолио</title>
<style>
  *{box-sizing:border-box;margin:0}
  body{background:#f6f9fb;color:#2d3a4b;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:clamp(1rem,4vw,3rem)}
  .wrap{max-width:1000px;margin:0 auto}
  h1{font-size:1.75rem;margin-bottom:.25rem} .sub{color:#546478;margin-bottom:2rem}
  .card{background:#fff;border-radius:20px;padding:1.5rem 1.75rem;margin-bottom:1.25rem;box-shadow:0 10px 30px rgba(45,72,105,.05)}
  .head{display:flex;flex-wrap:wrap;align-items:baseline;gap:.5rem 1rem;margin-bottom:1rem}
  h2{font-size:1.25rem} .tag{font-size:.75rem;font-weight:700;padding:.15rem .6rem;border-radius:999px;background:#edf4f9;color:#2c78a8}
  .tag.off,.tag.expired{background:#fbeaea;color:#a33}
  .nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.75rem;margin-bottom:1.25rem}
  .num{background:#f6f9fb;border-radius:14px;padding:.75rem 1rem} .num b{display:block;font-size:1.25rem} .num span{font-size:.8125rem;color:#546478}
  table{width:100%;border-collapse:collapse;font-size:.875rem;table-layout:fixed} td.r,th.r{width:110px} th,td{text-align:left;padding:.45rem .5rem;border-top:1px solid #eef2f6}
  th{color:#546478;font-weight:600} td.r,th.r{text-align:right;white-space:nowrap}
  .empty{color:#546478} h3{font-size:.875rem;margin:1rem 0 .25rem;color:#546478;font-weight:600}
  .note{font-size:.8125rem;color:#546478;margin-top:2rem}
</style></head><body><div class="wrap">
<h1>Статистика портфолио</h1>
<p class="sub">Обновлено ${esc(when(new Date().toISOString()))} (время московское) · ссылок: ${cards.length} · визитов всего: ${totalVisits}</p>
${
  cards.length
    ? cards
        .map(
          (c) => `<section class="card">
  <div class="head"><h2>${esc(c.l.company)}</h2><span class="tag ${c.status}">${statusLabel[c.status]}</span><span class="tag">${c.l.lang.toUpperCase()}</span></div>
  ${
    c.views.length || c.clicks.telegram || c.clicks.email
      ? `<div class="nums">
    <div class="num"><b>${c.sessions.size}</b><span>визитов</span></div>
    <div class="num"><b>${c.views.length}</b><span>просмотров страниц</span></div>
    <div class="num"><b>${dur(c.totalMs)}</b><span>примерно на сайте</span></div>
    <div class="num"><b>${c.clicks.telegram}</b><span>кликов Telegram</span></div>
    <div class="num"><b>${c.clicks.email}</b><span>кликов почта</span></div>
    <div class="num"><b>${c.clicks.cv}</b><span>скачиваний CV</span></div>
  </div>
  <table><tr><th>Первый визит</th><td>${esc(when(c.views[0]?.t))}</td></tr><tr><th>Последний визит</th><td>${esc(when(c.last))}</td></tr></table>
  <h3>Открытые кейсы</h3>
  ${
    c.caseRows.length
      ? `<table><tr><th>Кейс</th><th class="r">Просмотры</th><th class="r">Время</th></tr>${c.caseRows
          .map((r) => `<tr><td>${esc(r.label)}</td><td class="r">${r.views}</td><td class="r">${dur(r.ms)}</td></tr>`)
          .join('')}</table>`
      : '<p class="empty">Кейсы не открывали</p>'
  }
  ${
    c.otherRows.length
      ? `<h3>Другие страницы</h3><table><tr><th>Страница</th><th class="r">Просмотры</th><th class="r">Время</th></tr>${c.otherRows
          .map((r) => `<tr><td>${esc(r.label)}</td><td class="r">${r.views}</td><td class="r">${dur(r.ms)}</td></tr>`)
          .join('')}</table>`
      : ''
  }`
      : '<p class="empty">Пока не открывали</p>'
  }
</section>`,
        )
        .join('\n')
    : '<p class="empty">Ссылок для компаний пока нет.</p>'
}
<p class="note">Видно, какая ссылка открыта, но не какой человек: ссылку могли переслать. Визит — одна вкладка браузера. Просмотр засчитывается, когда страница была видна не меньше 3 секунд, поэтому превью в мессенджерах не считаются. Время примерное: считается, пока вкладка на экране. Просмотры владелицы не учитываются.</p>
</div></body></html>`;

const out = path.join(root, 'stats-report.html');
fs.writeFileSync(out, html);
console.log(`\n✓ Отчёт: ${out}\n`);
if (!process.env.NO_OPEN) execFile(process.platform === 'darwin' ? 'open' : 'xdg-open', [out]);
