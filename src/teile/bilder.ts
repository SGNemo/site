/** Lädt ein Bild und ruft `fertig`, wenn man es zeichnen kann. */
export function lade(src: string, fertig: () => void) {
  const b = new Image();
  b.src = src;
  b.decode().then(fertig, () => {});
  return b;
}
