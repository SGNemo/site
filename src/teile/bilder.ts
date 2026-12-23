const geladen = new Map<string, HTMLImageElement>();

/** Lädt ein Bild und ruft `fertig`, wenn man es zeichnen kann. Einstieg und Abschnitt teilen sich dasselbe Bild. */
export function lade(src: string, fertig: () => void) {
  let b = geladen.get(src);
  if (!b) {
    b = new Image();
    b.src = src;
    geladen.set(src, b);
  }
  b.decode().then(fertig, () => {});
  return b;
}
