/**
 * Alle Projekte der Hauptseite, in der Reihenfolge der Seite. Ein neues Projekt ist ein Eintrag hier plus
 * `src/projekte/<id>.astro` (Aussehen und Inhalt) und das Bild `src/assets/home/<id>` für den Einstieg. Leiste und Einstieg entstehen
 * daraus von selbst. Eine eigene bewegte Welt im Einstieg (src/welten.ts) und eine eigene Verwandlung (src/formen.ts) kann es dazu geben.
 */
interface Basis {
  /** Anker in der Adresse und Name der Datei in src/projekte/. */
  id: string;
  name: string;
  /** Kurzform für die Leiste, höchstens 10 Zeichen, damit sie auf dem Handy passt. */
  kurz: string;
  satz: string;
}
export interface Teaser extends Basis {
  typ: 'teaser';
}
export interface Voll extends Basis {
  typ: 'voll';
  /** Was es ist, ein Wort (steht im Einstieg). */
  art: string;
  /** Der erste Link ist der Hauptknopf. */
  links: [Link, ...Link[]];
}
export interface Link {
  text: string;
  href: string;
  /** Öffnet in einem neuen Tab. */
  neuerTab?: true;
}
export type Projekt = Teaser | Voll;

export const projekte: Projekt[] = [
  {
    id: 'nemo',
    typ: 'voll',
    name: 'Nemo',
    kurz: 'Nemo',
    art: 'Planer',
    satz: 'Eine ruhige App für das, was im Alltag anfällt. Sie zeigt dir, was jetzt dran ist. Der Rest wartet.',
    // Adresse der App nie ändern: Die Daten der Nutzer hängen im Browser an ihr.
    links: [
      { text: 'Im Browser öffnen', href: 'https://app.nemo-adhd-helper.online', neuerTab: true },
      { text: 'Für Windows und Android', href: 'https://nemo.nemo-adhd-helper.online/install' },
    ],
  },
  {
    id: 'kruemelbruch',
    typ: 'voll',
    name: 'Krümelbruch',
    kurz: 'Krümel',
    art: 'Spiel',
    satz: 'Ein gemütliches Idle-Spiel unter dem Dorf.',
    // Auch hier hängt der Spielstand an der Adresse.
    links: [
      { text: 'Spiel starten', href: 'https://kruemelbruch.nemo-adhd-helper.workers.dev/', neuerTab: true },
      { text: 'Für Windows laden', href: 'https://github.com/SGNemo/game.exe/releases/tag/desktop-develop' },
    ],
  },
  {
    id: 'suffering',
    typ: 'voll',
    name: 'End My Suffering',
    kurz: 'Suffering',
    art: 'Spiel',
    satz: 'Vier von ihnen warten schon auf dich.',
    // Zeigt immer auf die neueste Fassung.
    links: [{ text: 'Für Windows laden', href: 'https://github.com/SGNemo/end-my-suffering/releases/latest/download/End-My-Suffering.exe' }],
  },
  {
    id: 'reaktor',
    typ: 'voll',
    name: 'Reaktor',
    kurz: 'Reaktor',
    art: 'Spiel',
    satz: 'Die ganze Stadt ist dunkel. Noch.',
    // Der Spielstand hängt an der Adresse.
    links: [{ text: 'Spiel starten', href: 'https://sgnemo.github.io/reaktor/', neuerTab: true }],
  },
  {
    id: 'ameisen',
    typ: 'teaser',
    name: 'Ameisensimulator',
    kurz: 'Ameisen',
    satz: 'Unter der Erde wird schon gegraben.',
  },
  {
    id: 'nichts-tun',
    typ: 'teaser',
    name: 'Brew Another Day',
    kurz: 'Brew',
    satz: '„Ich warte. Aber nicht umrühren!“',
  },
  {
    id: 'kiosk',
    typ: 'teaser',
    name: 'Nur kurz zum Kiosk',
    kurz: 'Kiosk',
    satz: 'Kopfhörer auf, Blick aufs Handy. Was soll schon passieren?',
  },
  {
    id: 'walzwerk',
    typ: 'teaser',
    name: 'Walzwerk',
    kurz: 'Walzwerk',
    satz: 'Der Ofen glüht schon, die Walzen laufen warm.',
  },
  {
    id: 'geheim',
    typ: 'teaser',
    name: 'Streng geheim',
    kurz: 'Geheim',
    satz: 'Nein, auch keinen Tipp.',
  },
];
