import { tafelEcken, tafelOben } from './tafeln.ts';
import { da } from './teile/bilder.ts';

/**
 * Wie sich die Seite in ein Projekt verwandelt. `pfad` schneidet das neue Projekt aus (0 = noch nichts zu sehen,
 * 1 = alles), `rand` malt darüber, was an der Kante passiert. Beide hängen nur vom Fortschritt ab, darum läuft
 * die Verwandlung beim Zurückscrollen rückwärts. Ein Projekt ohne Eintrag bekommt den Kreis.
 * Vom und zum Einstieg gilt für alle `ausTafel`.
 */
export interface Form {
  pfad(p: number, w: number, h: number): string;
  rand?(g: CanvasRenderingContext2D, p: number, w: number, h: number): void;
}

const { PI, sin, cos, min, max, hypot, ceil, floor, round } = Math;
const klemm = (x: number) => max(0, min(1, x));
const weich = (x: number) => x * x * (3 - 2 * x);
const zwischen = (a: number, b: number, p: number) => a + (b - a) * p;
const zufall = (n: number) => {
  const x = sin(n * 127.1 + 311.7) * 43758.5453;
  return x - floor(x);
};
const f = (x: number) => x.toFixed(1);
const kreis = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;

/** Einstieg: ein Tropfen, die Ringe laufen voraus. */
const welle: Form = {
  pfad: (p, w, h) => kreis(w / 2, h * 0.55, weich(p) * hypot(w, h) * 0.62),
  rand(g, p, w, h) {
    for (let k = 1; k < 4; k++) {
      g.strokeStyle = `rgba(226,243,238,${(0.7 - k * 0.17) * sin(p * PI)})`;
      g.lineWidth = 10 - k * 2;
      g.beginPath();
      g.arc(w / 2, h * 0.55, weich(p) * hypot(w, h) * 0.62 + k * 24, 0, 7);
      g.stroke();
    }
  },
};

/** Nemo: eine Karte steigt aus dem Wasser und wird zur Seite. */
const karte = (p: number, w: number, h: number) => {
  const hoch = weich(klemm(p / 0.6));
  const breit = weich(klemm((p - 0.35) / 0.65));
  const b = zwischen(min(w * 0.8, 460), w, breit);
  const y = zwischen(h, zwischen(h * 0.3, 0, breit), hoch);
  return { x: (w - b) / 2, y, b, h: zwischen(min(h * 0.5, 330), h, breit), r: zwischen(28, 0, breit) };
};
const nemo: Form = {
  pfad(p, w, h) {
    const { x, y, b, h: hh, r } = karte(p, w, h);
    return `M${f(x + r)} ${f(y)}h${f(b - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(hh - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(2 * r - b)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}v${f(2 * r - hh)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}Z`;
  },
  rand(g, p, w, h) {
    const { x, y, b, h: hh, r } = karte(p, w, h);
    const form = () => (g.beginPath(), g.roundRect(x, y, b, hh, r), g.fill());
    g.shadowColor = 'rgba(8,34,42,.5)';
    g.shadowBlur = 60;
    g.shadowOffsetY = 24;
    form();
    g.shadowColor = 'transparent';
    g.globalCompositeOperation = 'destination-out';
    form();
  },
};

/** Krümelbruch: Blöcke setzen sich aus der Mitte heraus und zerbrechen, dahinter liegt das Spiel. */
const raster = (w: number, h: number) => {
  const c = ceil(w / (w < 700 ? 8 : 20));
  return { c, spalten: ceil(w / c), reihen: ceil(h / c) };
};
const dran = (x: number, y: number, spalten: number, reihen: number) =>
  0.1 + 0.62 * hypot((x + 0.5) / spalten - 0.5, ((y + 0.5) / reihen - 0.75) * 0.8) * 1.25 + 0.17 * zufall(x * 7 + y * 131);
let steine: HTMLImageElement | undefined;
const bloecke: Form = {
  pfad(p, w, h) {
    const { c, spalten, reihen } = raster(w, h);
    let d = '';
    for (let y = 0; y < reihen; y++)
      for (let x = 0, von = -1; x <= spalten; x++) {
        const offen = x < spalten && p >= dran(x, y, spalten, reihen);
        if (offen && von < 0) von = x;
        if (!offen && von >= 0) {
          d += `M${von * c} ${y * c}h${(x - von) * c}v${c}h${(von - x) * c}Z`;
          von = -1;
        }
      }
    return d;
  },
  rand(g, p, w, h) {
    if (!steine) {
      steine = new Image();
      steine.src = document.querySelector<HTMLElement>('[data-block]')?.dataset.block ?? '';
    }
    if (!da(steine)) return;
    const { c, spalten, reihen } = raster(w, h);
    g.imageSmoothingEnabled = false;
    for (let y = 0; y < reihen; y++)
      for (let x = 0; x < spalten; x++) {
        const t = (p - dran(x, y, spalten, reihen)) / 0.09; // -1 kommt, 0 sitzt, 1 ist zerbrochen
        if (t <= -1 || t >= 1) continue;
        const n = zufall(x * 3 + y * 17);
        const bild = y === 0 ? floor(n * 14) : n > 0.85 ? 62 + floor(n * 997) % 72 : 14 + min(2, floor((y / reihen) * 3)) * 16 + floor(n * 97) % 16;
        if (t < 0) {
          const s = round(c * (1 + t));
          g.drawImage(steine, bild * 16, 0, 16, 16, x * c + (c - s) / 2, y * c + (c - s) / 2, s, s);
        } else
          for (let k = 0; k < 4; k++) {
            const sx = k % 2;
            const sy = k >> 1;
            const s = round((c / 2) * (1 - t));
            g.drawImage(steine, bild * 16 + sx * 8, sy * 8, 8, 8, x * c + (c / 2) * (sx + (sx - 0.5) * t * 1.6 + t / 2), y * c + (c / 2) * (sy + t * t * 3), s, s);
          }
      }
  },
};

/** Ameisen: Gänge fressen sich durch die Seite, dann bricht sie ein. */
const GRABEN = 0.62;
const gang = (n: number, w: number, h: number) => {
  // Von oben oder von der Seite herein, in Schlangenlinien
  const seite = n % 3;
  const von = seite === 0 ? [w * (0.25 + 0.5 * zufall(n + 5)), -40] : seite === 1 ? [-40, h * (0.2 + 0.5 * zufall(n + 5))] : [w + 40, h * (0.3 + 0.5 * zufall(n + 5))];
  const nach = [w * (0.2 + 0.6 * zufall(n + 20)), h * (0.35 + 0.55 * zufall(n + 30))];
  const lang = hypot(nach[0] - von[0], nach[1] - von[1]);
  return (u: number) => {
    const quer = sin(u * PI * 2.6 + n) * lang * 0.09 * sin(u * PI);
    return [zwischen(von[0], nach[0], u) - ((nach[1] - von[1]) / lang) * quer, zwischen(von[1], nach[1], u) + ((nach[0] - von[0]) / lang) * quer, lang] as const;
  };
};
const loecher = (p: number, w: number, h: number) => {
  const liste: [number, number, number][] = [];
  const eng = w < 700 ? 17 : 26;
  const mehr = klemm((p - GRABEN) / (1 - GRABEN)) ** 2 * hypot(w, h) * 0.75;
  const anzahl = w < 700 ? 5 : 7;
  for (let n = 0; n < anzahl; n++) {
    const ort = gang(n, w, h);
    const stuecke = ceil(ort(0)[2] / (eng * 0.55));
    const kopf = klemm((p - n * 0.025) / (GRABEN - 0.12)) * stuecke;
    // Sobald alles einbricht, reichen wenige große Kreise.
    const schritt = mehr > eng * 2 ? 6 : 1;
    for (let i = 0; i < kopf; i += schritt) {
      const [x, y] = ort(i / stuecke);
      liste.push([x, y, eng * (0.85 + 0.3 * zufall(i * 3 + n)) * klemm(kopf - i + 0.3) + mehr]);
    }
  }
  return liste;
};
const gaenge: Form = {
  pfad: (p, w, h) => loecher(p, w, h).map((k) => kreis(...k)).join(''),
  rand(g, p, w, h) {
    const alle = loecher(p, w, h);
    const male = (mehr: number) => {
      g.beginPath();
      for (const [x, y, r] of alle) {
        g.moveTo(x + r + mehr, y);
        g.arc(x, y, r + mehr, 0, 7);
      }
      g.fill();
    };
    g.fillStyle = '#7d5836';
    male(11);
    g.fillStyle = '#2a190c';
    male(6);
    g.globalCompositeOperation = 'destination-out';
    male(0);
    g.globalCompositeOperation = 'source-over';
    if (p > GRABEN + 0.1) return;
    // Vorn an jedem Gang gräbt eine Ameise und wirft Erde
    for (let n = 0; n < (w < 700 ? 5 : 7); n++) {
      const ort = gang(n, w, h);
      const u = klemm((p - n * 0.025) / (GRABEN - 0.12));
      if (!u || u === 1) continue;
      const [x, y] = ort(u);
      const [x2, y2] = ort(u + 0.01);
      g.fillStyle = '#7d5836';
      for (let k = 0; k < 7; k++) {
        const a = zufall(k + n) * 7;
        const r = 26 + 26 * ((u * 14 + zufall(k * 5 + n)) % 1);
        g.fillRect(x + cos(a) * r, y + sin(a) * r, 5, 5);
      }
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(y2 - y, x2 - x));
      g.fillStyle = g.strokeStyle = '#160d07';
      g.lineWidth = 2;
      g.beginPath();
      for (const s of [-1, 1])
        for (let j = -1; j < 2; j++) {
          g.moveTo(j * 4, 0);
          g.lineTo(j * 10 + 4 * sin(u * 160 + j * 2 + s), s * 14);
        }
      g.stroke();
      for (const [ex, a, b] of [[-14, 10, 7], [0, 6, 4], [10, 6, 5]]) {
        g.beginPath();
        g.ellipse(ex, 0, a, b, 0, 0, 7);
        g.fill();
      }
      g.restore();
    }
  },
};

/** Nichts tun: der Kesselinhalt steigt, bis er über allem steht. */
const spiegel = (x: number, p: number, w: number, h: number) => {
  const a = sin(p * PI) * min(46, w * 0.07);
  return h * (1.1 - 1.25 * p) + a * (sin(x / 95 + p * 17) + 0.6 * sin(x / 41 - p * 23) + 0.8 * sin(x / 210 + p * 9));
};
const linie = (p: number, w: number, h: number, dicke = 0) => {
  const punkte: [number, number][] = [];
  for (let x = 0; x <= w + 12; x += 12) punkte.push([x, spiegel(x, p, w, h) + dicke * (1 + 0.35 * sin(x / 60 + p * 11))]);
  return punkte;
};
const schleim: Form = {
  pfad: (p, w, h) => `M0 ${f(h + 200)}${linie(p, w, h).map(([x, y]) => `L${x} ${f(y)}`).join('')}L${f(w + 12)} ${f(h + 200)}Z`,
  rand(g, p, w, h) {
    const band = (oben: number, unten: number, farbe: string) => {
      g.fillStyle = farbe;
      g.beginPath();
      for (const [x, y] of linie(p, w, h, oben)) g.lineTo(x, y);
      for (const [x, y] of linie(p, w, h, unten).reverse()) g.lineTo(x, y);
      g.fill();
    };
    const dick = 74 * klemm((1 - p) * 5);
    band(-7, 0, '#1f5c2c');
    band(-1, dick, '#5fe85a');
    band(5, 11, '#b9ffb0');
    for (let i = 0; i < 26; i++) {
      const x = zufall(i) * w;
      const l = (p * (2 + 3 * zufall(i + 3)) + zufall(i + 7)) % 1;
      const y = spiegel(x, p, w, h) + dick * 0.5 - l * (90 + 120 * zufall(i + 9));
      const r = (5 + 15 * zufall(i + 5)) * min(1, (1 - l) * 4);
      g.fillStyle = '#8dff7d';
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.fillStyle = '#eaffdf';
      g.beginPath();
      g.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, 7);
      g.fill();
    }
  },
};

/** End my suffering: Glut frisst Löcher in die Seite. */
const herde = [[0.62, 0.66, 0], [0.2, 0.4, 0.12], [0.86, 0.28, 0.18], [0.38, 0.92, 0.2], [0.05, 0.85, 0.3], [0.5, 0.12, 0.28]];
const glutLoecher = (p: number, w: number, h: number) =>
  herde.flatMap(([x, y, ab], k) => {
    const r = klemm((p - ab) / (0.98 - ab)) ** 1.6 * hypot(w, h) * 0.68;
    if (r < 2) return [];
    return [Array.from({ length: 56 }, (_, i) => {
      const u = (i / 56) * 2 * PI;
      const zackig = 1 + 0.09 * sin(u * 5 + k) + 0.05 * sin(u * 11 + k * 3) + 0.05 * (zufall(i + k * 60) - 0.5);
      return [x * w + cos(u) * r * zackig, y * h + sin(u) * r * zackig];
    })];
  });
const zug = (ecken: number[][]) => `M${ecken.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
const glut: Form = {
  pfad: (p, w, h) => glutLoecher(p, w, h).map(zug).join(''),
  rand(g, p, w, h) {
    const alle = glutLoecher(p, w, h);
    const weg = new Path2D(alle.map(zug).join(''));
    g.lineJoin = 'round';
    for (const [breit, farbe] of [[54, 'rgba(20,8,4,.55)'], [34, '#1a0d08'], [16, '#d8430f'], [8, '#ffb347']] as const) {
      g.lineWidth = breit;
      g.strokeStyle = farbe;
      g.stroke(weg);
    }
    g.globalCompositeOperation = 'destination-out';
    g.fill(weg);
    g.globalCompositeOperation = 'source-over';
    alle.forEach((ecken, k) => ecken.forEach(([x, y], i) => {
      if (i % 4) return;
      const l = (p * 5 + zufall(i + k * 9)) % 1;
      g.globalAlpha = 1 - l;
      g.fillStyle = i % 8 ? '#ff8a2a' : '#ffe09a';
      g.fillRect(x + sin(l * 7 + i) * 18, y - l * 120, 5, 5);
    }));
  },
};

/** Reaktor: Ein Schlag zündet den nächsten, die Kreise sind aus Pixeln. */
const schlaege = [[0.5, 0.5, 0], [0.2, 0.3, 0.12], [0.8, 0.24, 0.18], [0.74, 0.8, 0.24], [0.14, 0.84, 0.3], [0.5, 0.05, 0.36], [0.98, 0.52, 0.4], [0.42, 0.98, 0.42]];
const schlag = (k: number, p: number, w: number, h: number) => klemm((p - schlaege[k][2]) / 0.55) ** 1.3 * hypot(w, h) * 0.42;
const reaktor: Form = {
  pfad(p, w, h) {
    const c = w < 700 ? 12 : 20;
    let d = '';
    for (let y = 0; y < h; y += c) {
      const stuecke = schlaege.flatMap(([sx, sy], k) => {
        const r = p > 0.98 ? hypot(w, h) : schlag(k, p, w, h);
        const dy = y + c / 2 - sy * h;
        if (r * r <= dy * dy) return [];
        const b = round(Math.sqrt(r * r - dy * dy) / c) * c;
        const x = round((sx * w) / c) * c;
        return b ? [[max(0, x - b), min(w, x + b)]] : [];
      }).sort((a, b) => a[0] - b[0]);
      // Überlappende Stücke einer Zeile zusammenlegen, sonst hebt sich der Pfad auf.
      let [a, b] = [-1, -1];
      for (const [von, bis] of [...stuecke, [Infinity, Infinity]]) {
        if (von <= b) b = max(b, bis);
        else {
          if (b > a) d += `M${a} ${y}h${b - a}v${c}h${a - b}Z`;
          [a, b] = [von, bis];
        }
      }
    }
    return d;
  },
  rand(g, p, w, h) {
    schlaege.forEach(([x, y, ab], k) => {
      const l = klemm((p - ab) / 0.55);
      if (l <= 0 || l >= 1) return;
      const r = schlag(k, p, w, h);
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 2 * PI + k;
        for (let j = 0; j < 4; j++) {
          g.globalAlpha = (1 - j / 4) * (1 - l);
          g.fillStyle = j ? ['#5fe3ff', '#ff8a3c', '#ff6ac8', '#ffd23c'][k % 4] : '#fff1d6';
          const q = r + 30 + (i % 5) * 14 - j * 14;
          g.fillRect(round((x * w + cos(a) * q) / 6) * 6, round((y * h + sin(a) * q) / 6) * 6, 12, 12);
        }
      }
    });
  },
};

/** Nur kurz zum Kiosk: Ein Lichtkegel geht auf. */
const kegel = (p: number, w: number, h: number) => {
  const halb = klemm(p / 0.94) ** 1.5 * PI;
  const weit = hypot(w, h) * 1.2;
  const [x, y] = [w / 2, h * 0.96];
  return { x, y, weit, ecken: Array.from({ length: 41 }, (_, i) => -PI / 2 - halb + (i / 40) * 2 * halb).map((a) => [x + cos(a) * weit, y + sin(a) * weit]) };
};
const kiosk: Form = {
  pfad(p, w, h) {
    const { x, y, ecken } = kegel(p, w, h);
    return p > 0.94 ? `M0 0H${w}V${h}H0Z` : `M${f(x)} ${f(y)}${ecken.map(([a, b]) => `L${f(a)} ${f(b)}`).join('')}Z`;
  },
  rand(g, p, w, h) {
    if (p > 0.94) return;
    const { x, y, ecken } = kegel(p, w, h);
    for (const [a, b] of [ecken[0], ecken[40]]) {
      for (const [breit, farbe] of [[70, 'rgba(255,95,168,.18)'], [26, 'rgba(255,150,200,.45)'], [8, '#ffe6f2']] as const) {
        g.strokeStyle = farbe;
        g.lineWidth = breit;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(a, b);
        g.stroke();
      }
    }
    g.strokeStyle = 'rgba(190,205,255,.5)';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 90; i++) {
      const l = (p * 4 + zufall(i)) % 1;
      const rx = zufall(i + 90) * (w + 100);
      g.moveTo(rx - l * 60, l * (h + 60) - 50);
      g.lineTo(rx - l * 60 - 7, l * (h + 60));
    }
    g.stroke();
  },
};

/** Walzwerk: Drei Walzen fallen nacheinander herunter und federn. */
const fall = (k: number, p: number, h: number) => {
  const l = klemm((p - k * 0.16) / 0.62);
  const e = l < 0.72 ? (l / 0.72) ** 2 : 1 - 0.09 * sin(((l - 0.72) / 0.28) * PI);
  return e * h;
};
const walzwerk: Form = {
  pfad: (p, w, h) => [0, 1, 2].map((k) => (fall(k, p, h) < 1 ? '' : `M${f((k * w) / 3)} 0h${f(w / 3 + 1)}v${f(fall(k, p, h))}h${f(-w / 3 - 1)}Z`)).join(''),
  rand(g, p, w, h) {
    for (let k = 0; k < 3; k++) {
      const y = fall(k, p, h);
      if (y < 1 || p > 0.97) continue;
      const v = g.createLinearGradient(0, y - 22, 0, y + 10);
      for (const [a, farbe] of [[0, '#4a1f06'], [0.35, '#ffd873'], [0.6, '#e29a2c'], [1, '#4a1206']] as const) v.addColorStop(a, farbe);
      g.fillStyle = v;
      g.fillRect((k * w) / 3, y - 22, w / 3, 32);
      g.fillStyle = '#7a3c0c';
      for (let x = 20; x < w / 3; x += 44) {
        g.beginPath();
        g.arc((k * w) / 3 + x, y - 6, 5, 0, 7);
        g.fill();
      }
    }
  },
};

/** Geheim: Schwarze Balken streichen die alte Seite durch, dahinter kommt die neue. */
const balken = (w: number, h: number) => {
  const zahl = ceil(h / (w < 700 ? 64 : 84));
  return { zahl, c: h / zahl };
};
const strich = (i: number, p: number) => weich(klemm((p - 0.38 * zufall(i * 3 + 1)) / 0.6));
const geheim: Form = {
  pfad(p, w, h) {
    const { zahl, c } = balken(w, h);
    let d = '';
    for (let i = 0; i < zahl; i++) {
      const b = w * klemm(strich(i, p) * 2 - 1);
      if (b >= 1) d += `M0 ${f(i * c)}h${f(b)}v${f(c + 0.5)}h${f(-b)}Z`;
    }
    return d;
  },
  rand(g, p, w, h) {
    const { zahl, c } = balken(w, h);
    g.fillStyle = '#17171a';
    for (let i = 0; i < zahl; i++) {
      const l = strich(i, p) * 2;
      const von = w * klemm(l - 1);
      g.fillRect(von, i * c - 0.5, w * klemm(l) - von, c + 1);
    }
  },
};

/** Vom Einstieg aus: Die Tafel des Projekts wächst zur ganzen Seite. Zurück schrumpft die Seite auf ihre Tafel.
 * `oben` legt fest, wo die Tafeln anfangen. Ohne Angabe gilt, wo sie gerade stehen. */
export function ausTafel(id: string, zurueck: boolean, oben?: number): Form {
  const ecken = (p: number, w: number, h: number) => {
    const ganz = [[-20, -20], [w + 20, -20], [w + 20, h + 20], [-20, h + 20]];
    const l = weich(zurueck ? 1 - p : p);
    return tafelEcken(id, oben ?? tafelOben()).map(([x, y], i) => [zwischen(x, ganz[i][0], l), zwischen(y, ganz[i][1], l)]);
  };
  return {
    pfad: (p, w, h) => (zurueck ? `M-20 -20H${w + 20}V${h + 20}H-20Z${zug(ecken(p, w, h).reverse())}` : zug(ecken(p, w, h))),
    rand(g, p, w, h) {
      g.strokeStyle = '#fbf3df';
      g.lineWidth = 12;
      g.lineJoin = 'miter';
      g.stroke(new Path2D(zug(ecken(p, w, h))));
    },
  };
}

const formen: Record<string, Form> = { nemo, kruemelbruch: bloecke, ameisen: gaenge, 'nichts-tun': schleim, suffering: glut, reaktor, kiosk, walzwerk, geheim };
export const form = (id: string): Form => formen[id] ?? welle;
