import assert from 'node:assert/strict';
import { test } from 'node:test';
import { provider } from '../src/legal.js';

const alle = { IMPRESSUM_NAME: 'Erika Beispiel', IMPRESSUM_STREET: 'Musterweg 1', IMPRESSUM_POSTCODE_CITY: '12345 Beispielstadt' };
const live = { WORKERS_CI: '1', WORKERS_CI_BRANCH: 'main' };

test('live geht die Seite nie mit unvollständigem Impressum', () => {
  assert.throws(() => provider(live), /IMPRESSUM_NAME, IMPRESSUM_STREET, IMPRESSUM_POSTCODE_CITY/);
  assert.throws(() => provider({ ...live, ...alle, IMPRESSUM_STREET: ' ' }), /IMPRESSUM_STREET/);
  assert.deepEqual(provider({ ...live, ...alle }), { name: 'Erika Beispiel', street: 'Musterweg 1', postcodeCity: '12345 Beispielstadt' });
});

test('Vorschauen und lokale Builds laufen mit Hinweis', () => {
  assert.match(provider({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'feat/x' }).name, /nicht gesetzt/);
  assert.match(provider({}).name, /nicht gesetzt/);
});
