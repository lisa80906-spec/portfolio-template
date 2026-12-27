import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Кейсы лежат в src/content/cases/<язык>/<slug>.md
const cases = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/cases' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      status: z.enum(['draft', 'published']).default('draft'),
      order: z.number().default(100),
      period: z.string().default(''),
      role: z.string().default(''),
      industry: z.enum(['healthcare', 'edtech', 'real-estate', 'media']),
      directions: z
        .array(z.enum(['paid', 'launches', 'strategy', 'ai', 'vibecoding', 'analytics', 'content']))
        .default([]),
      headline_metric: z.object({
        value: z.string().default(''),
        label: z.string().default(''),
      }),
      metrics: z
        .array(
          z.object({
            value: z.string().default(''),
            label: z.string().default(''),
            compared_to: z.string().default(''),
            period: z.string().default(''),
          }),
        )
        .max(3)
        .default([]),
      // необязательная квадратная иконка (например, аватар бота) — круг на карточке и в начале кейса
      icon: image().optional(),
      cover: z.union([z.literal(''), image()]).optional(),
      cover_alt: z.string().default(''),
      // Превью на карточке кейса: первая картинка — передняя
      cover_images: z
        .array(
          z.object({
            src: image(),
            focus: z.enum(['top', 'center', 'left', 'right']).default('center'),
          }),
        )
        .max(3)
        .default([]),
      gallery: z
        .array(z.object({
            src: image(),
            alt: z.string(),
            caption: z.string().default(''),
            // true — картинка во всю ширину; остальные идут парами рядом («до» и «после»)
            wide: z.boolean().optional(),
          }))
        .default([]),
      nda_note: z.string().default(''),
      // необязательные кнопки под главным результатом (открываются в новой вкладке)
      links: z
        .array(z.object({ label: z.string(), url: z.url({ protocol: /^https$/ }) }))
        .default([]),
    }),
});

export const collections = { cases };
