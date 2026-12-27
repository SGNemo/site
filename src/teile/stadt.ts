/** Die Stadt aus Reaktor: dunkel und beleuchtet, dazwischen entscheidet ein Lichtwert je Bildpunkt über ein 4x4-Raster, wie im Spiel. */
const RASTER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const STADT = [960, 640] as const;

const punkte = new Map<HTMLImageElement, Uint32Array>();
function lies(b: HTMLImageElement) {
  let p = punkte.get(b);
  if (!p) {
    const c = document.createElement('canvas');
    [c.width, c.height] = STADT;
    const g = c.getContext('2d')!;
    g.drawImage(b, 0, 0);
    punkte.set(b, (p = new Uint32Array(g.getImageData(0, 0, ...STADT).data.buffer)));
  }
  return p;
}

/** Ein Ausschnitt der Stadt. `ox`, `oy` ist seine linke obere Ecke. */
export function ausschnitt(dunkel: HTMLImageElement, hell: HTMLImageElement, w: number, h: number, ox: number, oy: number) {
  const [d, l] = [lies(dunkel), lies(hell)];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const bild = g.createImageData(w, h);
  const aus = new Uint32Array(bild.data.buffer);
  const licht = new Float32Array(w * h);
  /** Wo es dunkel bleiben soll, liegt die Schwelle höher. */
  const schwelle = new Float32Array(w * h);
  return {
    c,
    licht,
    schwelle,
    /** Macht um (x, y) Licht, am Rand läuft es aus. */
    leuchte(x: number, y: number, r: number, staerke = 1) {
      for (let v = Math.max(0, Math.floor(y - r)); v < Math.min(h, y + r); v++)
        for (let u = Math.max(0, Math.floor(x - r)); u < Math.min(w, x + r); u++) {
          const s = staerke * 1.5 * (1 - Math.hypot(u - x, v - y) / r);
          if (s > licht[v * w + u]) licht[v * w + u] = s;
        }
    },
    male() {
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0, j = (y + oy) * STADT[0] + ox; x < w; x++, i++, j++) aus[i] = licht[i] > RASTER[(y & 3) * 4 + (x & 3)] + schwelle[i] ? l[j] : d[j];
      g.putImageData(bild, 0, 0);
    },
  };
}
export type Ausschnitt = ReturnType<typeof ausschnitt>;
