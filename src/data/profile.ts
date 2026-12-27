import type { Lang } from '../i18n/ui';

// Контакты берутся из access/site.ts — там же их видит страница «без доступа»
export { contacts } from '../../access/site.ts';

// Файл резюме: положите PDF в public/cv/ с таким именем — кнопка появится сама.
export const cvFiles: Record<Lang, string> = {
  en: '/cv/CV-en.pdf',
  ru: '/cv/CV-ru.pdf',
};

type L = Record<Lang, string>;
type LL = Record<Lang, string[]>;
interface Role {
  title: L;
  start?: L; // если не указано, показывается только дата окончания
  end?: L; // если не указано — «по настоящее время»
}
/**
 * Место работы в блоке «Опыт».
 * В summary и points можно выделять цифры: **так**.
 */
interface Job {
  company: L;
  note?: L;
  roles: Role[];
  /** строка с главным результатом, видна всегда */
  summary: L;
  /** обязанности и результаты, раскрываются по нажатию */
  points: LL;
  /** slug кейсов: ссылки появятся, только если кейс опубликован */
  cases?: string[];
  /** раскрыто при загрузке */
  open?: boolean;
}

export const mainJobs: Job[] = [
  {
    company: { en: 'Company name', ru: 'Название компании' },
    note: { en: 'City', ru: 'Город' },
    open: true,
    roles: [
      {
        title: { en: 'Current role', ru: 'Текущая должность' },
        start: { en: 'January 2023', ru: 'январь 2023' },
      },
      {
        title: { en: 'Previous role', ru: 'Предыдущая должность' },
        start: { en: 'March 2021', ru: 'март 2021' },
        end: { en: 'January 2023', ru: 'январь 2023' },
      },
    ],
    summary: {
      ru: 'Главный результат с цифрой: **+50%** к чему-то важному',
      en: 'Main result with a number: **+50%** to something important',
    },
    points: {
      ru: [
        'Что вы делали и чего добились. Цифры можно выделять: **так**',
        'Ещё одно достижение: было → стало',
        'За что отвечали и какой командой руководили',
      ],
      en: [
        'What you did and what you achieved. Numbers can be highlighted: **like this**',
        'Another achievement: before → after',
        'What you were responsible for and which team you led',
      ],
    },
    // slug кейсов из src/content/cases — ссылки «Смотреть кейс» появятся, когда кейс опубликован
    cases: ['example-launch'],
  },
];

/** Свои и параллельные проекты — отдельной группой, чтобы пересечение дат не выглядело ошибкой */
export const parallelJobs: Job[] = [
  {
    company: { en: 'Side project', ru: 'Свой проект' },
    note: { en: 'what it is, in a few words', ru: 'что это, в двух словах' },
    roles: [
      {
        title: { en: 'Founder', ru: 'Основатель' },
        start: { en: '2020', ru: '2020' },
        end: { en: '2022', ru: '2022' },
      },
    ],
    summary: {
      ru: 'Результат проекта: **1 000+** пользователей',
      en: 'Project result: **1,000+** users',
    },
    points: {
      ru: ['Что сделали', 'Чему научились'],
      en: ['What you did', 'What you learned'],
    },
  },
];

