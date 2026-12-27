// Проверка кейсов перед сборкой сайта.
// Для каждого кейса со status: published проверяет, что заполнены обязательные поля и разделы
// и не осталось текста-заглушки. Если что-то не так — сборка останавливается с понятным сообщением.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const ROOT = path.resolve('src/content/cases');
const SECTIONS = {
  en: { required: ['Situation', 'Task', 'Action', 'Result'], lessons: 'Lessons' },
  ru: { required: ['Ситуация', 'Задача', 'Что сделано', 'Результат'], lessons: 'Вывод' },
};
const PLACEHOLDERS = [
  /\[\s*(ВПИСАТЬ|FILL IN|НЕОБЯЗАТЕЛЬНО|OPTIONAL)/i,
  /XX\s*%/,
  /\bTODO\b/,
  /lorem ipsum/i,
];

const errors = [];
const published = { en: 0, ru: 0 };

for (const lang of Object.keys(SECTIONS)) {
  const dir = path.join(ROOT, lang);
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const rel = `src/content/cases/${lang}/${file}`;
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!m) {
      errors.push(`${rel}: не найден блок полей между строками ---`);
      continue;
    }
    let data;
    try {
      data = parse(m[1]) ?? {};
    } catch (e) {
      errors.push(`${rel}: ошибка в полях (YAML): ${e.message.split('\n')[0]}`);
      continue;
    }
    if (data.status !== 'published') continue;
    published[lang]++;

    const err = (msg) => errors.push(`${rel}: ${msg}`);
    const empty = (v) => v === undefined || v === null || String(v).trim() === '';

    for (const f of ['title', 'summary', 'period', 'role']) if (empty(data[f])) err(`пустое поле «${f}»`);
    if (empty(data.headline_metric?.value)) err('пустое поле «headline_metric.value» (главная цифра)');
    if (empty(data.headline_metric?.label)) err('пустое поле «headline_metric.label» (подпись к главной цифре)');
    (data.metrics ?? []).forEach((x, i) => {
      if (!x) return;
      const hasV = !empty(x.value), hasL = !empty(x.label);
      if (hasV !== hasL) err(`показатель №${i + 1}: заполнено только значение или только подпись`);
    });
    if (!empty(data.cover) && empty(data.cover_alt)) err('у обложки нет описания «cover_alt»');
    (data.links ?? []).forEach((l, i) => {
      if (empty(l?.label)) err(`кнопка-ссылка №${i + 1}: нет текста «label»`);
      if (!/^https:\/\/\S+$/.test(l?.url ?? '')) err(`кнопка-ссылка №${i + 1}: адрес должен начинаться с https://`);
    });
    (data.gallery ?? []).forEach((g, i) => {
      if (empty(g?.alt)) err(`скриншот №${i + 1}: нет описания «alt»`);
    });

    // разделы текста
    const body = m[2];
    const parts = body.split(/^##\s+/m).slice(1).map((p) => {
      const nl = p.indexOf('\n');
      return { title: (nl < 0 ? p : p.slice(0, nl)).trim(), text: nl < 0 ? '' : p.slice(nl + 1).trim() };
    });
    for (const title of SECTIONS[lang].required) {
      const sec = parts.find((p) => p.title === title);
      if (!sec) err(`нет раздела «## ${title}»`);
      else if (!sec.text) err(`раздел «${title}» пустой`);
    }

    // заглушки — во всём файле, кроме строк-комментариев в полях
    const scan = m[1].split('\n').filter((l) => !l.trim().startsWith('#')).join('\n') + '\n' + body;
    scan.split('\n').forEach((line, i) => {
      if (PLACEHOLDERS.some((re) => re.test(line))) err(`осталась заглушка: «${line.trim().slice(0, 80)}»`);
    });
  }
}

if (errors.length) {
  console.error('\n✖ Сборка остановлена: в опубликованных кейсах есть незаполненные места.\n');
  for (const e of errors) console.error('  • ' + e);
  console.error('\nИсправьте их или верните кейсу status: draft.\n');
  process.exit(1);
}

const total = Math.max(published.en, published.ru);
console.log(`✓ Кейсы проверены. Опубликовано: EN ${published.en}, RU ${published.ru}.`);
if (total < 3) {
  console.warn('  ⚠ Опубликовано меньше трёх кейсов. Перед отправкой первой ссылки компании нужно хотя бы три.');
}
