"""Holt die Bilder der Spiele neu, wenn sich dort etwas geändert hat:

    python3 werkzeug/bilder.py <kruemelbruch|ameisen|nichts-tun|suffering|kiosk|walzwerk> <Ordner des Spiels>

Alles landet unter src/assets/<id>/. Maße und Reihenfolgen stehen in der .json daneben, die Seite liest sie von dort.
Braucht Pillow und numpy. nichts-tun (Brew Another Day) startet dazu Godot unter xvfb-run, das Spiel muss einmal importiert sein.
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HIER = Path(__file__).parent
ASSETS = HIER.parent / 'src/assets'
MITTEL, FEIN = Image.Resampling.BICUBIC, Image.Resampling.LANCZOS


def schreibe(ziel, daten):
    (ASSETS / ziel).write_text(json.dumps(daten, ensure_ascii=False, indent=1) + '\n')


def verteilt(bilder, n):
    return [bilder[i * len(bilder) // n] for i in range(n)]


# --- Krümelbruch -------------------------------------------------------------------------------------------------------
ARTEN = ['krumel', 'krumel_bohrer', 'krumel_flitzer', 'krumel_glut', 'krumel_pilz', 'krumel_frost']


def kruemelbruch(spiel):
    blatt = json.load(open(spiel / 'assets/sprites.json'))['sprites']
    ziel = ASSETS / 'kruemelbruch'

    def streifen(name):
        return Image.open(spiel / f'assets/sprites/{name}.png').convert('RGBA'), blatt[name]['frameW'], blatt[name]['animations']

    # Je Art eine Zeile: 6 graben, 6 laufen, 2 jubeln
    o = Image.new('RGBA', (14 * 16, len(ARTEN) * 16))
    for r, art in enumerate(ARTEN):
        im, b, a = streifen(art)
        for i, f in enumerate(verteilt(a['mine']['frames'], 6) + verteilt(a['walk']['frames'], 6) + a['cheer']['frames'][:2]):
            o.paste(im.crop((f * b, 0, f * b + 16, 16)), (i * 16, r * 16))
    o.save(ziel / 'krumel.png', optimize=True)
    schreibe('kruemelbruch/krumel.json', {'arten': len(ARTEN)})

    # 14 Gras, je 16 Erde, Lehm und Stein, dann je Erz 12 (arm, normal, reich)
    im, b, a = streifen('block')
    nummern = a['grass']['frames'][:14] + [f for n in ('dirt', 'loam', 'stone') for f in a[n]['frames'][:16]]
    nummern += [f for n in ('coal', 'copper', 'iron', 'crystal', 'gold', 'emerald') for s in ('_poor', '', '_rich') for f in a[n + s]['frames'][:4]]
    o = Image.new('RGBA', (len(nummern) * 16, 16))
    for i, f in enumerate(nummern):
        o.paste(im.crop((f * b, 0, f * b + 16, 16)), (i * 16, 0))
    o.save(ziel / 'block.png', optimize=True)

    # 10 Kugeln, danach 6 Nägel, je Feld 8 breit
    kugel, nagel = streifen('ball')[0], streifen('peg')[0]
    o = Image.new('RGBA', (16 * 8, 8))
    for i, f in enumerate([0, 6, 12, 18, 43, 46, 49, 52, 55, 58]):
        o.paste(kugel.crop((f * 8, 0, f * 8 + 8, 8)), (i * 8, 0))
    for i in range(6):
        o.paste(nagel.crop((i * 6, 0, i * 6 + 6, 6)), ((10 + i) * 8, 0))
    o.save(ziel / 'kugeln.png', optimize=True)
    print('Das Dorf (welt.webp, welt.json) kommt aus werkzeug/dorf.mjs.')


# --- Ameisensimulator --------------------------------------------------------------------------------------------------
def ameisen(spiel):
    sand = Image.open(spiel / 'Unreal/AntsEverywhere/Rohdaten/Texturen/SandDetail_Albedo.jpg').convert('RGB')
    sand.resize((512, 512)).save(ASSETS / 'ameisen/sand.jpg', quality=80)


# --- Brew Another Day --------------------------------------------------------------------------------------------------
# Keine `mix-*`: Die Mischungen sollen Spieler selbst entdecken.
DIENER = ['diener-1-winzling', 'diener-2-spucker', 'diener-3-brocken', 'diener-4-kracher', 'skelett', 'pilz', 'geist', 'golem', 'feuerteufel', 'bombenschleim', 'suppenhuhn', 'trommelhase']

# Was vor der fotografierten Landschaft steht: Ding, Fuß (x, y), Größe
BAUTEN = [('schloss', 330, 610, 1.6), ('kapelle', 1600, 560, 1.6), ('baum-1', 1300, 480, 1.3), ('baum-2', 640, 500, 1.2), ('kuerbis-1', 560, 700, 1.1), ('kuerbis-2', 1370, 660, 1.1),
          ('scheuche', 1790, 800, 1.7), ('grab-1', 150, 800, 1.5), ('grab-3', 1540, 770, 1.4), ('baum-1', 90, 960, 1.9), ('kuerbis-1', 1700, 960, 1.4), ('stumpf', 400, 940, 1.3)]


def godot_bilder(pfad):
    """Alle Animationen einer SpriteFrames-Datei (.tres mit gleichnamiger .png) als Bilder."""
    text = pfad.with_suffix('.tres').read_text()
    im = Image.open(pfad.with_suffix('.png')).convert('RGBA')
    teile = {}
    for m in re.finditer(r'\[sub_resource type="AtlasTexture" id="([^"]+)"\](.*?)(?=\n\[)', text, re.S):
        def rechteck(name):
            t = re.search(name + r' = Rect2\(([^)]*)\)', m[2])
            return [int(float(v)) for v in t[1].split(',')] if t else [0, 0, 0, 0]
        x, y, b, h = rechteck('region')
        links, oben, mehr_b, mehr_h = rechteck('margin')
        bild = Image.new('RGBA', (b + mehr_b, h + mehr_h))
        bild.paste(im.crop((x, y, x + b, y + h)), (links, oben))
        teile[m[1]] = bild
    alle = {}
    for block in re.split(r'\}, \{\s*"frames"', text[text.index('animations = ['):]):
        name = re.search(r'"name": &"([^"]+)"', block)
        if name:
            alle[name[1]] = [teile[i] for i in re.findall(r'SubResource\("([^"]+)"\)', block)]
    return alle


def topf(blatt, teile, stufe, takt):
    """Der Kessel aus seinen Einzelteilen, so zusammengesetzt wie in scripts/kessel.gd. Vier Pixel sind dort ein Maß, y zeigt nach oben."""
    B, H, X, Y = 400, 480, 200, 288
    o = Image.new('RGBA', (B, H))

    def teil(name, x=0.0, y=0.0, sx=1.0, sy=1.0, spiegel=False):
        l, u, b, h, px, py = teile[name]
        im = blatt.crop((l, u, l + b, u + h)).resize((int(b * sx), int(h * sy)), MITTEL)
        if spiegel:
            im, px = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT), b - px
        lage = Image.new('RGBA', (B, H))
        lage.paste(im, (round(X + x * 4 - px * sx), round(Y - y * 4 - py * sy)))
        o.alpha_composite(lage)

    d = ImageDraw.Draw(o)
    for farbe, dick in (('#f6ebd2', 24), ('#1a1218', 14)):
        for s in (-1, 1):
            d.line((X + s * 40, Y + 10, X + s * 50, Y + 152), fill=farbe, width=dick)
            arm = [(X + s * 126, Y - 70), (X + s * 172, Y - 34), (X + s * 134, Y + 4)]
            d.line(arm, fill=farbe, width=dick, joint='curve')
    for s in (-1, 1):
        teil('schuh', s * 14, -41, 1.3, 1.3, s < 0)
    teil('saum')
    teil(f'sud{stufe}{takt}')
    teil('bauch')
    if f'tropf{stufe}' in teile:
        teil(f'tropf{stufe}')
    for s in (-1, 1):
        teil('griff', s * 32.5, 24.5)
        teil('backe', s * 21, 8, 1.4, 1.4)
        teil('auge', s * 9 + 2, 17.5)
        teil('pupille', s * 9 + 4, 16.5)
        teil('faust', s * 31, 0, 1.15, 1.15, s > 0)
    teil(f'mund{stufe}', 2, 3.5)
    teil('nase', 3, 9)
    return o


def nichts_tun(spiel):
    stil, ziel = spiel / 'stil', ASSETS / 'nichts-tun'
    fuesse = json.load(open(stil / 'uebersicht.json'))

    blatt = Image.open(stil / 'kessel/kessel.png').convert('RGBA')
    teile = json.load(open(stil / 'kessel/teile.json'))['kessel']['teile']
    b, h = 400, 480
    o = Image.new('RGBA', (b * 6, h * 4))
    for r in range(4):
        for i in range(6):
            o.paste(topf(blatt, teile, r, i), (i * b, r * h))
    o.save(ziel / 'kessel.webp', quality=82)
    schreibe('nichts-tun/kessel.json', {'zelle': [b, h], 'bilder': 6, 'stufen': 4, 'mund': 105, 'fuss': 456})
    topf(blatt, teile, 2, 1).resize((200, 240), FEIN).save(ASSETS / 'home/nichts-tun.png')

    # Je Art eine Zeile: 7 laufen, 1 erschrocken
    b, h, unten = 168, 166, 26
    o = Image.new('RGBA', (b * 8, h * len(DIENER)))
    for r, name in enumerate(DIENER):
        a = godot_bilder(stil / f'figuren/{name}')
        fx, fy = fuesse[f'figuren/{name}']['fuss']
        q = {'golem': 0.62, 'diener-3-brocken': 0.62}.get(name, 0.72)
        for i, f in enumerate(verteilt(a['laufen'], 7) + [a['getroffen'][len(a['getroffen']) // 2]]):
            f = f.resize((int(f.width * q), int(f.height * q)), MITTEL)
            zelle = Image.new('RGBA', (b, h))
            zelle.paste(f, (int(b / 2 - fx * q), int(h - unten - fy * q)))
            o.paste(zelle, (i * b, r * h))
    o.save(ziel / 'diener.webp', quality=80)
    schreibe('nichts-tun/diener.json', {'zelle': [b, h], 'fuss': h - unten, 'laufen': 7, 'arten': len(DIENER)})

    # Die Landschaft fotografiert das Spiel selbst. Ausgeführt wird dafür nur, was ohnehin im Spiel steckt, dazu wiese.gd.
    foto = Path(tempfile.mkdtemp()) / 'wiese.png'
    subprocess.run(['xvfb-run', '-a', '-s', '-screen 0 1920x1080x24', 'godot', '--path', spiel, '--audio-driver', 'Dummy', '--resolution', '1920x1080', '--fixed-fps', '30',
                    '--script', HIER / 'wiese.gd', '--', 'auto=klug', 'seed=7', 'lang=de', 'akt=0,1', 'film=0', 'zufall=1', f'ziel={foto}'], check=True)
    wiese = Image.open(foto).convert('RGBA')
    blatt = Image.open(stil / 'kulissen/friedhof.png').convert('RGBA')
    lage = (spiel / 'scripts/kulissen_teile.gd').read_text()
    lage = lage[lage.index('"friedhof": {'):]
    for name, x, y, q in BAUTEN:
        l, u, b, h, _, unten = [int(v) for v in re.search(rf'"{name}": \[([^\]]*)', lage)[1].split(',')]
        im = blatt.crop((l, u, l + b, u + h)).resize((int(b * q), int(h * q)), FEIN)
        wiese.alpha_composite(im, (int(x - im.width / 2), int(y + unten * q - im.height)))
    wiese.convert('RGB').save(ziel / 'wiese.webp', quality=80)


# --- End my suffering --------------------------------------------------------------------------------------------------
# Wer im Einstieg durchläuft. Im Spiel schauen alle nach links.
GESTALTEN = ['lebmann', 'musikanten', 'riese', 'wachhund', 'gummi', 'nussknacker']
# Die Bosse im Titelbild: Augen, Umkreis und Farbe ihres Scheins. Nur bei einem neuen Titelbild anpassen.
BOSSE = [[1035, 262, 190, '255,205,70'], [1335, 190, 260, '190,225,255'], [1610, 215, 200, '255,60,80'], [1778, 330, 140, '80,255,150']]


def suffering(spiel):
    """Das Titelbild des Spiels in drei Ebenen, wie dort zerlegt (tools/art/titel/ebenen.py), und die Gegner aus gegner.json."""
    bilder, ziel = spiel / 'assets', ASSETS / 'suffering'
    ganz = Image.open(bilder / 'p_titelbild.webp').convert('RGB')
    vorn, bosse, _ = Image.open(bilder / 'titel_m.webp').convert('RGB').split()
    weg = vorn.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4))
    Image.composite(Image.open(bilder / 'titel_h.webp').convert('RGB').resize(ganz.size, MITTEL), ganz, weg).save(ziel / 'hinten.webp', quality=78)
    for name, maske in (('bosse', bosse), ('vorn', vorn)):
        o = ganz.convert('RGBA')
        o.putalpha(maske)
        o.save(ziel / f'{name}.webp', quality=80)
    schreibe('suffering/szene.json', {'groesse': ganz.size, 'krone': [1139, 500], 'mitte': 1240, 'boden': 900, 'bosse': BOSSE})

    gegner = json.load(open(bilder / 'gegner.json'))
    b, h, unten, zahl = 200, 286, 34, 8
    o = Image.new('RGBA', (b * zahl, h * len(GESTALTEN)))
    for r, name in enumerate(GESTALTEN):
        blatt = Image.open(bilder / f'geg_{name}_c.webp').convert('RGBA')
        g = gegner[name]
        q = 0.64 / g['a']
        for i, (x, y, fb, fh, ax, ay) in enumerate(verteilt([v for k, v in g['f'].items() if re.fullmatch(r'g\d+', k)], zahl)):
            f = blatt.crop((x, y, x + fb, y + fh)).resize((int(fb * q), int(fh * q)), FEIN)
            hell = np.asarray(f).astype('float32')
            hell[..., :3] = np.clip(hell[..., :3] * [1.45, 1.32, 1.2], 0, 255)
            zelle = Image.new('RGBA', (b, h))
            zelle.paste(Image.fromarray(hell.astype('uint8')), (int(b / 2 - ax * q), int(h - unten - ay * q)))
            o.paste(zelle, (i * b, r * h))
    o.save(ziel / 'figuren.webp', quality=82)
    schreibe('suffering/figuren.json', {'zelle': [b, h], 'fuss': h - unten, 'bilder': zahl, 'arten': len(GESTALTEN)})
    held = Image.open(bilder / 'p_heldkarte.webp').convert('RGBA')
    held.thumbnail((400, 300), FEIN)
    held.save(ASSETS / 'home/suffering.png')


# --- Nur kurz zum Kiosk ------------------------------------------------------------------------------------------------
def kiosk(spiel):
    bilder, ziel = spiel / 'bild', ASSETS / 'kiosk'

    def lies(name):
        return Image.open(bilder / f'{name}.png').convert('RGBA')

    typ = lies('typ')
    typ.crop((0, 0, typ.width, typ.height // 2)).resize((typ.width * 3 // 4, typ.height * 3 // 8), FEIN).save(ziel / 'typ.webp', quality=88)
    lies('kiosk').save(ziel / 'kiosk.webp', quality=88)
    lies('laterne').save(ziel / 'laterne.webp', quality=88)

    # Zombies und Bäume sind im Spiel Lichtkarten: Rot und Grün sagen, wohin die Fläche schaut, Blau ist das Auge. Hier werden daraus
    # fertige Farben, einmal im Mondlicht und einmal angestrahlt (Formel aus shader/zombie.gdshader).
    def licht(im, grund, schein, staerke):
        a = np.asarray(im).astype('float32') / 255
        n = (a[..., :2] - 0.5) * 2
        r = np.clip((n ** 2).sum(-1), 0, 1)
        seite = np.clip(-n[..., 1] * 0.9 - n[..., 0] * 0.45, 0, 1)
        f = np.array(grund) + (r * (seite * 0.85 + 0.15))[..., None] * np.array(schein) * staerke
        return a, np.clip(f, 0, 1)

    def fertig(a, f):
        return Image.fromarray((np.dstack([f, a[..., 3]]) * 255).astype('uint8'))

    blatt = lies('zombies')
    z = blatt.width // 8
    arten = [0, 1, 2, 3, 4]  # Zeile 4 ist der Riese mit roten Augen
    o = Image.new('RGBA', (blatt.width, z * len(arten) * 2))
    for r, art in enumerate(arten):
        reihe = blatt.crop((0, art * z, blatt.width, art * z + z))
        for k, (grund, schein, staerke) in enumerate([((0.034, 0.042, 0.105), (0.18, 0.25, 0.48), 1), ((0.13, 0.10, 0.22), (0.95, 0.72, 1), 1)]):
            a, f = licht(reihe, grund, schein, staerke)
            auge = np.array((1.0, 0.25, 0.15) if art == 4 else (1.0, 0.86, 0.35))
            f = f * (1 - a[..., 2:3]) + auge * a[..., 2:3]
            o.paste(fertig(a, f), (0, (k * len(arten) + r) * z))
    o.save(ziel / 'zombies.webp', quality=86)
    schreibe('kiosk/zombies.json', {'zelle': z, 'bilder': 8, 'arten': len(arten)})
    fertig(*licht(lies('baeume'), (0.03, 0.09, 0.13), (0.10, 0.36, 0.34), 1)).save(ziel / 'baeume.webp', quality=86)
    typ.crop((0, 0, 256, 256)).save(ASSETS / 'home/kiosk.png')


# --- Walzwerk ----------------------------------------------------------------------------------------------------------
WALZEN = [('glut', 'hintergrund-frei'), ('juwelen', 'hintergrund'), ('wildwuchs', 'hintergrund')]


def walzwerk(spiel):
    """Drei Welten, je eine Walze: Hintergrund, Figur und die acht Zeichen."""
    ziel = ASSETS / 'walzwerk'
    zeichen = Image.new('RGBA', (8 * 160, 3 * 160))
    for r, (welt, hinten) in enumerate(WALZEN):
        bilder = spiel / 'src/skins' / welt / 'img'
        Image.open(bilder / f'{hinten}.webp').convert('RGB').resize((1100, 1100), FEIN).save(ziel / f'{welt}.webp', quality=76)
        blatt = Image.open(bilder / 'symbols.webp').convert('RGBA')
        z = blatt.width // 8
        zeichen.paste(blatt.crop((0, 0, 8 * z, z)).resize((8 * 160, 160), FEIN), (0, r * 160))
        figur = Image.open(bilder / 'figur.webp').convert('RGBA')
        if welt == 'wildwuchs':  # in Teilen gemalt, die Lage steht daneben
            lage = json.load(open(bilder / 'figur.json'))
            figur = Image.new('RGBA', (1000, 1440))
            for teil in ('arm-l', 'figur', 'arm-r', 'mund-auf'):
                l, u, re_, un = lage[teil]
                figur.alpha_composite(Image.open(bilder / f'{teil}.webp').convert('RGBA').resize((re_ - l, un - u), FEIN), (l, u))
            d = ImageDraw.Draw(figur)
            for x, y in AUGEN:
                d.ellipse((x - 26, y - 30, x + 26, y + 30), fill='#17101f')
                d.ellipse((x + 2, y - 20, x + 16, y - 6), fill='white')
            figur = figur.crop(figur.getbbox())
        figur.resize((int(figur.width * 900 / figur.height), 900), FEIN).save(ziel / f'{welt}-figur.webp', quality=82)
    zeichen.save(ziel / 'zeichen.webp', quality=84)
    Image.open(spiel / 'src/skins/glut/img/button.webp').convert('RGBA').save(ASSETS / 'home/walzwerk.png')


# Mitte der Pupillen im Bild des Chamäleons
AUGEN = [(330, 480), (560, 480)]


if __name__ == '__main__':
    spiele = {'kruemelbruch': kruemelbruch, 'ameisen': ameisen, 'nichts-tun': nichts_tun, 'suffering': suffering, 'kiosk': kiosk, 'walzwerk': walzwerk}
    if len(sys.argv) != 3 or sys.argv[1] not in spiele:
        sys.exit(__doc__)
    spiele[sys.argv[1]](Path(sys.argv[2]).resolve())
