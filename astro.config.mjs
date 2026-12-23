// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://nemo-adhd-helper.online',
  output: 'static',
  trailingSlash: 'never',
  // Styles bleiben Dateien, damit die CSP bei `style-src 'self'` bleiben kann.
  build: { inlineStylesheets: 'never', format: 'file' },
  vite: { build: { assetsInlineLimit: 0 } },
});
