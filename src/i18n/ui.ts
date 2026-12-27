import { SITE } from '../../access/site.ts';

export const LANGS = ['en', 'ru'] as const;
export type Lang = (typeof LANGS)[number];

export const ui = {
  en: {
    // ЗАМЕНИТЕ: всё до строки nav — ваши тексты
    name: SITE.name.en, // имя меняется в access/site.ts
    role: 'Your role / Second role',
    headline: 'One sentence about the value you bring',
    subhead:
      'A short line on what you do: from strategy to execution and measurable results.',
    nav: { cases: 'Cases', experience: 'Experience', contact: 'Contact' },
    skip: 'Skip to content',
    langSwitch: 'Русская версия',
    ctaCases: 'View cases',
    ctaTelegram: 'Message on Telegram',
    telegram: 'Telegram',
    factsTitle: 'Key facts',
    facts: [
      { value: '10+', label: 'key fact with a number', key: true },
      { value: '$1M', label: 'second fact', key: false },
      { value: 'Since 2020', label: 'in your field', key: false },
    ],
    casesTitle: 'Cases',
    draft: 'Draft',
    filters: {
      direction: 'Direction',
      industry: 'Industry',
      all: 'All',
      empty: 'No cases match this combination.',
      reset: 'Reset filters',
    },
    directions: {
      paid: 'Paid acquisition',
      launches: 'Product launches',
      strategy: 'Strategy',
      ai: 'AI & automation',
      vibecoding: 'Vibe coding',
      analytics: 'CRM & analytics',
      content: 'Content & social',
    },
    industries: { healthcare: 'Healthcare', edtech: 'EdTech', 'real-estate': 'Real estate', media: 'Media' },
    helpTitle: 'What I can help with',
    help: [
      { title: 'First area', text: 'What exactly you do in this area' },
      { title: 'Second area', text: 'Tools, channels or methods' },
      { title: 'Third area', text: 'What you measure and improve' },
      { title: 'Fourth area', text: 'Another strength in one line' },
    ],
    experienceTitle: 'Experience',
    parallelTitle: 'Own and parallel projects',
    viewCase: 'View case',
    present: 'present',
    until: 'until',
    contactTitle: 'Contact',
    contactLead: 'The quickest way to reach me is Telegram.',
    email: 'Email',
    copy: 'Copy address',
    copied: 'Copied',
    cv: 'Download CV',
    footerTracking: 'This personal link records page views',
    caseUi: {
      back: 'All cases',
      period: 'Period',
      role: 'My role',
      industry: 'Industry',
      metrics: 'Key metrics',
      vs: 'vs.',
      materials: 'Materials',
      enlarge: 'Enlarge image',
      close: 'Close',
      next: 'Next case',
      ctaTitle: 'Want to discuss a similar task?',
      ctaText: 'Message me on Telegram or by email.',
      fallbackNote: 'This case is only available in Russian.',
      onlyLang: 'RU',
    },
  },
  ru: {
    // ЗАМЕНИТЕ: всё до строки nav — ваши тексты
    name: SITE.name.ru,
    role: 'Ваша роль / Вторая роль',
    headline: 'Одна фраза о том, какую пользу вы приносите',
    subhead:
      'Коротко о том, что вы делаете: от стратегии до результата в цифрах.',
    nav: { cases: 'Кейсы', experience: 'Опыт', contact: 'Контакты' },
    skip: 'Перейти к содержанию',
    langSwitch: 'English version',
    ctaCases: 'Смотреть кейсы',
    ctaTelegram: 'Написать в Telegram',
    telegram: 'Telegram',
    factsTitle: 'Факты',
    facts: [
      { value: '10+', label: 'главный факт с цифрой', key: true },
      { value: '1 млн ₽', label: 'второй факт', key: false },
      { value: 'с 2020 года', label: 'в профессии', key: false },
    ],
    casesTitle: 'Кейсы',
    draft: 'Черновик',
    filters: {
      direction: 'Направление',
      industry: 'Отрасль',
      all: 'Все',
      empty: 'По такому сочетанию кейсов нет.',
      reset: 'Сбросить фильтры',
    },
    directions: {
      paid: 'Платное привлечение',
      launches: 'Запуски продуктов',
      strategy: 'Стратегия',
      ai: 'ИИ и автоматизация',
      vibecoding: 'Вайбкодинг',
      analytics: 'CRM и аналитика',
      content: 'Контент и соцсети',
    },
    industries: { healthcare: 'Медицина', edtech: 'EdTech', 'real-estate': 'Недвижимость', media: 'Медиа' },
    helpTitle: 'С чем помогу',
    help: [
      { title: 'Первое направление', text: 'Что именно вы делаете в этом направлении' },
      { title: 'Второе направление', text: 'Инструменты, каналы или методы' },
      { title: 'Третье направление', text: 'Что вы измеряете и улучшаете' },
      { title: 'Четвёртое направление', text: 'Ещё одна сильная сторона одной строкой' },
    ],
    experienceTitle: 'Опыт',
    parallelTitle: 'Свои и параллельные проекты',
    viewCase: 'Смотреть кейс',
    present: 'настоящее время',
    until: 'до',
    contactTitle: 'Контакты',
    contactLead: 'Быстрее всего со мной связаться в Telegram.',
    email: 'Почта',
    copy: 'Скопировать адрес',
    copied: 'Скопировано',
    cv: 'Скачать резюме',
    footerTracking: 'По этой персональной ссылке учитываются просмотры страниц',
    caseUi: {
      back: 'Все кейсы',
      period: 'Период',
      role: 'Моя роль',
      industry: 'Отрасль',
      metrics: 'Ключевые показатели',
      vs: 'к',
      materials: 'Материалы',
      enlarge: 'Увеличить изображение',
      close: 'Закрыть',
      next: 'Следующий кейс',
      ctaTitle: 'Хотите обсудить похожую задачу?',
      ctaText: 'Напишите мне в Telegram или на почту.',
      fallbackNote: 'Этот кейс пока доступен только на английском.',
      onlyLang: 'EN',
    },
  },
} as const;

export function t(lang: Lang) {
  return ui[lang];
}

export function otherLang(lang: Lang): Lang {
  return lang === 'en' ? 'ru' : 'en';
}
