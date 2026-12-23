/** Eine Ameise von oben, die nach `richtung` läuft. */
export function ameise(g: CanvasRenderingContext2D, x: number, y: number, richtung: number, t: number, gross = 1.7) {
  const oval = (...o: [number, number, number, number]) => {
    g.beginPath();
    g.ellipse(...o, 0, 0, 7);
    g.fill();
  };
  g.save();
  g.translate(x, y);
  g.rotate(richtung);
  g.scale(gross, gross);
  g.strokeStyle = g.fillStyle = '#160d07';
  g.lineWidth = 0.7;
  g.lineCap = 'round';
  g.beginPath();
  for (const seite of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      const schritt = Math.sin(t * 14 + (j + (seite + 1) / 2) * Math.PI) * 1.5;
      g.moveTo(j * 1.6, 0);
      g.lineTo(j * 3.6 + schritt / 2, seite * 3.6);
      g.lineTo(j * 5.6 + schritt, seite * 6.4);
    }
    g.moveTo(5, seite * 0.6);
    g.lineTo(7.4, seite * 2.6);
    g.lineTo(10, seite * 1.9 + Math.sin(t * 6 + seite) * 0.6);
  }
  g.stroke();
  oval(-6, 0, 4.2, 2.7);
  oval(-1.6, 0, 0.9, 0.8);
  oval(0.9, 0, 2.3, 1.35);
  oval(4.6, 0, 2, 1.8);
  g.fillStyle = 'rgba(255,225,190,.28)';
  oval(-6.4, -1, 2, 0.7);
  g.restore();
}
