# Hauptseite

Eine Seite für alle Projekte. Jedes Projekt ist ein Abschnitt, der aussieht wie das Projekt selbst. Beim Scrollen und beim Klick in der Leiste verwandelt sich die Seite von einem ins andere. Gebaut mit [Astro](https://astro.build), nur statische Dateien, keine Cookies, nichts von fremden Servern.

## Neues Projekt
1. Eintrag in `src/projekte.ts` (Typ `teaser` oder `voll`). Die Reihenfolge dort ist die Reihenfolge auf der Seite.
2. `src/projekte/<id>.astro` mit `<Abschnitt id="<id>" />` und den Farben und Schriften des Projekts. Am schnellsten eine vorhandene Datei kopieren; welche Werte es gibt, steht oben in `src/styles/basis.css`.
3. `src/assets/home/<id>.svg` oder `.png`: das Bild auf seiner Tafel im Einstieg, solange es dort keine eigene Welt hat.

Leiste und Einstieg entstehen daraus von selbst. Fehlt etwas davon, schlägt `npm run check` fehl. Die Leiste ist für etwa sechs Projekte gedacht, danach wird es auf dem Handy eng.

Bewegt sich etwas von selbst, läuft es über `src/bewegung.ts`, und der Abschnitt bekommt den Schalter `<Bewegung />`.

## Einstieg
Die Projekte stehen als schräge Tafeln nebeneinander, auf dem Handy als Bänder untereinander (Lage: `src/tafeln.ts`). `src/welten.ts` gibt einer Tafel ihre Welt: `grund` malt sie, `figur` malt, wozu die durchlaufenden Figuren darin werden. Ohne Eintrag steht dort das Bild. Beim Scrollen und Klicken wächst die Tafel zur ganzen Seite.

## Verwandlung
`src/morph.ts` lässt den alten Abschnitt stehen, während der neue darüber aufgeht. Wie das aussieht, steht je Projekt in `src/formen.ts`: `pfad` schneidet das neue Projekt aus, `rand` malt die Kante, beide nur aus dem Fortschritt von 0 bis 1. Ohne Eintrag geht das Projekt als Kreis auf. Das gilt beim Scrollen immer, auch bei angehaltener Bewegung. Nur ohne Skript und in sehr flachen Fenstern stehen die Abschnitte schlicht untereinander.

## Bilder aus den Spielen
Jedes Spiel hat seine Bilder in `src/assets/<id>/`. Hat sich dort etwas geändert, holt ein Befehl alles neu:

```
python3 werkzeug/bilder.py suffering ../end-my-suffering
python3 werkzeug/bilder.py nichts-tun ../Do-nothing-and-still-Win
python3 werkzeug/bilder.py kruemelbruch ../game.exe
python3 werkzeug/bilder.py ameisen ../AntsEverywhere
python3 werkzeug/bilder.py kiosk ../nur-kurz-zum-kiosk
python3 werkzeug/bilder.py walzwerk ../walzwerk
```

Einstieg und Abschnitt nehmen dieselben Dateien. Größe und Anzahl der Figuren stehen in der `.json` neben dem Bild, der Code liest sie von dort. Nur die Reihenfolge der Blöcke von Krümelbruch (`block.png`) steht doppelt, in `bilder.py` und oben im Skript von `kruemelbruch.astro`. Wer ein einzelnes Bild tauscht, behält den Dateinamen und passt bei anderen Maßen die `.json` an. Das Dorf von Krümelbruch fotografiert `werkzeug/dorf.mjs`, die Wiese von Brew Another Day `werkzeug/wiese.gd` (ruft `bilder.py` auf, braucht Godot). Stadt und Teilchen von Reaktor holt `werkzeug/stadt.mjs` aus dem laufenden Spiel.

Der Abschnitt „Streng geheim“ ist ein Platzhalter. Er verrät nichts über das Projekt, auch nicht in Code, Dateinamen oder Commits.

## Teaser und voller Abschnitt
Ein Teaser zeigt „Kommt bald“, den Namen, einen Satz und höchstens ein Stimmungsbild. Keine Features, Screenshots oder Termine. Ist das Projekt so weit: im Eintrag `typ: 'voll'` setzen, `art` und `links` ergänzen, in der Projektdatei weitere Slots füllen (`titel`, `zusatz`, `neben`, Inhalt darunter). Das Aussehen bleibt.

## Befehle
`npm install`, dann `npm run dev` (Vorschau), `npm run check` (Typen und Tests), `npm run build` (nach `dist/`).

## Cloudflare
Die Seite läuft als Worker `site` (`wrangler.jsonc`), der nur `dist/` ausliefert. Jeder Merge in `main` baut und veröffentlicht. Unter Settings → Build:
- Build command `npm run build`, Deploy command `npx wrangler deploy`, Production branch `main`.
- Build variables `IMPRESSUM_NAME`, `IMPRESSUM_STREET` und `IMPRESSUM_POSTCODE_CITY`. Fehlt eine, bricht der Build von `main` ab (`src/legal.js`). Unter „Variables and Secrets“ des Workers wirken sie nicht, die gelten erst zur Laufzeit.

Die Domain `nemo-adhd-helper.online` erst umhängen, wenn die Nemo-Website unter `nemo.nemo-adhd-helper.online` läuft: `public/_redirects` leitet alle alten Adressen dorthin.
