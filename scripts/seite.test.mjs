import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { form } from '../src/formen.ts';
import { projekte } from '../src/projekte.ts';

const lies = (pfad) => readFileSync(new URL(`../${pfad}`, import.meta.url), 'utf8');

test('jeder Eintrag hat genau eine Datei und umgekehrt', () => {
  const dateien = readdirSync(new URL('../src/projekte', import.meta.url)).map((d) => d.replace('.astro', ''));
  assert.deepEqual(dateien.sort(), projekte.map((p) => p.id).sort());
  // Beim Kopieren einer Datei vergisst man das leicht, dann stünde ein Projekt doppelt auf der Seite.
  for (const id of dateien) assert.ok(lies(`src/projekte/${id}.astro`).includes(`<Abschnitt id="${id}"`), id);
});

test('jedes Projekt hat sein Bild für den Einstieg', () => {
  const bilder = readdirSync(new URL('../src/assets/home', import.meta.url)).map((d) => d.replace(/\.\w+$/, ''));
  assert.deepEqual(bilder.sort(), projekte.map((p) => p.id).sort());
});

test('jede Verwandlung liefert durchgehend gültige Pfade', () => {
  for (const p of [...projekte, { id: 'neu' }])
    for (const [w, h] of [[390, 844], [1280, 760], [2560, 1440]]) {
      const { pfad } = form(p.id);
      for (let i = 1; i < 100; i++) assert.match(pfad(i / 100, w, h), /^(M[^NI]*Z)?$/, `${p.id} ${i}`);
      assert.ok(pfad(0.999, w, h).length, p.id);
    }
});

test('kurze Namen passen auf dem Handy in die Leiste', () => {
  for (const p of projekte) assert.ok(p.kurz.length <= 10, p.kurz);
});

test('jede Adresse der alten Nemo-Website bleibt erreichbar', () => {
  const regeln = lies('public/_redirects').split('\n').filter((z) => z && !z.startsWith('#')).map((z) => z.split(' '));
  const ziel = (pfad) => {
    for (const [von, nach] of regeln) {
      if (von === pfad) return nach;
      if (von.endsWith('/*') && pfad.startsWith(von.slice(0, -1))) return nach.replace(':splat', pfad.slice(von.length - 1));
    }
    return existsSync(new URL(`../src/pages${pfad}.astro`, import.meta.url)) ? 'hier' : undefined;
  };
  const nemo = 'https://nemo.nemo-adhd-helper.online';
  for (const p of ['/module', '/daten', '/install', '/unterstuetzen', '/en', '/en/modules', '/en/data', '/en/install', '/en/support', '/en/imprint', '/en/privacy'])
    assert.equal(ziel(p), nemo + p);
  for (const p of ['/module', '/daten', '/install', '/unterstuetzen'])
    for (const ende of ['/', '.html']) assert.equal(ziel(p + ende), nemo + p);
  for (const p of ['/og-image.png', '/apple-touch-icon.png', '/brand/logo-mark.svg', '/sitemap-index.xml', '/sitemap-0.xml'])
    assert.equal(ziel(p), nemo + p);
  for (const p of ['/es', '/fr', '/pt-br', '/es.html', '/fr.html', '/pt-br.html', '/fr/install']) assert.equal(ziel(p), `${nemo}/en`);
  for (const p of ['/impressum', '/datenschutz']) assert.equal(ziel(p), 'hier');
});
