/**
 * Die Tafeln im Einstieg, je Projekt eine kleine Welt. `grund` malt sie einmal, `figur` malt, wozu Figur `i` wird,
 * wenn sie hindurchläuft: Füße auf (x, y), etwa `m` hoch. Ohne Eintrag steht dort das Bild aus src/assets/home.
 */
import block from './assets/kruemelbruch/block.png';
import krumel from './assets/kruemelbruch/krumel.png';
import krumelBogen from './assets/kruemelbruch/krumel.json';
import welt from './assets/kruemelbruch/welt.webp';
import dorfLage from './assets/kruemelbruch/welt.json';
import fisch from './assets/nemo.svg';
import sandBild from './assets/ameisen/sand.jpg';
import wieseBild from './assets/nichts-tun/wiese.webp';
import dienerBild from './assets/nichts-tun/diener.webp';
import dienerBogen from './assets/nichts-tun/diener.json';
import dunkelBild from './assets/suffering/dunkel.webp';
import hellBild from './assets/suffering/hell.webp';
import figurenBild from './assets/suffering/figuren.webp';
import figurenBogen from './assets/suffering/figuren.json';
import heldBild from './assets/suffering/held.webp';
import heldBogen from './assets/suffering/held.json';
import szene from './assets/suffering/szene.json';
import { ameise } from './teile/ameise';
import { lade } from './teile/bilder';

type G = CanvasRenderingContext2D;
export interface Welt {
  /** `boden` ist die Höhe, auf der gelaufen wird. */
  grund(g: G, w: number, h: number, boden: number): void;
  figur(g: G, i: number, x: number, y: number, m: number, t: number, links: boolean): void;
  /** Was sich auch ohne Figuren bewegt. */
  leben?(g: G, w: number, h: number, boden: number, t: number): void;
}

let fertig = 0;
let offen = 0;
/** Zählt mit jedem geladenen Bild hoch. */
export const stand = () => fertig;
export const laedt = () => offen > 0;
function bild(b: ImageMetadata) {
  offen++;
  const el = lade(b.src, () => (fertig++, offen--));
  el.addEventListener('error', () => offen--);
  return el;
}

const zufall = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const da = (b: HTMLImageElement) => b.naturalWidth > 0;
const spiegel = (g: G, x: number, y: number, links: boolean, f: () => void) => {
  g.save();
  g.translate(x, y);
  if (links) g.scale(-1, 1);
  f();
  g.restore();
};

const ZETTEL = ['Zahnarzt', 'Miete', 'Müll raus', 'Geschenk', 'Steuer', 'Wäsche', 'Oma anrufen', 'Rezept', 'Paket', 'Blumen'];

/** Der Ausschnitt des Waldes mit Feuer und Held in der Mitte. */
const waldLage = (w: number, h: number, boden: number) => {
  const [b, hh] = szene.groesse;
  // Ringsum bleibt etwas Rand, damit nie ein Streifen offen steht.
  const s = Math.max(w / (b * 0.94), h / (hh * 0.93), boden / (szene.boden - 30), (h - boden) / (hh - szene.boden));
  const x = w / 2 - (szene.feuer[0] * 0.35 + szene.held[0] * 0.65) * s;
  return { s, x: Math.min(0, Math.max(w - b * s, x)), y: boden - szene.boden * s };
};

export function baue(): Record<string, Welt> {
  const [nemo, leute, dorf, bloecke, sand, wiese, diener, dunkel, hell, wald, held] = [fisch, krumel, welt, block, sandBild, wieseBild, dienerBild, dunkelBild, hellBild, figurenBild, heldBild].map(bild);
  return {
    // Riff voller Zettel: Was anfällt, steigt auf, wird abgehakt und zerplatzt.
    nemo: {
      grund(g, w, h, boden) {
        const v = g.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, '#c9f4ea');
        v.addColorStop(0.45, '#5cc3bd');
        v.addColorStop(1, '#0d5561');
        g.fillStyle = v;
        g.fillRect(0, 0, w, h);
        // Riff, hinten blass, vorn dunkel
        for (const [farbe, hoehe, seite] of [['#3a9da0', 0.3, 0], ['#1b7480', 0.17, 3], ['#0a4450', 0.04, 7]] as const) {
          g.fillStyle = farbe;
          g.beginPath();
          g.moveTo(0, h);
          for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, boden - h * hoehe * (0.55 + 0.3 * Math.sin(x / 61 + seite) + 0.15 * Math.sin(x / 23 + seite * 2)) + h * 0.05);
          g.lineTo(w, h);
          g.fill();
        }
        // Korallen: Fächer aus kurzen Ästen
        g.lineCap = 'round';
        const ast = (x: number, y: number, r: number, l: number, d: number) => {
          const [a, b] = [x + Math.cos(r) * l, y + Math.sin(r) * l];
          g.lineWidth = d;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(a, b);
          g.stroke();
          if (d > 2.5) for (const q of [-0.5, 0.45]) ast(a, b, r + q, l * 0.76, d * 0.7);
        };
        const n = Math.max(2, Math.round(w / 190));
        for (let i = 0; i < n; i++) {
          g.strokeStyle = ['#f2a33a', '#e0567a', '#f6d8a8'][i % 3];
          ast(((i + 0.2 + zufall(i + 4) * 0.4) / n) * w, boden + h * 0.09, -Math.PI / 2, Math.min(h * 0.07, 44), 11);
        }
      },
      leben(g, w, h, boden, t) {
        // Sonnenstrahlen
        g.save();
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const x = w * (0.05 + i * 0.3) + Math.sin(t * 0.25 + i * 2) * w * 0.08;
          const v = g.createLinearGradient(0, 0, 0, h * 0.75);
          v.addColorStop(0, `rgba(255,255,220,${0.2 + 0.08 * Math.sin(t * 0.7 + i)})`);
          v.addColorStop(1, 'rgba(255,255,220,0)');
          g.fillStyle = v;
          g.beginPath();
          g.moveTo(x, -5);
          g.lineTo(x + w * 0.1, -5);
          g.lineTo(x - w * 0.12, h * 0.75);
          g.lineTo(x - w * 0.36, h * 0.75);
          g.fill();
        }
        g.restore();

        // Anemone
        const dick = Math.min(17, h * 0.045);
        const lang = Math.min(h * 0.2, 130);
        const mitte = w * 0.62;
        for (const [farbe, ab, d] of [['#8f2f4a', 0.5, dick], ['#ff8a5c', 0, dick * 0.62]] as const) {
          g.strokeStyle = farbe;
          g.lineCap = 'round';
          g.lineWidth = d;
          for (let i = 0; i < 11; i++) {
            const q = (i + ab - 5) / 5;
            const wieg = Math.sin(t * 1.3 + i * 0.7) * dick;
            const x = mitte + q * lang * 0.5;
            const oben = boden + h * 0.05 - lang * (1 - q * q * 0.45);
            g.beginPath();
            g.moveTo(x, boden + h * 0.09);
            g.quadraticCurveTo(x + q * dick, (boden + oben) / 2, x + q * lang * 0.5 + wieg, oben);
            g.stroke();
          }
        }

        // Zettel
        const viele = Math.max(4, Math.round((w * h) / 45000));
        const gross = Math.max(0.62, Math.min(1.25, h / 560));
        for (let i = 0; i < Math.min(9, viele); i++) {
          const l = (t * 0.075 + i / Math.min(9, viele)) % 1;
          const runde = Math.floor(t * 0.075 + i / Math.min(9, viele));
          const x = w * (0.16 + 0.68 * zufall(i * 3 + runde * 7)) + Math.sin(t * 0.8 + i) * 12;
          const y = boden + 30 - l * boden * 0.98;
          const platz = (l - 0.74) / 0.07;
          if (platz >= 1) continue;
          if (platz > 0) {
            // zerplatzt in Blasen
            g.strokeStyle = '#ffffff';
            g.lineWidth = 2.5;
            g.globalAlpha = 1 - platz;
            for (let k = 0; k < 9; k++) {
              g.beginPath();
              g.arc(x + Math.cos(k * 0.7) * platz * 60 * gross, y + Math.sin(k * 0.7) * platz * 42 * gross, 3 + (k % 3) * 3, 0, 7);
              g.stroke();
            }
            g.globalAlpha = 1;
            continue;
          }
          const fertig = Math.min(1, Math.max(0, (l - 0.5) * 22));
          g.save();
          g.translate(x, y);
          g.rotate(Math.sin(t * 0.9 + i * 2) * 0.12);
          g.scale(gross * (1 + Math.sin(fertig * Math.PI) * 0.16), gross * (1 + Math.sin(fertig * Math.PI) * 0.16));
          g.font = '700 17px "Atkinson Hyperlegible Next Variable", sans-serif';
          const text = ZETTEL[(i + runde * 4) % ZETTEL.length];
          const b = g.measureText(text).width + 54;
          g.fillStyle = 'rgba(8,50,58,.3)';
          g.beginPath();
          g.roundRect(-b / 2, -17, b, 42, 12);
          g.fill();
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.roundRect(-b / 2, -21, b, 42, 12);
          g.fill();
          g.fillStyle = fertig ? '#1f7a5a' : '#ffffff';
          g.strokeStyle = fertig ? '#1f7a5a' : '#b5430c';
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(-b / 2 + 11, -10, 20, 20, 6);
          g.fill();
          g.stroke();
          if (fertig) {
            g.strokeStyle = '#ffffff';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(-b / 2 + 16, 0);
            g.lineTo(-b / 2 + 20, 4);
            g.lineTo(-b / 2 + 27, -5);
            g.stroke();
          }
          g.fillStyle = fertig ? '#6b7a7c' : '#171f24';
          g.textBaseline = 'middle';
          g.fillText(text, -b / 2 + 40, 1);
          g.restore();
        }
        g.strokeStyle = 'rgba(255,255,255,.7)';
        g.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const l = (t * (0.07 + zufall(i) * 0.05) + zufall(i + 7)) % 1;
          g.beginPath();
          g.arc(zufall(i + 20) * w + Math.sin(t + i) * 8, boden - l * boden, 3 + zufall(i + 2) * 6, 0, 7);
          g.stroke();
        }
      },
      figur(g, i, x, y, m, t, links) {
        if (!da(nemo)) return;
        const b = m * (0.75 + zufall(i) * 0.3);
        spiegel(g, x, y - m * (0.45 + ((i * 2) % 5) * 0.42) + Math.sin(t * 2 + i) * m * 0.1, links, () => {
          g.transform(1, Math.sin(t * 9 + i) * 0.06, 0, 1, 0, 0);
          // Das Zeichen hat Löcher für Streifen und Auge. Dahinter gehört Weiß, davor eine Pupille.
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.ellipse(b * 0.11, b * 0.013, b * 0.33, b * 0.3, 0, 0, 7);
          g.fill();
          g.drawImage(nemo, -b / 2, -b * 0.4, b, b * 0.8);
          g.fillStyle = '#171f24';
          g.beginPath();
          g.arc(b * 0.378, -b * 0.055, b * 0.032, 0, 7);
          g.fill();
        });
      },
    },
    kruemelbruch: {
      grund(g, w, h, boden) {
        if (!da(dorf) || !da(bloecke)) return;
        g.imageSmoothingEnabled = false;
        const [b, hh] = dorfLage.groesse;
        const s = Math.max(w / 760, boden / dorfLage.boden);
        g.drawImage(dorf, Math.min(0, Math.max(w - b * s, w / 2 - dorfLage.mitte * s)), boden - dorfLage.boden * s, b * s, hh * s);
        const c = 32;
        const erde = boden + 18 * s;
        for (let r = 0; erde + r * c < h; r++)
          for (let k = 0; k * c < w; k++) {
            const n = zufall(k * 9 + r * 31);
            const stueck = n > 0.86 ? 62 + 12 * Math.floor(n * 1e4 % 6) : 14 + Math.min(2, r >> 1) * 16 + Math.floor(n * 16);
            g.drawImage(bloecke, stueck * 16, 0, 16, 16, k * c, erde + r * c, c, c);
          }
      },
      figur(g, i, x, y, m, t, links) {
        if (!da(leute)) return;
        const c = Math.max(32, Math.round((m * 0.95) / 16) * 16);
        g.imageSmoothingEnabled = false;
        spiegel(g, Math.round(x), Math.round(y + 2), links, () => g.drawImage(leute, (6 + (Math.floor(t * 10 + i) % 6)) * 16, (i % krumelBogen.arten) * 16, 16, 16, -c / 2, -c, c, c));
        g.imageSmoothingEnabled = true;
      },
    },
    ameisen: {
      grund(g, w, h, boden) {
        if (!da(sand)) return;
        const muster = g.createPattern(sand, 'repeat')!;
        muster.setTransform(new DOMMatrix().scale(0.5));
        g.fillStyle = muster;
        g.fillRect(0, 0, w, h);
        const v = g.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, 'rgba(125,80,40,.15)');
        v.addColorStop(1, 'rgba(38,20,8,.75)');
        g.fillStyle = v;
        g.fillRect(0, 0, w, h);
        const d = h * 0.13;
        g.lineCap = 'round';
        for (const [farbe, breit] of [['rgba(20,10,4,.5)', d + 12], ['#3d2716', d]] as const) {
          g.strokeStyle = g.fillStyle = farbe;
          g.lineWidth = breit;
          g.beginPath();
          g.moveTo(-20, boden - d * 0.4);
          g.lineTo(w + 20, boden - d * 0.4);
          g.moveTo(w * 0.3, boden - d);
          g.bezierCurveTo(w * 0.2, h * 0.4, w * 0.8, h * 0.4, w * 0.6, -30);
          g.stroke();
          g.beginPath();
          g.ellipse(w * 0.56, h * 0.27, w * 0.24 + breit * 0.1, h * 0.08 + breit * 0.1, 0.1, 0, 7);
          g.fill();
        }
        g.fillStyle = '#e9d8b8';
        for (let k = 0; k < 9; k++) {
          g.beginPath();
          g.ellipse(w * 0.56 + ((k % 5) - 2) * 18 + zufall(k) * 6, h * 0.27 + Math.floor(k / 5) * 15, 8, 5, zufall(k) * 3, 0, 7);
          g.fill();
        }
      },
      leben(g, w, h, boden, t) {
        for (let k = 0; k < 5; k++) {
          const l = (t * 0.06 + k / 5) % 1;
          const punkt = (v: number, a: number, b: number, c: number, e: number) => (1 - v) ** 3 * a + 3 * (1 - v) ** 2 * v * b + 3 * (1 - v) * v * v * c + v ** 3 * e;
          const x = (v: number) => punkt(v, w * 0.3, w * 0.2, w * 0.8, w * 0.6);
          const y = (v: number) => punkt(v, boden - h * 0.13, h * 0.4, h * 0.4, -30);
          ameise(g, x(l), y(l), Math.atan2(y(l + 0.01) - y(l), x(l + 0.01) - x(l)), t + k, 1.9);
        }
      },
      figur(g, i, x, y, m, t, links) {
        ameise(g, x, y - m * 0.28 + ((i % 3) - 1) * m * 0.12, links ? Math.PI : 0, t + i, m / 24);
      },
    },
    'nichts-tun': {
      grund(g, w, h) {
        if (!da(wiese)) return;
        const { naturalWidth: b, naturalHeight: hh } = wiese;
        const s = Math.max(w / (b * 0.47), h / (hh * 0.83));
        g.drawImage(wiese, w - b * s, h - hh * s, b * s, hh * s);
      },
      figur(g, i, x, y, m, t, links) {
        if (!da(diener)) return;
        const { zelle: [b, h], fuss, laufen, arten } = dienerBogen;
        const s = (m / h) * 1.5;
        spiegel(g, x, y, links, () => g.drawImage(diener, (Math.floor(t * 11 + i) % laufen) * b, ((i * 5 + 4) % arten) * h, b, h, (-b / 2) * s, -fuss * s, b * s, h * s));
      },
    },
    // Schwarzer Stich, Farbe nur dort, wo jemand mit Licht geht
    suffering: {
      grund(g, w, h, boden) {
        if (!da(dunkel)) return;
        const { s, x, y } = waldLage(w, h, boden);
        const [b, hh] = szene.groesse;
        g.drawImage(dunkel, x, y, b * s, hh * s);
        if (!da(hell)) return;
        // Feuer und Axt leuchten einen Teil des Waldes farbig aus.
        const c = document.createElement('canvas');
        const d = g.getTransform().a;
        c.width = w * d;
        c.height = h * d;
        const l = c.getContext('2d')!;
        l.scale(d, d);
        l.fillStyle = '#000';
        l.fillRect(0, 0, w, h);
        l.globalCompositeOperation = 'lighter';
        for (const [px, py, r, farbe] of [[...szene.feuer, 430, '255,150,72'], [szene.held[0], szene.held[1] - 130, 320, '150,105,255']] as [number, number, number, string][]) {
          const v = l.createRadialGradient(x + px * s, y + py * s, 0, x + px * s, y + py * s, r * s);
          v.addColorStop(0, `rgba(${farbe},1)`);
          v.addColorStop(1, `rgba(${farbe},0)`);
          l.fillStyle = v;
          l.fillRect(0, 0, w, h);
        }
        l.globalCompositeOperation = 'multiply';
        l.drawImage(hell, x, y, b * s, hh * s);
        g.globalCompositeOperation = 'lighter';
        g.drawImage(c, 0, 0, w, h);
        g.globalCompositeOperation = 'source-over';
      },
      leben(g, w, h, boden, t) {
        const { s, x, y } = waldLage(w, h, boden);
        const [fx, fy] = [x + szene.feuer[0] * s, y + szene.feuer[1] * s];
        for (let i = 0; i < 7; i++) {
          const l = (t * (0.8 + (i % 3) * 0.2) + i * 0.13) % 1;
          g.globalAlpha = 1 - l * 0.8;
          g.fillStyle = l < 0.25 ? '#ffe9a0' : l < 0.55 ? '#ffb03a' : '#e8521c';
          g.beginPath();
          g.ellipse(fx + Math.sin(i * 2.4) * 24 * s * (1 - l), fy - l * 95 * s, (20 * (1 - l) + 2) * s, (34 * (1 - l) + 3) * s, 0, 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
        if (!da(held)) return;
        const { zelle: [b, hh], fuss, bilder, spalten } = heldBogen;
        const takt = t % 5;
        const n = takt > 3.2 ? Math.min(bilder - 1, Math.floor(((takt - 3.2) / 1.8) * bilder)) : 0;
        g.drawImage(held, (n % spalten) * b, Math.floor(n / spalten) * hh, b, hh, x + (szene.held[0] - fuss[0]) * s, y + (szene.held[1] - fuss[1]) * s, b * s, hh * s);
      },
      figur(g, i, x, y, m, t, links) {
        if (!da(wald) || !da(hell)) return;
        const { zelle: [b, h], fuss, bilder, arten } = figurenBogen;
        const s = (m / h) * 1.25;
        const licht = g.createRadialGradient(x, y - m * 0.4, 0, x, y - m * 0.4, m * 1.5);
        licht.addColorStop(0, 'rgba(255,150,60,.42)');
        licht.addColorStop(1, 'rgba(255,120,40,0)');
        g.fillStyle = licht;
        g.fillRect(x - m * 1.5, y - m * 1.9, m * 3, m * 3);
        const art = i % arten.length;
        spiegel(g, x, y - Math.abs(Math.sin(t * 7 + i)) * m * 0.12, links === arten[art].rechts, () =>
          g.drawImage(wald, (Math.floor(t * 6 + i) % bilder) * b, art * h, b, h, (-b / 2) * s, -fuss * s, b * s, h * s));
      },
    },
  };
}
