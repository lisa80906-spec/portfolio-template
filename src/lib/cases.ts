import { getCollection, type CollectionEntry } from 'astro:content';
import { LANGS, type Lang } from '../i18n/ui';

/**
 * Черновики показываются только локально (npm run dev) и на preview Netlify.
 * В production-сборку они не попадают.
 */
export const SHOW_DRAFTS =
  import.meta.env.DEV ||
  ['deploy-preview', 'branch-deploy'].includes(process.env.CONTEXT ?? '') ||
  process.env.SHOW_DRAFTS === '1';

export type CaseEntry = CollectionEntry<'cases'> & {
  /** язык, на котором написан текст */
  lang: Lang;
  slug: string;
  /** true — перевода на язык страницы нет, показываем другую версию */
  fallback: boolean;
};

async function all() {
  const entries = await getCollection('cases', ({ data }) =>
    SHOW_DRAFTS ? true : data.status === 'published',
  );
  return entries.map((e) => {
    const [l, ...rest] = e.id.split('/');
    return { entry: e, lang: l as Lang, slug: rest.join('/') };
  });
}

/** Кейсы для страницы на языке `lang`. Если перевода нет — берётся версия на другом языке. */
export async function getCases(lang: Lang): Promise<CaseEntry[]> {
  const list = await all();
  const slugs = [...new Set(list.map((x) => x.slug))];
  const out: CaseEntry[] = [];
  for (const slug of slugs) {
    const own = list.find((x) => x.slug === slug && x.lang === lang);
    const other = list.find((x) => x.slug === slug && x.lang !== lang);
    const pick = own ?? other;
    if (!pick) continue;
    out.push({ ...pick.entry, lang: pick.lang, slug, fallback: !own });
  }
  return out.sort((a, b) => a.data.order - b.data.order || a.slug.localeCompare(b.slug));
}

export interface CasePath {
  params: { lang: Lang; slug: string };
  props: { entry: CaseEntry; next?: CaseEntry };
}

export async function getAllCasePaths(): Promise<CasePath[]> {
  const paths: CasePath[] = [];
  for (const lang of LANGS) {
    const cases = await getCases(lang);
    cases.forEach((entry, i) => {
      const next = cases.length > 1 ? cases[(i + 1) % cases.length] : undefined;
      paths.push({ params: { lang, slug: entry.slug }, props: { entry, next } });
    });
  }
  return paths;
}

/** Обязательные разделы кейса по языку (заголовки «## …» в тексте) */
export const STAR_SECTIONS: Record<Lang, { required: string[]; lessons: string }> = {
  en: { required: ['Situation', 'Task', 'Action', 'Result'], lessons: 'Lessons' },
  ru: { required: ['Ситуация', 'Задача', 'Что сделано', 'Результат'], lessons: 'Вывод' },
};
