# Hauptseite

Eine Seite für alle Projekte. Jedes Projekt ist ein Abschnitt, der aussieht wie das Projekt selbst, mit hartem Schnitt zum nächsten. Gebaut mit [Astro](https://astro.build), nur statische Dateien, keine Cookies, nichts von fremden Servern.

## Neues Projekt
1. Eintrag in `src/projekte.ts` (Typ `teaser` oder `voll`). Die Reihenfolge dort ist die Reihenfolge auf der Seite.
2. `src/projekte/<id>.astro` mit `<Abschnitt id="<id>" />` und den Farben und Schriften des Projekts. Am schnellsten eine vorhandene Datei kopieren; welche Werte es gibt, steht oben in `src/styles/basis.css`.

Leiste und Einstieg entstehen daraus von selbst. Fehlt eines von beiden, schlägt `npm run check` fehl. Die Leiste ist für etwa sechs Projekte gedacht, danach wird es auf dem Handy eng.

Bewegt sich etwas von selbst, läuft es über `src/bewegung.ts`, und der Abschnitt bekommt den Schalter `<Bewegung />`.

## Teaser und voller Abschnitt
Ein Teaser zeigt „Kommt bald“, den Namen, einen Satz und höchstens ein Stimmungsbild. Keine Features, Screenshots oder Termine. Ist das Projekt so weit: im Eintrag `typ: 'voll'` setzen, `art` und `links` ergänzen, in der Projektdatei weitere Slots füllen (`titel`, `zusatz`, `neben`, Inhalt darunter). Das Aussehen bleibt.

## Befehle
`npm install`, dann `npm run dev` (Vorschau), `npm run check` (Typen und Tests), `npm run build` (nach `dist/`).

## Cloudflare
Die Seite läuft als Worker `site` (`wrangler.jsonc`), der nur `dist/` ausliefert. Jeder Merge in `main` baut und veröffentlicht. Unter Settings → Build:
- Build command `npm run build`, Deploy command `npx wrangler deploy`, Production branch `main`.
- Build variables `IMPRESSUM_NAME`, `IMPRESSUM_STREET` und `IMPRESSUM_POSTCODE_CITY`. Fehlt eine, bricht der Build von `main` ab (`src/legal.js`). Unter „Variables and Secrets“ des Workers wirken sie nicht, die gelten erst zur Laufzeit.

Die Domain `nemo-adhd-helper.online` erst umhängen, wenn die Nemo-Website unter `nemo.nemo-adhd-helper.online` läuft: `public/_redirects` leitet alle alten Adressen dorthin.
