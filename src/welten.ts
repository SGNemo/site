/**
 * Die Tafeln im Einstieg, je Projekt eine kleine Welt. `grund` malt sie einmal, `figur` malt, wozu Figur `i` wird,
 * wenn sie hindurchläuft: Füße auf (x, y), etwa `m` hoch. Ohne Eintrag steht dort das Bild aus src/assets/home.
 */
import block from './assets/kruemelbruch/block.png';
import krumel from './assets/kruemelbruch/krumel.png';
import welt from './assets/kruemelbruch/welt.webp';
import fisch from './assets/nemo.svg';
import sandBild from './assets/ameisen/sand.jpg';
import wieseBild from './assets/nichts-tun/wiese.webp';
import dienerBild from './assets/nichts-tun/diener.webp';
import dunkelBild from './assets/suffering/dunkel.webp';
import hellBild from './assets/suffering/hell.webp';
import figurenBild from './assets/suffering/figuren.webp';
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

export function baue(): Record<string, Welt> {
  const [nemo, leute, dorf, bloecke, sand, wiese, diener, dunkel, hell, wald] = [fisch, krumel, welt, block, sandBild, wieseBild, dienerBild, dunkelBild, hellBild, figurenBild].map(bild);
  return {
    // Ruhiges, helles Becken
    nemo: {
      grund(g, w, h, boden) {
        const v = g.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, '#ffffff');
        v.addColorStop(1, '#cfdcd9');
        g.fillStyle = v;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#b9cdc8';
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, boden + h * 0.05 + Math.sin(x / 70) * 8);
        g.lineTo(w, h);
        g.fill();
        g.lineCap = 'round';
        g.lineWidth = 7;
        for (let i = 0; i < w / 60; i++) {
          const x = zufall(i + 3) * w;
          g.strokeStyle = i % 3 ? '#8fb3aa' : '#e79a74';
          g.beginPath();
          g.moveTo(x, boden + h * 0.09);
          g.bezierCurveTo(x - 18, boden - h * 0.02, x + 18, boden - h * 0.05, x + (i % 2 ? 6 : -6), boden - h * (0.06 + zufall(i) * 0.12));
          g.stroke();
        }
      },
      leben(g, w, _h, boden, t) {
        g.strokeStyle = '#7fa59c';
        g.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
          const l = (t * (0.07 + zufall(i) * 0.05) + zufall(i + 7)) % 1;
          g.beginPath();
          g.arc(zufall(i + 20) * w + Math.sin(t + i) * 8, boden - l * boden, 3 + zufall(i + 2) * 7, 0, 7);
          g.stroke();
        }
      },
      figur(g, i, x, y, m, t, links) {
        if (!da(nemo)) return;
        const b = m * (0.75 + zufall(i) * 0.3);
        spiegel(g, x, y - m * (0.45 + ((i * 2) % 5) * 0.42) + Math.sin(t * 2 + i) * m * 0.1, links, () => {
          g.transform(1, Math.sin(t * 9 + i) * 0.06, 0, 1, 0, 0);
          g.drawImage(nemo, -b / 2, -b * 0.4, b, b * 0.8);
        });
      },
    },
    kruemelbruch: {
      grund(g, w, h, boden) {
        if (!da(dorf) || !da(bloecke)) return;
        g.imageSmoothingEnabled = false;
        const s = Math.max(w / 760, boden / 441);
        g.drawImage(dorf, Math.min(0, w / 2 - 860 * s), boden - 441 * s, 1280 * s, 720 * s);
        const c = 32;
        for (let r = 0; boden + r * c < h; r++)
          for (let k = 0; k * c < w; k++) {
            const n = zufall(k * 9 + r * 31);
            const b = !r ? Math.floor(n * 14) : n > 0.86 ? 62 + 12 * Math.floor(n * 1e4 % 6) : 14 + Math.min(2, r >> 1) * 16 + Math.floor(n * 16);
            g.drawImage(bloecke, b * 16, 0, 16, 16, k * c, boden + r * c, c, c);
          }
      },
      figur(g, i, x, y, m, t, links) {
        if (!da(leute)) return;
        const c = Math.max(32, Math.round((m * 0.95) / 16) * 16);
        g.imageSmoothingEnabled = false;
        spiegel(g, Math.round(x), Math.round(y + 2), links, () => g.drawImage(leute, (6 + (Math.floor(t * 10 + i) % 6)) * 16, (i % 6) * 16, 16, 16, -c / 2, -c, c, c));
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
        const s = Math.max(w / 900, h / 900);
        g.drawImage(wiese, w - 1920 * s, h - 1080 * s, 1920 * s, 1080 * s);
      },
      figur(g, i, x, y, m, t, links) {
        if (!da(diener)) return;
        const s = (m / 150) * 1.5;
        spiegel(g, x, y, links, () => g.drawImage(diener, (Math.floor(t * 11 + i) % 7) * 168, ((i * 5 + 4) % 12) * 150, 168, 150, -84 * s, -140 * s, 168 * s, 150 * s));
      },
    },
    // Schwarzer Stich, Farbe nur dort, wo jemand mit Licht geht
    suffering: {
      grund(g, w, h, boden) {
        if (!da(dunkel)) return;
        const s = Math.max(w / 1000, h / 1000, boden / 760);
        g.drawImage(dunkel, w / 2 - 1330 * s, boden - 760 * s, 1920 * s, 1080 * s);
      },
      figur(g, i, x, y, m, t, links) {
        if (!da(wald) || !da(hell)) return;
        const s = (m / 170) * 1.25;
        const licht = g.createRadialGradient(x, y - m * 0.4, 0, x, y - m * 0.4, m * 1.5);
        licht.addColorStop(0, 'rgba(255,150,60,.42)');
        licht.addColorStop(1, 'rgba(255,120,40,0)');
        g.fillStyle = licht;
        g.fillRect(x - m * 1.5, y - m * 1.9, m * 3, m * 3);
        // Wolf, Irrlicht, Priesterin und Knecht schauen nach rechts, Ratte und Kröte nach links.
        const art = i % 6;
        spiegel(g, x, y - Math.abs(Math.sin(t * 7 + i)) * m * 0.12, links !== (art === 1 || art === 3), () =>
          g.drawImage(wald, (Math.floor(t * 6 + i) % 4) * 190, art * 170, 190, 170, -95 * s, -158 * s, 190 * s, 170 * s));
      },
    },
  };
}
