/** Rendert den Helden von End my suffering mit dem Code des Spiels: 16 Bilder, in denen er steht und seine Axt wirbelt.
 *  node werkzeug/held.mjs <Ordner des Spiels> <ausgabe.png>. Das Spiel braucht dafür `npm ci`. */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [spiel, ziel] = process.argv.slice(2).map((p) => resolve(p));
const { build } = createRequire(`${spiel}/`)('esbuild');
const { chromium } = createRequire(import.meta.url)('playwright');
const code = await build({
  stdin: { contents: `import * as A from './src/game/haltung.ts'; import { Held3D } from './src/game/held3d.ts'; window.A = { ...A, Held3D };`, resolveDir: spiel, loader: 'ts' },
  bundle: true, write: false, format: 'iife',
});
const browser = await chromium.launch();
const seite = await browser.newPage({ viewport: { width: 1920, height: 1920 } });
seite.on('pageerror', (e) => { throw e; });
await seite.setContent('<body style="margin:0;background:transparent"><canvas width="1920" height="1920"></canvas>');
await seite.addScriptTag({ content: code.outputFiles[0].text });
await seite.evaluate(async (daten) => {
  const { Held3D, WAFFEN, ruhe } = window.A;
  const g = document.querySelector('canvas').getContext('2d');
  const held = new Held3D();
  await held.lade(Uint8Array.from(atob(daten), (x) => x.charCodeAt(0)).buffer);
  // 1.8 s Wirbel in 16 Bildern. Vorher läuft der Stoff kurz ein.
  let t = -0.6;
  for (let i = 0; i < 16; i++) {
    const bis = 0.02 + (i / 16) * 1.8;
    let bild;
    while (t < bis) { t += 1 / 90; bild = held.male(ruhe(WAFFEN.axt, t + 5, t), 0, 0, 1 / 90, t, 1.6, { x: 170, y: 285, w: 300, h: 300 }, 0); }
    g.drawImage(bild, (i % 4) * 480, Math.floor(i / 4) * 480);
  }
}, readFileSync(`${spiel}/assets/held.glb`).toString('base64'));
await seite.locator('canvas').screenshot({ path: ziel, omitBackground: true });
await browser.close();
