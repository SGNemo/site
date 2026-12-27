/**
 * Die Tafeln im Einstieg: Jedes Projekt ist ein schräger Streifen in seinem eigenen Stil, ab sieben Projekten in zwei Reihen, auf schmalen
 * Fenstern ein Querband. Hier steht nur ihre Lage. Gemalt werden sie in Einstieg.astro, die Verwandlung beginnt bei ihnen.
 */
export type Ecke = [number, number];

/** Abstand zwischen zwei Tafeln. */
const LUFT = 8;
export const gewichte: number[] = []; // Die Tafel unter dem Zeiger wird breiter.
let namen: string[] = [];
let feld: HTMLElement | undefined;

export function stelleAuf(el: HTMLElement, ids: string[]) {
  feld = el;
  namen = ids;
  gewichte.length = 0;
  gewichte.push(...ids.map(() => 1));
}

export const quer = () => matchMedia('(max-width: 900px)').matches;

/** Die Tafeln je Reihe. Eine Reihe läuft von `von` bis vor `bis`. */
export function reihen(): { von: number; bis: number }[] {
  const n = gewichte.length;
  if (quer() || n < 7) return [{ von: 0, bis: n }];
  const halb = Math.ceil(n / 2);
  return [{ von: 0, bis: halb }, { von: halb, bis: n }];
}

/** Ecken der Tafel `k` links oben, rechts oben, rechts unten, links unten, im Feld der Breite `w` und Höhe `h`. */
export function ecken(k: number, w: number, h: number): Ecke[] {
  const alle = reihen();
  const r = alle.findIndex((q) => k < q.bis);
  const { von, bis } = alle[r];
  const reihe = gewichte.slice(von, bis);
  const summe = reihe.reduce((a, b) => a + b, 0);
  const vor = reihe.slice(0, k - von).reduce((a, b) => a + b, 0) / summe;
  const nach = vor + gewichte[k] / summe;
  const erste = k === von;
  const letzte = k === bis - 1;
  const l = LUFT / 2;
  if (quer()) {
    const schief = 9;
    const oben = k ? vor * h + l : -schief;
    const unten = letzte ? h + schief : nach * h - l;
    return [[-9, oben + (k ? schief : 0)], [w + 9, oben - schief], [w + 9, unten - schief], [-9, unten + (letzte ? 0 : schief)]];
  }
  const oben = r ? (h * r) / alle.length + l : -2;
  const unten = r < alle.length - 1 ? (h * (r + 1)) / alle.length - l : h + 2;
  const schief = (h / alle.length) * 0.07;
  const links = erste ? -schief - 9 : vor * w + l;
  const rechts = letzte ? w + schief + 9 : nach * w - l;
  return [[links + schief, oben], [rechts + schief, oben], [rechts - schief, unten], [links - schief, unten]];
}

/** Wo die Tafeln im Fenster gerade anfangen. Ist der Einstieg höher als das Fenster, ist er beim Verwandeln schon ein Stück weg. */
export const tafelOben = () => feld?.getBoundingClientRect().top ?? 0;

/** Dieselben Ecken im Fenster. */
export function tafelEcken(id: string, oben: number): Ecke[] {
  const k = namen.indexOf(id);
  if (!feld || k < 0) return [[300, 300], [400, 300], [400, 400], [300, 400]];
  return ecken(k, feld.offsetWidth, feld.offsetHeight).map(([x, y]) => [x, y + oben]);
}
