/** Holt die Stadt und die Teilchen aus Reaktor. Im Spiel erst `npm ci` und `npx vite --port 4502`, dann: node werkzeug/stadt.mjs
 *  Es entstehen src/assets/reaktor/{dunkel,hell,teilchen}.png, ein Bildpunkt ist ein Stadtpixel. */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const seite = await browser.newPage();
await seite.goto('http://localhost:4502/');
const bilder = await seite.evaluate(async () => {
  const { buildCity } = await import('/src/view/city.ts');
  const { ALTSTADT, SPRITES } = await import('/src/view/style.ts');
  const { dark, lit } = buildCity(960, 640, ALTSTADT);
  const teilchen = document.createElement('canvas');
  teilchen.width = 4 * 16;
  teilchen.height = 16;
  const g = teilchen.getContext('2d');
  Object.values(SPRITES).forEach(({ rows, colors }, k) => rows.forEach((zeile, y) => [...zeile].forEach((z, x) => {
    if (z === '.') return;
    g.fillStyle = colors[z];
    g.fillRect(k * 16 + ((16 - zeile.length) >> 1) + x, ((16 - rows.length) >> 1) + y, 1, 1);
  })));
  return Object.entries({ dunkel: dark, hell: lit, teilchen }).map(([name, c]) => [name, c.toDataURL('image/png')]);
});
for (const [name, url] of bilder) writeFileSync(new URL(`../src/assets/reaktor/${name}.png`, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
