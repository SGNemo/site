/**
 * Die Verwandlung von Projekt zu Projekt. Ein Abschnitt bleibt stehen, während der nächste genau darüber
 * aufgeht. Das Stehenbleiben macht `position: sticky` (basis.css, `html.morph`), hier wird nur ausgerechnet, wie
 * weit es ist. Ohne Skript, bei „Bewegung aus“ und auf sehr flachen Fenstern stehen die Abschnitte schlicht untereinander.
 */
import { beiWechsel, steht } from './bewegung';
import { form } from './formen';

const wurzel = document.documentElement;
const szenen = [...document.querySelectorAll<HTMLElement>('.szene')].map((el) => {
  const seite = el.querySelector<HTMLElement>('.einstieg, .projekt')!;
  return { el, halt: el.querySelector<HTMLElement>('.halt')!, seite, leiste: seite.querySelector<HTMLElement>('.leiste')!, form: form(seite.id), oben: 0, p: 1 };
});
const naht = document.querySelector<HTMLCanvasElement>('#naht')!;
const g = naht.getContext('2d')!;
let hoch = 0; // eine Bildschirmhöhe, ohne die Leiste des Browsers auf dem Handy
let weg = 0; // so weit scrollt man für eine Verwandlung
let aktiv = -1;
let springt = false;

const morpht = () => wurzel.classList.contains('morph');

function male(k: number, p: number) {
  // Verschwindet sie mitten im Sprung, bricht der Browser ihn ab.
  naht.hidden = !springt && (p <= 0 || p >= 1 || !szenen[k].form.rand);
  if (naht.hidden) return;
  const w = innerWidth;
  const d = Math.min(1.5, devicePixelRatio);
  if (naht.width !== Math.round(w * d) || naht.height !== Math.round(hoch * d)) {
    naht.width = Math.round(w * d);
    naht.height = Math.round(hoch * d);
  }
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, hoch);
  g.save();
  if (p > 0 && p < 1) szenen[k].form.rand?.(g, p, w, hoch);
  g.restore();
}

/** Der Ausschnitt als CSS-Wert. Ein leerer Pfad wäre ungültig und würde alles zeigen. */
function schnitt(k: number, p: number) {
  const pfad = p > 0 && p < 1 ? szenen[k].form.pfad(p, innerWidth, hoch) : '';
  return p >= 1 ? 'inset(0)' : pfad ? `path("${pfad}")` : 'inset(0 0 100%)';
}

function setzeAktiv(k: number) {
  if (k === aktiv) return;
  aktiv = k;
  // Alle Leisten liegen übereinander. Nur die sichtbare soll per Tastatur und Vorleser erreichbar sein.
  szenen.forEach((s, i) => {
    s.leiste.inert = i !== k;
    s.seite.classList.toggle('da', i === k);
  });
}

function lage() {
  if (!morpht()) {
    const mitte = szenen[0].leiste.offsetHeight / 2;
    return setzeAktiv(Math.max(0, szenen.findLastIndex((s) => s.seite.getBoundingClientRect().top <= mitte)));
  }
  let offen = 0;
  let vorn = 0;
  szenen.forEach((s, k) => {
    if (!k) return;
    const p = Math.max(0, Math.min(1, (scrollY - s.oben) / weg));
    if (p > 0 && p < 1) offen = k;
    if (p >= 0.5) vorn = k;
    if (p === s.p && (p === 0 || p === 1)) return;
    s.p = p;
    s.seite.style.clipPath = schnitt(k, p);
  });
  if (!springt) male(offen, offen ? szenen[offen].p : 0);
  setzeAktiv(vorn);
}

function miss() {
  const zu = naht.hidden;
  naht.hidden = false;
  hoch = naht.offsetHeight;
  naht.hidden = zu;
  weg = hoch * 0.9;
  // Hohe Abschnitte bleiben erst stehen, wenn ihr Ende zu sehen ist.
  for (const z of szenen) z.halt.style.setProperty('--halt', `${z.halt.offsetHeight}px`);
  for (const z of szenen) {
    z.oben = z.el.offsetTop;
    z.p = -1;
  }
  lage();
}

/** Scrollstelle, an der Abschnitt `k` ganz da ist. */
const ziel = (k: number) => (!k ? 0 : morpht() ? szenen[k].oben + weg + 2 : szenen[k].seite.offsetTop);

function springe(k: number, sofort = false) {
  const hin = () => {
    scrollTo({ top: ziel(k), behavior: 'instant' });
    lage();
  };
  if (sofort || k === aktiv || !morpht() || !document.startViewTransition) return hin();
  springt = true;
  const dauer = 1000;
  const schritt = (p: number) => {
    wurzel.style.setProperty('--schnitt', schnitt(k, p));
    male(k, p);
  };
  wurzel.classList.add('sprung');
  const v = document.startViewTransition(() => {
    hin();
    schritt(0.001);
  });
  v.ready.then(() => {
    const start = performance.now();
    const bild = () => {
      if (!springt) return;
      const t = Math.min(1, (performance.now() - start) / dauer);
      schritt(t);
      if (t < 1) requestAnimationFrame(bild);
    };
    bild();
  }, () => {});
  v.finished.finally(() => {
    springt = false;
    wurzel.classList.remove('sprung');
    lage();
  });
}

function schalte() {
  const an = !steht() && innerHeight >= 520 && CSS.supports('height', '1lvh');
  if (an === morpht() && hoch) return miss();
  const k = Math.max(0, aktiv);
  wurzel.classList.toggle('morph', an);
  if (!an) for (const s of szenen) s.seite.style.clipPath = '';
  naht.hidden = true;
  miss();
  springe(k, true);
}

const nummer = (hash: string) => szenen.findIndex((s) => `#${s.seite.id}` === hash);
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.origin !== location.origin || a.pathname !== location.pathname) return;
  const k = a.hash ? nummer(a.hash) : 0;
  if (k < 0) return;
  e.preventDefault();
  if (location.hash !== (k ? a.hash : '')) history.pushState(null, '', k ? a.hash : location.pathname);
  springe(k);
  szenen[k].seite.querySelector<HTMLElement>('h1, h2')!.focus({ preventScroll: true });
});
addEventListener('hashchange', () => springe(Math.max(0, nummer(location.hash)), true));

// Wer mit der Tastatur in einen verdeckten Abschnitt kommt, soll ihn auch sehen.
document.addEventListener('focusin', (e) => {
  if (!morpht() || springt) return;
  const el = e.target as HTMLElement;
  const k = szenen.findIndex((s) => s.seite.contains(el));
  const naechste = szenen[k + 1];
  if (k < 0) return;
  if (naechste?.p > 0) scrollTo({ top: Math.min(scrollY, naechste.oben), behavior: 'instant' });
  if (k === aktiv && (!k || szenen[k].p === 1)) return lage();
  const tief = el.getBoundingClientRect().top - szenen[k].seite.getBoundingClientRect().top;
  scrollTo({ top: ziel(k) + (k ? Math.max(0, tief - hoch * 0.6) : 0), behavior: 'instant' });
  lage();
});

// Halb verwandelt stehen bleiben sieht unfertig aus: In der Richtung, in die man gescrollt hat, geht es zu Ende.
let vorher = 0;
let runter = true;
addEventListener('scroll', () => {
  if (scrollY !== vorher) runter = scrollY > vorher;
  vorher = scrollY;
  lage();
}, { passive: true });
document.addEventListener('scrollend', () => {
  if (!morpht() || springt) return;
  const k = szenen.findIndex((s, i) => i && s.p > 0 && s.p < 1);
  if (k < 0) return;
  const { p, oben } = szenen[k];
  if (runter ? p > 0.2 : p < 0.8) scrollTo({ top: runter ? ziel(k) : oben, behavior: 'smooth' });
});

addEventListener('resize', schalte);
new ResizeObserver(() => miss()).observe(document.querySelector('main')!);
beiWechsel(schalte);
schalte();
if (location.hash) addEventListener('load', () => requestAnimationFrame(() => springe(Math.max(0, nummer(location.hash)), true)));
