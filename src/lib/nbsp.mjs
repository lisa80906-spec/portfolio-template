// Числа вида «3 966», «10 400», «43 000+» не должны переноситься посередине.
// После сборки во всех страницах пробел между группами цифр в видимом тексте
// заменяется на неразрывный. Исходные тексты кейсов не меняются.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GROUP = /(\d) (?=\d{3}(?!\d))/g;
export const nb = (s) => s.replace(GROUP, '$1\u00A0');

/** Меняет только текст между тегами, не трогая атрибуты, <script> и <style> */
export function nbHtml(html) {
  return html
    .split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/i)
    .map((part, i) => (i % 2 ? part : part.replace(/>([^<]+)</g, (m, t) => `>${nb(t)}<`)))
    .join('');
}

export function numberNbsp() {
  return {
    name: 'number-nbsp',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const walk = (d) => {
          for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const p = path.join(d, e.name);
            if (e.isDirectory()) walk(p);
            else if (e.name.endsWith('.html')) fs.writeFileSync(p, nbHtml(fs.readFileSync(p, 'utf8')));
          }
        };
        walk(fileURLToPath(dir));
      },
    },
  };
}
