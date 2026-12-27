/** Fotografiert das Dorf von Krümelbruch, so wie es im Hauptmenü des Spiels zu sehen ist.
 *  Im Spiel erst `npm run build` und `npx vite preview --port 4501`, dann: node werkzeug/dorf.mjs <Ordner für die Bilder>
 *  Es entstehen mehrere Bilder. Das schönste als src/assets/kruemelbruch/welt.webp sichern und in welt.json eintragen,
 *  wo darauf der Boden ist, welche Stelle in die Tafel des Einstiegs soll (mitte) und wo Lichter flackern. */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ordner = process.argv[2] ?? '.';
const browser = await chromium.launch();
const seite = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await seite.clock.install({ time: new Date('2027-05-15T20:00:00') }); // sonst steht je nach Datum ein Weihnachtsbaum im Dorf
await seite.goto('http://localhost:4501/?intro=0');
await seite.addStyleTag({ content: '.mm-ui, .mm-foot, .mm-cap { display: none !important } #mainmenu .mm-world::after { display: none !important }' });
for (let i = 0; i < 6; i++) {
  await seite.waitForTimeout(900);
  await seite.screenshot({ path: `${ordner}/dorf-${i}.png` });
}
await browser.close();
