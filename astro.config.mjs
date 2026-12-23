// @ts-check
import { defineConfig } from 'astro/config';
import { siteUrl } from './src/adresse.js';

export default defineConfig({
  site: siteUrl(),
  output: 'static',
  trailingSlash: 'never',
  // Styles bleiben Dateien, damit die CSP bei `style-src 'self'` bleiben kann.
  build: { inlineStylesheets: 'never', format: 'file' },
  vite: { build: { assetsInlineLimit: 0 } },
});
