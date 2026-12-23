/**
 * Alles, was sich von selbst bewegt, läuft hierüber: Es hält an, wenn das System weniger Bewegung wünscht oder der
 * Besucher sie anhält, und rechnet nur, solange man es sieht. Der Knopf geht vor, seine Wahl bleibt im Browser gespeichert.
 */
const wunsch = matchMedia('(prefers-reduced-motion: reduce)');
let still = false;
const MERKE = 'bewegung';
function gemerkt() {
  try {
    return localStorage.getItem(MERKE);
  } catch {
    return null; // Speicher gesperrt
  }
}
const folgen: (() => void)[] = [];
const buehnen: (() => void)[] = [];

export const steht = () => still;

/** morph.ts ruft das, wenn sich ändert, welche Abschnitte ganz verdeckt sind (Klasse `verdeckt`). Sie sollen nicht weiterrechnen. */
export const pruefeAlle = () => buehnen.forEach((f) => f());

function setze(wert: boolean) {
  still = wert;
  for (const k of document.querySelectorAll('.bewegung')) k.textContent = wert ? 'Bewegung einschalten' : 'Bewegung anhalten';
  document.documentElement.classList.toggle('ruhig', wert);
  for (const f of folgen) f();
}

/** `male(g, breite, hoehe, vergangen)` je Bild, in CSS-Pixeln und Sekunden. Gibt eine Funktion für ein Einzelbild zurück. */
export function buehne(canvas: HTMLCanvasElement, male: (g: CanvasRenderingContext2D, w: number, h: number, dt: number) => void) {
  const g = canvas.getContext('2d')!;
  let sichtbar = false;
  let lauf = 0;
  let zuletzt = 0;
  const bild = (dt: number) => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const d = Math.min(2, devicePixelRatio);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    male(g, w, h, dt);
  };
  const weiter = (jetzt: number) => {
    lauf = requestAnimationFrame(weiter);
    if (jetzt - zuletzt < 30) return;
    bild(Math.min(0.1, (jetzt - zuletzt) / 1000));
    zuletzt = jetzt;
  };
  const pruefe = () => {
    cancelAnimationFrame(lauf);
    if (!sichtbar || canvas.closest('.verdeckt')) return;
    if (still) bild(0);
    else lauf = requestAnimationFrame(weiter);
  };
  new IntersectionObserver((e) => ((sichtbar = e.at(-1)!.isIntersecting), pruefe())).observe(canvas);
  new ResizeObserver(() => sichtbar && still && bild(0)).observe(canvas);
  folgen.push(pruefe);
  buehnen.push(pruefe);
  return () => sichtbar && still && bild(0);
}

document.addEventListener('click', (e) => {
  if ((e.target as Element).closest('.bewegung')) {
    setze(!still);
    try {
      localStorage.setItem(MERKE, still ? 'aus' : 'an');
    } catch {} // Dann gilt es nur bis zum Neuladen.
  }
});
wunsch.addEventListener('change', () => gemerkt() ?? setze(wunsch.matches));
setze(gemerkt() ? gemerkt() === 'aus' : wunsch.matches);
