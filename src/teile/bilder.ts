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

/** Ganz geladen, nicht nur die Maße bekannt: Aus einem halben Bild macht `createPattern` nichts. */
export const da = (b: HTMLImageElement) => b.complete && b.naturalWidth > 0;
