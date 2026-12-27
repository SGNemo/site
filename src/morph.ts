/**
 * Die Verwandlung von Projekt zu Projekt. Ein Abschnitt bleibt stehen, während der nächste genau darüber
 * aufgeht. Das Stehenbleiben macht `position: sticky` (basis.css, `html.morph`), hier wird nur ausgerechnet, wie
 * weit es ist. Beim Scrollen bestimmt der Besucher das Tempo
 * selbst, darum gilt das auch bei angehaltener Bewegung; nur von selbst läuft dann nichts weiter. Ohne Skript und auf
 * sehr flachen Fenstern stehen die Abschnitte schlicht untereinander.
 */
import { pruefeAlle, steht } from './bewegung';
import { ausTafel, form, type Form } from './formen';
import { tafelOben } from './tafeln';

const wurzel = document.documentElement;
const szenen = [...document.querySelectorAll<HTMLElement>('.szene')].map((el, k) => {
  const seite = el.querySelector<HTMLElement>('.einstieg, .projekt')!;
  return { el, halt: el.querySelector<HTMLElement>('.halt')!, seite, leiste: seite.querySelector<HTMLElement>('.leiste')!, form: k === 1 ? ausTafel(seite.id, false) : form(seite.id), oben: 0, lang: 0, p: 1 };
});
const naht = document.querySelector<HTMLCanvasElement>('#naht')!;
const g = naht.getContext('2d')!;
let ende = 0; // letzte mögliche Scrollstelle
let hoch = 0; // eine Bildschirmhöhe, ohne die Leiste des Browsers auf dem Handy
let weg = 0; // so weit scrollt man für eine Verwandlung
let aktiv = -1;
let vorher = scrollY; // letzte Scrollstelle
let sprung: ViewTransition | undefined;
let breit = 0;

const morpht = () => wurzel.classList.contains('morph');

function male(f: Form | undefined, p: number) {
  // Verschwindet sie mitten im Sprung, bricht der Browser ihn ab.
  naht.hidden = !sprung && (p <= 0 || p >= 1 || !f?.rand);
  if (naht.hidden) return;
  const w = breit;
  const d = Math.min(1.5, devicePixelRatio);
  if (naht.width !== Math.round(w * d) || naht.height !== Math.round(hoch * d)) {
    naht.width = Math.round(w * d);
    naht.height = Math.round(hoch * d);
  }
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, hoch);
  g.save();
  if (p > 0 && p < 1) f?.rand?.(g, p, w, hoch);
  g.restore();
}

/** Der Ausschnitt als CSS-Wert. Ein leerer Pfad wäre ungültig und würde alles zeigen. */
function schnitt(f: Form, p: number) {
  const pfad = p > 0 && p < 1 ? f.pfad(p, breit, hoch) : '';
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
  zeigeEintrag();
}

/** Auf schmalen Fenstern lässt sich die Leiste schieben. Der offene Eintrag soll zu sehen sein. */
function zeigeEintrag() {
  const { leiste } = szenen[aktiv];
  const eintrag = leiste.querySelector<HTMLElement>('[aria-current]')!;
  leiste.scrollLeft = aktiv ? eintrag.offsetLeft + eintrag.offsetWidth / 2 - leiste.clientWidth / 2 : 0;
}

/** Was ganz unter dem nächsten Abschnitt liegt oder noch gar nicht aufgegangen ist, malt nicht weiter. */
function verdecke() {
  let neu = false;
  szenen.forEach((s, k) => {
    const zu = morpht() && (s.p <= 0 || szenen[k + 1]?.p >= 1);
    neu ||= zu !== s.seite.classList.contains('verdeckt');
    s.seite.classList.toggle('verdeckt', zu);
  });
  if (neu) pruefeAlle();
}

function lage() {
  if (!morpht()) {
    verdecke();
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
    s.seite.style.clipPath = schnitt(s.form, p);
  });
  if (!sprung) male(szenen[offen].form, offen ? szenen[offen].p : 0);
  setzeAktiv(vorn);
  verdecke();
}

/** Die Höhe ohne Leiste des Browsers. `innerHeight` schwankt auf dem Handy beim Scrollen. */
function bildhoehe() {
  const zu = naht.hidden;
  naht.hidden = false;
  const h = naht.offsetHeight;
  naht.hidden = zu;
  return h;
}

function miss(umgebaut = false) {
  const h = bildhoehe();
  const w = wurzel.clientWidth;
  // Beim Drehen und Ziehen ändern sich alle Stellen. Wer gerade liest, soll im selben Projekt bleiben.
  // Untereinander gestapelt macht der Browser das selbst.
  const halte = hoch > 0 && (umgebaut || (morpht() && (h !== hoch || w !== breit)));
  const ganzUnten = vorher > 0 && vorher >= ende - 2;
  const k = Math.max(0, aktiv);
  const teil = halte && k && szenen[k].lang ? Math.max(0, Math.min(1, (vorher - ziel(k)) / szenen[k].lang)) : 0;
  hoch = h;
  breit = w;
  weg = hoch * 0.9;
  if (umgebaut) wurzel.classList.toggle('morph');
  // Hohe Abschnitte bleiben erst stehen, wenn ihr Ende zu sehen ist.
  for (const z of szenen) z.halt.style.setProperty('--halt', `${z.halt.offsetHeight}px`);
  for (const z of szenen) {
    z.oben = z.el.offsetTop;
    z.lang = Math.max(0, z.seite.offsetHeight - hoch);
    z.p = z === szenen[0] ? 1 : -1;
  }
  ende = wurzel.scrollHeight - innerHeight;
  if (halte) scrollTo({ top: ganzUnten ? ende : k ? ziel(k) + teil * szenen[k].lang : morpht() ? Math.min(scrollY, szenen[1].oben) : scrollY, behavior: 'instant' });
  lage();
  zeigeEintrag();
}

/** Scrollstelle, an der Abschnitt `k` ganz da ist. */
const ziel = (k: number) => (!k ? 0 : morpht() ? szenen[k].oben + weg + 2 : szenen[k].seite.offsetTop);

function springe(k: number, sofort = false) {
  const hin = () => {
    scrollTo({ top: ziel(k), behavior: 'instant' });
    lage();
  };
  if (sofort || k === aktiv || steht() || !morpht() || !document.startViewTransition) return hin();
  sprung?.skipTransition();
  const dauer = 1000;
  const id = szenen[k].seite.id;
  const f = !k ? ausTafel(szenen[aktiv].seite.id, true) : !aktiv ? ausTafel(id, false, tafelOben()) : form(id);
  const schritt = (p: number) => {
    wurzel.style.setProperty('--schnitt', schnitt(f, p));
    male(f, p);
  };
  wurzel.classList.add('sprung');
  const v = document.startViewTransition(() => {
    hin();
    schritt(0.001);
  });
  sprung = v;
  v.ready.then(() => {
    const start = performance.now();
    const bild = () => {
      if (sprung !== v) return;
      const t = Math.min(1, (performance.now() - start) / dauer);
      schritt(t);
      if (t < 1) requestAnimationFrame(bild);
    };
    bild();
  }, () => {});
  v.finished.finally(() => {
    if (sprung !== v) return; // Ein neuer Sprung läuft schon.
    sprung = undefined;
    wurzel.classList.remove('sprung');
    lage();
  });
}

function schalte() {
  const an = bildhoehe() >= 520 && CSS.supports('height', '1lvh');
  if (an === morpht()) return miss();
  if (!an) for (const s of szenen) s.seite.style.clipPath = '';
  naht.hidden = true;
  miss(true);
}

const nummer = (hash: string) => szenen.findIndex((s) => `#${s.seite.id}` === hash);
document.addEventListener('click', (e) => {
  if (sprung && e.target === wurzel) {
    // Während des Sprungs trifft der Klick nur das Standbild. Also Sprung beenden und dort klicken, wo er hinsollte.
    sprung.finished.finally(() => (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('a, button')?.click());
    return sprung.skipTransition();
  }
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
// Kommt man aus einem anderen Tab zurück, meldet der Browser den alten Fokus noch einmal. Das ist kein Weg dorthin.
let verlassen: Element | null = null;
addEventListener('blur', () => (verlassen = document.activeElement));
addEventListener('focus', () => setTimeout(() => (verlassen = null)));
document.addEventListener('focusin', (e) => {
  if (!morpht() || sprung) return;
  const el = e.target as HTMLElement;
  if (el === verlassen) return;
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
let runter = true;
addEventListener('scroll', () => {
  if (scrollY !== vorher) runter = scrollY > vorher;
  vorher = scrollY;
  lage();
}, { passive: true });
document.addEventListener('scrollend', () => {
  if (!morpht() || sprung || steht()) return;
  const k = szenen.findIndex((s, i) => i && s.p > 0 && s.p < 1);
  if (k < 0) return;
  const { p, oben } = szenen[k];
  if (runter ? p > 0.2 : p < 0.8) scrollTo({ top: runter ? ziel(k) : oben, behavior: 'smooth' });
});

addEventListener('resize', schalte);
const waechter = new ResizeObserver(() => miss());
for (const s of szenen) waechter.observe(s.halt);
schalte();
// Beim Neuladen und Zurückgehen stellt der Browser die Stelle selbst wieder her.
const art = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
if (location.hash && (art ?? 'navigate') === 'navigate') addEventListener('load', () => requestAnimationFrame(() => springe(Math.max(0, nummer(location.hash)), true)));
