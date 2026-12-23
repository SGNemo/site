"""Holt die Bilder der Spiele neu, wenn sich dort etwas geändert hat:

    python3 werkzeug/bilder.py <kruemelbruch|ameisen|nichts-tun|suffering> <Ordner des Spiels>

Alles landet unter src/assets/<id>/. Maße und Reihenfolgen stehen in der .json daneben, die Seite liest sie von dort.
Braucht Pillow und numpy, für den Helden und das Dorf außerdem Playwright und `npm ci` im Spiel.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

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


# --- Do Nothing and Still Win ------------------------------------------------------------------------------------------
DIENER = ['diener-1-winzling', 'diener-2-spucker', 'diener-3-brocken', 'diener-4-kracher', 'skelett', 'pilz', 'geist', 'golem', 'feuerteufel', 'bombenschleim', 'irrlicht', 'mix-drache']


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


def nichts_tun(spiel):
    stil, ziel = spiel / 'stil', ASSETS / 'nichts-tun'
    fuesse = json.load(open(stil / 'uebersicht.json'))

    kessel = godot_bilder(stil / 'figuren/kessel')
    stufen = ['glimmt', 'brodelt', 'kocht', 'glueht']
    b, h = (int(v * 0.72) for v in kessel['glimmt'][0].size)
    o = Image.new('RGBA', (b * 8, h * len(stufen)))
    for r, stufe in enumerate(stufen):
        for i, q in enumerate(verteilt(kessel[stufe], 8)):
            o.paste(q.resize((b, h), MITTEL), (i * b, r * h))
    o.save(ziel / 'kessel.webp', quality=82)
    schreibe('nichts-tun/kessel.json', {'zelle': [b, h], 'bilder': 8, 'stufen': len(stufen)})

    # Je Art eine Zeile: 7 laufen, 1 erschrocken
    b, h, unten = 168, 150, 10
    o = Image.new('RGBA', (b * 8, h * len(DIENER)))
    for r, name in enumerate(DIENER):
        a = godot_bilder(stil / f'figuren/{name}')
        fx, fy = fuesse[f'figuren/{name}']['fuss']
        q = {'mix-drache': 0.45, 'golem': 0.62, 'diener-3-brocken': 0.62}.get(name, 0.72)
        for i, f in enumerate(verteilt(a['laufen'], 7) + [a['getroffen'][len(a['getroffen']) // 2]]):
            f = f.resize((int(f.width * q), int(f.height * q)), MITTEL)
            zelle = Image.new('RGBA', (b, h))
            zelle.paste(f, (int(b / 2 - fx * q), int(h - unten - fy * q)))
            o.paste(zelle, (i * b, r * h))
    o.save(ziel / 'diener.webp', quality=80)
    schreibe('nichts-tun/diener.json', {'zelle': [b, h], 'fuss': h - unten, 'laufen': 7, 'arten': len(DIENER)})

    wiese(stil / 'landschaft').save(ziel / 'wiese.webp', quality=78)
    kessel['kocht'][0].resize((190, 176), MITTEL).save(ASSETS / 'home/nichts-tun.png')


def wiese(ordner, W=1920, H=1080):
    zufall = np.random.default_rng(3)

    def rauschen(g):
        a = zufall.random((H // g + 3, W // g + 3)).astype('float32')
        return np.asarray(Image.fromarray(a).resize((W + 2 * g, H + 2 * g), MITTEL))[g:g + H, g:g + W]

    n = sum(rauschen(g) * v for g, v in ((330, 0.5), (150, 0.3), (60, 0.2)))
    b = rauschen(120)[..., None]
    farbe = (1 - b) * np.array([0.23, 0.42, 0.36]) + b * np.array([0.29, 0.52, 0.42])
    weg = np.clip((n - 0.54) / 0.012, 0, 1)[..., None]
    farbe = farbe * (1 - weg) + np.array([0.50, 0.44, 0.40]) * weg
    farbe *= 1 - 0.25 * np.exp(-((n - 0.545) / 0.008) ** 2)[..., None]
    farbe *= 0.72 + 0.4 * np.arange(H)[:, None, None] / H
    o = Image.fromarray((np.clip(farbe, 0, 1) * 255).astype('uint8')).convert('RGBA')
    d = ImageDraw.Draw(o)
    for _ in range(260):
        x, y = int(zufall.integers(0, W)), int(zufall.integers(0, H))
        if n[y, x] < 0.53:
            for e in (-1, 0, 1):
                d.line((x + e * 4, y, x + e * 7, y - 11), fill=(26, 44, 40, 255), width=3)
    dinge = [('baum-1', 90, 430, 1.7), ('baum-2', 1800, 400, 1.8), ('baum-1', 1560, 250, 1.2), ('baum-2', 330, 230, 1.2), ('grab-1', 250, 640, 1.4), ('grab-2', 390, 560, 1.3),
             ('grab-1', 1500, 590, 1.4), ('grab-2', 1650, 700, 1.5), ('zaun', 1330, 330, 1.1), ('zaun', 1180, 330, 1.1), ('zaun', 560, 330, 1.1), ('stein', 1780, 900, 1.5),
             ('stein', 150, 930, 1.5), ('busch', 460, 900, 1.7), ('busch', 1420, 950, 1.7), ('knochen', 1210, 900, 1.2), ('knochen', 600, 730, 1), ('busch', 1720, 520, 1.3)]
    for name, x, y, s in sorted(dinge, key=lambda q: q[2]):
        im = Image.open(ordner / f'{name}.png').convert('RGBA')
        im = im.resize((int(im.width * s), int(im.height * s)), MITTEL)
        o.alpha_composite(im, (max(0, int(x - im.width / 2)), max(0, y - im.height)))
    return o.convert('RGB')


# --- End my suffering --------------------------------------------------------------------------------------------------
# Name im Atlas, Füße x und y, Größe, gespiegelt
WALD = [('tanne2', 90, 440, .8, 0), ('baum1', 300, 455, .8, 1), ('tanne0', 560, 430, .75, 0), ('baum3', 760, 450, .75, 0), ('tanne1', 930, 425, .8, 1), ('baum0', 1190, 455, .75, 0),
        ('tanne2', 1420, 430, .8, 1), ('baum1', 1640, 455, .85, 0), ('tanne0', 1850, 440, .85, 1), ('baum2', 40, 700, 1.05, 1), ('baum0', 1890, 690, 1.02, 0), ('zaun0', 860, 560, 1, 0),
        ('zaun1', 1010, 565, 1, 0), ('grab0', 330, 590, 1, 0), ('grab1', 445, 620, 1.05, 0), ('grab2', 560, 585, 1, 1), ('stein0', 640, 740, 1.1, 0), ('feuerstelle', 1200, 800, 1.25, 0),
        ('karren', 1330, 640, 1.35, 0), ('gras0', 300, 820, 1.3, 0), ('gras2', 930, 850, 1.2, 0), ('farn0', 1690, 850, 1.3, 0), ('pilze0', 1010, 960, 1.1, 0), ('farn1', 480, 960, 1.4, 0),
        ('strauch0', 1830, 1010, 1.7, 1), ('strauch1', 70, 1010, 1.7, 0), ('gras1', 1480, 980, 1.5, 0), ('stein1', 700, 930, 1.3, 0), ('riese_r0', 790, 690, 1.15, 0),
        ('scheuche_r0', 1010, 590, 1.05, 1), ('ratte1_r0', 560, 850, 1.25, 0), ('gloeckner_r0', 1740, 760, 1.25, 1), ('kroete_r0', 860, 1010, 1.35, 0), ('ratte2_r0', 1600, 990, 1.2, 1),
        ('wolf_r0', 250, 730, 1.15, 0), ('priesterin_r0', 1045, 800, 1.2, 0), ('egel_r0', 1290, 960, 1.15, 1)]
# Augenpaare im Dunkeln: Ort, Abstand, Farbe
AUGEN = [[800, 505, 13, '#ffd45a'], [998, 478, 9, '#ff7a3a'], [575, 760, 9, '#ff5a4a'], [1690, 610, 14, '#ffd45a'], [905, 915, 24, '#8dffb0'],
         [335, 668, 8, '#ffd45a'], [180, 330, 12, '#ff5a4a'], [1570, 898, 9, '#ff5a4a'], [1505, 300, 10, '#8dffb0'], [640, 300, 8, '#ffd45a']]
# Wer im Einstieg durchläuft, und ob er im Spiel nach rechts schaut
GESTALTEN = [('wolf', True), ('ratte1', False), ('irrlicht', True), ('moorkroete', False), ('priesterin', True), ('knecht', True)]


def suffering(spiel):
    import licht
    licht.lade_spiel(spiel)
    ziel = ASSETS / 'suffering'
    dunkel, hell = licht.bau(WALD)
    for name, m in (('dunkel', np.clip(dunkel * 1.12, 0, 1)), ('hell', hell)):
        Image.fromarray((m * 255).astype('uint8')).save(ziel / f'{name}.webp', quality=72)
    schreibe('suffering/szene.json', {'groesse': [1920, 1080], 'boden': 790, 'feuer': [1212, 775], 'held': [1465, 860], 'augen': AUGEN})

    b, h, unten = 190, 170, 12
    warm = np.array([1.12, 0.98, 0.80])
    o = Image.new('RGBA', (b * 4, h * len(GESTALTEN)))
    for r, (name, _) in enumerate(GESTALTEN):
        for i, bild in enumerate(('r0', 'r2', 'r4', 'r7')):
            _, li, umriss, (ax, ay) = licht.sprite(f'{name}_{bild}')
            f = Image.fromarray((np.dstack([np.clip(li * warm, 0, 1), umriss]) * 255).astype('uint8'), 'RGBA')
            q = min(1, (h - unten - 2) / ay, (b - 6) / f.width)
            f = f.resize((int(f.width * q), int(f.height * q)), FEIN)
            o.paste(f, (int(max(0, min(b - f.width, b / 2 - ax * q)) + i * b), int(h - unten - ay * q) + r * h))
    o.save(ziel / 'figuren.webp', quality=80)
    schreibe('suffering/figuren.json', {'zelle': [b, h], 'fuss': h - unten, 'bilder': 4, 'arten': [{'name': n, 'rechts': s} for n, s in GESTALTEN]})

    roh = ziel / 'held.png'
    subprocess.run(['node', str(HIER / 'held.mjs'), str(spiel), str(roh)], check=True)
    held = Image.open(roh).convert('RGBA')
    held.save(ziel / 'held.webp', quality=82)
    roh.unlink()
    schreibe('suffering/held.json', {'zelle': [480, 480], 'fuss': [272, 456], 'bilder': 16, 'spalten': 4})
    eins = held.crop((0, 0, 480, 480))
    eins = eins.crop(eins.getbbox())
    eins.thumbnail((400, 300), FEIN)
    eins.save(ASSETS / 'home/suffering.png')


if __name__ == '__main__':
    spiele = {'kruemelbruch': kruemelbruch, 'ameisen': ameisen, 'nichts-tun': nichts_tun, 'suffering': suffering}
    if len(sys.argv) != 3 or sys.argv[1] not in spiele:
        sys.exit(__doc__)
    spiele[sys.argv[1]](Path(sys.argv[2]).resolve())
