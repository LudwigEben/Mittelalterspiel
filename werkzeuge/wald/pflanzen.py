"""Unterwuchs der Etappe E3: ein Bild mit Feldern für Büsche, Farn, Wiesenblumen, Frühblüher, Pilze und Gras.

Obere Hälfte, zwei Felder 512 × 512: Hasel (aus einem belaubten Zweig), Holunder (aus einem gefiederten Blatt,
mit gezeichneten Blütenschirmen). Untere Hälfte, acht Felder 256 × 256 (zeilenweise von links oben):
Farn, kahler Strauch, Wiesenblumen (gezeichnet), Ziest; Buschwindröschen (gezeichnet, von oben), Pilze
(gezeichnet), Löwenzahn, Grasbüschel (gezeichnet). Wird von baue.py aufgerufen.
"""
import math, os, random
from PIL import Image, ImageDraw
import numpy as np


def faecher(zweig, n, seed, kante, fuss=(0.5, 1.0), winkel=70, groesse=(0.55, 0.75), ziel_fuss=(0.5, 0.97)):
    """Strauchform: gedrehte Kopien eines Zweigs, alle vom selben Fußpunkt unten in der Mitte aus."""
    rnd = random.Random(seed)
    feld = Image.new('RGBA', (kante, kante), (0, 0, 0, 0))
    for i in range(n):
        s = rnd.uniform(*groesse)
        k = int(kante * s)
        z = zweig.resize((k, int(k * zweig.size[1] / zweig.size[0])), Image.LANCZOS)
        if rnd.random() < 0.5:
            z = z.transpose(Image.FLIP_LEFT_RIGHT); fx = 1 - fuss[0]
        else:
            fx = fuss[0]
        w = -winkel + 2 * winkel * (i + rnd.random() * 0.8) / n
        # um den Fußpunkt drehen: Zweig so auf ein großes Feld setzen, dass der Fuß in dessen Mitte liegt
        g = 2 * max(z.size) + 4
        gross = Image.new('RGBA', (g, g), (0, 0, 0, 0))
        gross.paste(z, (int(g / 2 - fx * z.size[0]), int(g / 2 - fuss[1] * z.size[1])))
        gross = gross.rotate(w, resample=Image.BICUBIC)
        ort = (int(ziel_fuss[0] * kante - g / 2 + rnd.uniform(-0.03, 0.03) * kante), int(ziel_fuss[1] * kante - g / 2))
        ebene = Image.new('RGBA', (kante, kante), (0, 0, 0, 0))
        ebene.paste(gross, ort)
        feld = Image.alpha_composite(feld, ebene)
    return feld


def zeichne(kante, fn, f=3):
    bild = Image.new('RGBA', (kante * f, kante * f), (0, 0, 0, 0))
    fn(ImageDraw.Draw(bild), kante * f)
    return bild.resize((kante, kante), Image.LANCZOS)


def halm(z, rnd, x, y, hoehe, neig, farbe, breite, teile=7):
    """Gebogener Halm vom Fuß (x, y) nach oben; liefert die Spitze."""
    px, py, w = x, y, -math.pi / 2 + neig * 0.3
    for i in range(teile):
        w += neig * 0.7 / teile
        nx, ny = px + math.cos(w) * hoehe / teile, py + math.sin(w) * hoehe / teile
        z.line([(px, py), (nx, ny)], fill=farbe, width=max(1, int(breite * (1 - 0.6 * i / teile))))
        px, py = nx, ny
    return px, py


def grasbueschel(z, K, seed=21, halme=46, hoch=(0.35, 0.9)):
    rnd = random.Random(seed)
    for _ in range(halme):
        t = rnd.random()
        farbe = (int(70 + 60 * t), int(112 + 50 * t), int(40 + 30 * t), 255)
        halm(z, rnd, K * (0.5 + rnd.uniform(-0.2, 0.2)), K * 0.98, K * rnd.uniform(*hoch), rnd.uniform(-1.2, 1.2), farbe, K * 0.014)


def wiesenblumen(z, K, seed=22):
    rnd = random.Random(seed)
    grasbueschel(z, K, seed + 1, 34, (0.25, 0.6))
    def bluete(x, y, art, r):
        if art == 0:      # Margerite: weiße Strahlen, gelbe Mitte
            for i in range(12):
                w = i * math.pi / 6
                z.line([(x, y), (x + math.cos(w) * r, y + math.sin(w) * r * 0.75)], fill=(244, 244, 236, 255), width=max(2, int(r * 0.3)))
            z.ellipse([x - r * 0.35, y - r * 0.3, x + r * 0.35, y + r * 0.3], fill=(232, 190, 40, 255))
        elif art == 1:    # Hahnenfuß: gelb, fünf Blätter
            for i in range(5):
                w = i * 2 * math.pi / 5 + 0.3
                cx, cy = x + math.cos(w) * r * 0.45, y + math.sin(w) * r * 0.4
                z.ellipse([cx - r * 0.42, cy - r * 0.38, cx + r * 0.42, cy + r * 0.38], fill=(240, 208, 36, 255))
            z.ellipse([x - r * 0.2, y - r * 0.2, x + r * 0.2, y + r * 0.2], fill=(214, 160, 20, 255))
        elif art == 2:    # Glockenblume: blauviolette hängende Glocke
            z.polygon([(x - r * 0.45, y - r * 0.5), (x + r * 0.45, y - r * 0.5), (x + r * 0.62, y + r * 0.6), (x, y + r * 0.42), (x - r * 0.62, y + r * 0.6)], fill=(104, 96, 190, 255))
        else:             # Rotklee: rundes rosarotes Köpfchen
            z.ellipse([x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6], fill=(186, 84, 128, 255))
            z.ellipse([x - r * 0.3, y - r * 0.45, x + r * 0.3, y + r * 0.1], fill=(214, 126, 160, 255))
    for i in range(15):
        art = (0, 1, 0, 2, 1, 3, 0, 1)[i % 8]
        x0 = K * (0.5 + rnd.uniform(-0.22, 0.22))
        sx, sy = halm(z, rnd, x0, K * 0.98, K * rnd.uniform(0.45, 0.88), rnd.uniform(-0.9, 0.9), (86, 122, 50, 255), K * 0.011)
        bluete(sx, sy, art, K * rnd.uniform(0.04, 0.058))


def buschwindroeschen(z, K, seed=23):
    """Von oben gesehen: tief geteilte Blätter und weiße Blüten mit gelber Mitte (liegt als Fläche am Boden)."""
    rnd = random.Random(seed)
    def ort():
        while True:
            x, y = rnd.uniform(0.08, 0.92), rnd.uniform(0.08, 0.92)
            if math.hypot(x - 0.5, y - 0.5) < 0.42:
                return x * K, y * K
    for _ in range(70):
        x, y = ort(); r = K * rnd.uniform(0.035, 0.06); t = rnd.random()
        farbe = (int(48 + 30 * t), int(92 + 36 * t), int(38 + 16 * t), 255)
        w0 = rnd.uniform(0, 6.3)
        for i in range(3):          # drei Blattteile, jeder wieder gespalten
            w = w0 + i * 2.1
            for dw in (-0.3, 0, 0.3):
                z.line([(x, y), (x + math.cos(w + dw) * r, y + math.sin(w + dw) * r)], fill=farbe, width=max(2, int(r * 0.32)))
    for _ in range(26):
        x, y = ort(); r = K * rnd.uniform(0.022, 0.03)
        w0 = rnd.uniform(0, 6.3)
        for i in range(6):
            w = w0 + i * math.pi / 3
            cx, cy = x + math.cos(w) * r * 0.62, y + math.sin(w) * r * 0.62
            z.ellipse([cx - r * 0.5, cy - r * 0.5, cx + r * 0.5, cy + r * 0.5], fill=(246, 244, 238, 255))
        z.ellipse([x - r * 0.3, y - r * 0.3, x + r * 0.3, y + r * 0.3], fill=(226, 196, 70, 255))


def pilze(z, K, seed=24):
    """Drei Röhrlinge von der Seite: heller, bauchiger Stiel und brauner, gewölbter Hut."""
    for x, h, r, braun in ((0.34, 0.5, 0.2, (122, 78, 44)), (0.62, 0.36, 0.15, (138, 90, 50)), (0.5, 0.22, 0.09, (112, 70, 40))):
        fx, fy = K * x, K * 0.97
        hy = fy - K * h
        z.polygon([(fx - K * r * 0.36, fy), (fx + K * r * 0.36, fy), (fx + K * r * 0.2, hy), (fx - K * r * 0.2, hy)], fill=(222, 208, 180, 255))
        z.pieslice([fx - K * r, hy - K * r * 0.8, fx + K * r, hy + K * r * 0.8], 180, 360, fill=braun + (255,))
        z.ellipse([fx - K * r, hy - K * r * 0.14, fx + K * r, hy + K * r * 0.14], fill=(braun[0] - 24, braun[1] - 18, braun[2] - 12, 255))
        z.pieslice([fx - K * r * 0.7, hy - K * r * 0.68, fx + K * r * 0.2, hy + K * r * 0.3], 200, 290, fill=(braun[0] + 26, braun[1] + 22, braun[2] + 16, 255))


def schirme(feld, seed=25, anzahl=9):
    """Holunder: cremeweiße Blütenschirme auf dem Laub."""
    rnd = random.Random(seed)
    K = feld.size[0]
    a = np.asarray(feld)[..., 3]
    z = ImageDraw.Draw(feld)
    gesetzt = 0
    while gesetzt < anzahl:
        x, y = rnd.randrange(int(K * 0.15), int(K * 0.85)), rnd.randrange(int(K * 0.1), int(K * 0.6))
        if a[y, x] < 128:
            continue
        r = K * rnd.uniform(0.045, 0.065)
        for _ in range(46):
            w, d = rnd.uniform(0, 6.3), r * math.sqrt(rnd.random())
            px, py = x + math.cos(w) * d, y + math.sin(w) * d * 0.55
            t = rnd.randint(-10, 8)
            z.ellipse([px - 2.4, py - 2.4, px + 2.4, py + 2.4], fill=(240 + t, 236 + t, 212 + t, 255))
        gesetzt += 1
    return feld


def pflanzen(busch, gras, ziel, fuelle, toene, speichere):
    lies = lambda q, n: Image.open(os.path.join(q, n)).convert('RGBA')
    def schnitt(bild, x0, y0, x1, y1):
        b, h = bild.size
        return bild.crop((int(x0 * b), int(y0 * h), int(x1 * b), int(y1 * h)))
    atlas = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    b05 = lies(busch, 'bush05.png')
    hasel = faecher(toene(schnitt(b05, 0.5, 0.26, 1.0, 0.98), (76, 112, 44), 0.8, 0.9), 16, 31, 512, fuss=(0.5, 1.0), winkel=66, groesse=(0.27, 0.36))
    holunder = schirme(faecher(toene(lies(busch, 'bush01.png'), (64, 104, 42), 0.8, 0.9), 13, 32, 512, fuss=(0.47, 1.0), winkel=64, groesse=(0.36, 0.5)))
    atlas.paste(fuelle(hasel), (0, 0)); atlas.paste(fuelle(holunder), (512, 0))
    farn = faecher(toene(schnitt(lies(busch, 'fern.png'), 0.0, 0.0, 0.5, 1.0), (62, 104, 44), 0.7, 0.9), 9, 33, 256, fuss=(0.5, 0.98), winkel=78, groesse=(0.32, 0.46))
    kahl = toene(schnitt(b05, 0.0, 0.0, 0.5, 1.0), (70, 60, 50), holz=(78, 64, 52)).resize((256, 256), Image.LANCZOS)
    ziest = schnitt(lies(gras, 'grass10.png'), 0.0, 0.0, 1.0, 1.0).resize((256, 256), Image.LANCZOS)
    loewenzahn = lies(gras, 'flower02.png').resize((256, 256), Image.LANCZOS)
    felder = [
        (farn, (0, 512)), (kahl, (256, 512)), (zeichne(256, wiesenblumen), (512, 512)), (ziest, (768, 512)),
        (zeichne(256, buschwindroeschen), (0, 768)), (zeichne(256, pilze), (256, 768)), (loewenzahn, (512, 768)), (zeichne(256, grasbueschel), (768, 768)),
    ]
    for feld, ort in felder:
        # Rand frei halten, damit benachbarte Felder beim Verkleinern nicht ineinanderlaufen
        a = np.asarray(feld, dtype=np.float32).copy()
        a[:3, :, 3] = 0; a[:, :3, 3] = 0; a[:, -3:, 3] = 0
        atlas.paste(fuelle(Image.fromarray(a.astype(np.uint8), 'RGBA'), 24), ort)
    print(speichere(atlas, 'pflanzen', 84))
