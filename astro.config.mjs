// @ts-check
import { defineConfig } from 'astro/config';
import { numberNbsp } from './src/lib/nbsp.mjs';

export default defineConfig({
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  integrations: [numberNbsp()],
});
