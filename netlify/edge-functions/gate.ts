/**
 * Проверка доступа на каждом адресе сайта, до выдачи любого файла.
 * Вся логика — в access/core.ts, хранилище — в access/netlify-blobs.ts.
 */
import type { Config, Context } from '@netlify/edge-functions';
import { handle, withAccessHeaders } from '../../access/core.ts';
import { netlifyStorage } from '../../access/netlify-blobs.ts';

export default async (req: Request, context: Context) => {
  const result = await handle(req, netlifyStorage());
  if ('response' in result) return result.response;
  return withAccessHeaders(await context.next());
};

export const config: Config = {
  path: '/*',
  // Если функция упала, Netlify не должен отдавать сайт без проверки
  onError: 'fail',
};
