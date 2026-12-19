#!/usr/bin/env python3
"""Texturen der Etappe E3 (Wald und Wiese) erzeugen.

Aufruf: python3 werkzeuge/wald/baue.py <Vorlagen Bäume> [<Vorlagen Büsche> <Vorlagen Gras>]
Vorlagen: stuntrally/stuntrally3, data/models/trees/, data/models/bush/, data/textures/grass/
(siehe quellen/nachweise/wald.json). Es entstehen unter public/medien/texturen/:
  baum_rinde.jpg   vier Rindenstreifen nebeneinander (Eiche, Buche, Birke, schuppig); die Birke ist gezeichnet
  baum_laub.webp   vier Felder: Laubbüschel Buche, Eiche, Ulme (aus je einem Zweig zusammengesetzt), kahles Gezweig
  baum_nadel.webp  zwei Felder: Fichtenast, Kiefernbüschel (beide gezeichnet)
  pflanzen.webp    Unterwuchs (nur mit den Vorlagen für Büsche und Gras)
jeweils auch in halber Größe (_512). Die Farbe durchsichtiger Bildpunkte wird aus der Nachbarschaft aufgefüllt,
damit beim Verkleinern keine hellen Säume entstehen.
"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(os.path.dirname(HIER))
ZIEL = os.path.join(WURZEL, 'public', 'medien', 'texturen')


def fuelle(bild, runden=40):
    """Farbe in die durchsichtigen Bereiche hinein ausbreiten (Alpha bleibt)."""
    a = np.asarray(bild, dtype=np.float32)
    rgb, alpha = a[..., :3].copy(), a[..., 3]
    bekannt = (alpha > 24).astype(np.float32)
    rgb *= bekannt[..., None]
    for _ in range(runden):
        s = np.zeros_like(rgb); n = np.zeros_like(bekannt)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            s += np.roll(rgb, (dy, dx), (0, 1)); n += np.roll(bekannt, (dy, dx), (0, 1))
        neu = (bekannt == 0) & (n > 0)
        rgb[neu] = s[neu] / n[neu][:, None]
        bekannt[neu] = 1
    if (bekannt == 0).any():
        rgb[bekannt == 0] = rgb[bekannt > 0].mean(axis=0)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha]).astype(np.uint8), 'RGBA')


def toene(bild, ziel, anteil=0.8, saettigung=1.0, holz=(96, 84, 70)):
    """Mittlere Farbe des Laubs (grüne Bildpunkte) anteilig zur Zielfarbe ziehen; das Holz wird graubraun."""
    a = np.asarray(bild, dtype=np.float32)
    rgb = a[..., :3]
    gruen = np.clip((rgb[..., 1] - np.maximum(rgb[..., 0] * 0.92, rgb[..., 2]) - 6) / 18, 0, 1)[..., None]
    sicht = (a[..., 3] > 128) & (gruen[..., 0] > 0.5)
    if sicht.sum() < 50:      # kahler Zweig: alles ist Holz
        gruen = gruen * 0
        blatt = rgb
    else:
        mittel = rgb[sicht].mean(axis=0)
        blatt = rgb * (1 + (np.array(ziel, dtype=np.float32) / np.maximum(mittel, 1) - 1) * anteil)
        grau = blatt.mean(axis=2, keepdims=True)
        blatt = grau + (blatt - grau) * saettigung
    hell = rgb.mean(axis=2, keepdims=True) / 128
    ast = np.array(holz, dtype=np.float32) * np.clip(hell, 0.45, 1.5)
    aus = blatt * gruen + ast * (1 - gruen)
    return Image.fromarray(np.dstack([np.clip(aus, 0, 255), a[..., 3]]).astype(np.uint8), 'RGBA')


def staerke(bild, radius, faktor):
    """Feine Linien kräftiger machen (Alpha weiten), damit sie beim Verkleinern nicht verschwinden."""
    a = np.asarray(bild, dtype=np.float32)
    al = np.asarray(Image.fromarray(a[..., 3].astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius)), dtype=np.float32)
    a[..., 3] = np.clip(np.maximum(a[..., 3], al * faktor), 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def bueschel(zweig, n, seed, kante=512, rand=0.05, groesse=(0.5, 0.66)):
    """Rundes Büschel aus gedrehten Kopien eines Zweigs (Ansatz nahe der Mitte, Spitzen nach außen)."""
    rnd = random.Random(seed)
    feld = Image.new('RGBA', (kante, kante), (0, 0, 0, 0))
    # Ansatz des Zweigs in der Vorlage: unten links
    for i in range(n):
        s = rnd.uniform(*groesse) * (1 - 2 * rand)
        k = int(kante * s)
        z = zweig.resize((k, k), Image.LANCZOS)
        if rnd.random() < 0.5:
            z = z.transpose(Image.FLIP_LEFT_RIGHT).rotate(90)       # gespiegelt, Ansatz bleibt unten links
        w = 360 * i / n + rnd.uniform(-22, 22)
        # um den Ansatz (unten links) drehen: Kopie auf ein doppelt so großes Feld setzen
        gross = Image.new('RGBA', (2 * k, 2 * k), (0, 0, 0, 0))
        gross.paste(z, (k, 0))
        gross = gross.rotate(w, resample=Image.BICUBIC)
        ox = kante / 2 + rnd.uniform(-0.05, 0.05) * kante - k
        oy = kante / 2 + rnd.uniform(-0.05, 0.05) * kante - k
        feld.alpha_composite(gross, (int(ox), int(oy))) if 0 <= ox and 0 <= oy and ox + 2 * k <= kante and oy + 2 * k <= kante else feld.paste(gross, (int(ox), int(oy)), gross)
    # Rand frei halten (Felder liegen im Bild nebeneinander)
    a = np.asarray(feld, dtype=np.float32)
    y, x = np.mgrid[0:kante, 0:kante]
    d = np.minimum(np.minimum(x, kante - 1 - x), np.minimum(y, kante - 1 - y)) / (kante * rand)
    a[..., 3] *= np.clip(d, 0, 1)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def birkenrinde(b=256, h=512, seed=3):
    """Weiße Rinde mit dunklen Querstrichen und einzelnen schwarzen Narben; oben und unten nahtlos."""
    rnd = random.Random(seed)
    f = 3
    bild = Image.new('RGB', (b * f, h * f), (226, 222, 210))
    z = ImageDraw.Draw(bild)
    # feine helle und graue Querbänder
    for _ in range(260):
        y = rnd.randrange(h * f); x = rnd.randrange(b * f); l = rnd.randint(20, 220) * f // 3
        t = rnd.randint(-22, 14)
        farbe = (226 + t, 222 + t, 210 + t - 4)
        for dx in (-b * f, 0, b * f):
            z.line([(x + dx, y), (x + dx + l, y + rnd.randint(-2, 2))], fill=farbe, width=rnd.randint(1, 4) * f // 2)
    # dunkle Korkwarzen (kurze Querstriche)
    for _ in range(150):
        y = rnd.randrange(h * f); x = rnd.randrange(b * f); l = rnd.randint(6, 46) * f // 2
        g = rnd.randint(40, 110)
        for dx in (-b * f, 0, b * f):
            for dy in (-h * f, 0, h * f):
                z.line([(x + dx, y + dy), (x + dx + l, y + dy)], fill=(g, g - 4, g - 10), width=rnd.randint(1, 3) * f // 2)
    # schwarze Narben (Astansätze)
    for _ in range(7):
        y = rnd.randrange(h * f); x = rnd.randrange(b * f); r = rnd.randint(10, 26) * f // 2
        for dx in (-b * f, 0, b * f):
            for dy in (-h * f, 0, h * f):
                z.polygon([(x + dx - r * 2, y + dy), (x + dx, y + dy - r * 0.7), (x + dx + r * 2, y + dy), (x + dx, y + dy + r * 0.5)], fill=(38, 34, 30))
    bild = bild.filter(ImageFilter.GaussianBlur(f * 0.6)).resize((b, h), Image.LANCZOS)
    a = np.asarray(bild, dtype=np.float32)
    korn = np.random.RandomState(seed).normal(0, 5, (h, b, 1))
    return Image.fromarray(np.clip(a + korn, 0, 255).astype(np.uint8))


def nadelstrich(z, x, y, w, l, farbe, breite):
    z.line([(x, y), (x + math.cos(w) * l, y + math.sin(w) * l)], fill=farbe, width=breite)


def fichtenast(kante=512, seed=5):
    """Fichtenast von oben: Ansatz unten in der Mitte, Spitze oben; Seitenzweige nach vorn, dicht benadelt."""
    rnd = random.Random(seed)
    f = 3
    K = kante * f
    bild = Image.new('RGBA', (K, K), (0, 0, 0, 0))
    z = ImageDraw.Draw(bild)
    def gruen():
        t = rnd.random()
        return (int(34 + 40 * t), int(72 + 50 * t), int(38 + 26 * t), 255)
    def zweig(x0, y0, w, l, dicke, tiefe):
        x1, y1 = x0 + math.cos(w) * l, y0 + math.sin(w) * l
        # Nadeln entlang des Zweigs, beidseitig schräg nach vorn
        n = int(l / (3.2 * f))
        for i in range(n):
            t = i / max(1, n - 1)
            px, py = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            nl = (11 + 5 * rnd.random()) * f * (1 - 0.4 * t)
            for s in (-1, 1):
                nadelstrich(z, px, py, w + s * rnd.uniform(0.55, 1.15), nl, gruen(), 2 * f // 2)
        z.line([(x0, y0), (x1, y1)], fill=(74, 58, 40, 255), width=max(f, int(dicke)))
        if tiefe > 0:
            m = max(2, int(l / (30 * f)))
            for i in range(m):
                t = 0.14 + 0.8 * (i + rnd.random() * 0.5) / m
                for s in (-1, 1):
                    if rnd.random() < 0.85:
                        zweig(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w + s * rnd.uniform(0.55, 0.85), l * (1 - t) * rnd.uniform(0.5, 0.72) + 12 * f, dicke * 0.55, tiefe - 1)
    zweig(K * 0.5, K * 0.97, -math.pi / 2, K * 0.88, 5 * f, 2)
    return bild.resize((kante, kante), Image.LANCZOS)


def kiefernbueschel(kante=512, seed=9):
    """Kiefernzweig: verzweigtes Holz mit runden Büscheln langer Nadeln an den Enden."""
    rnd = random.Random(seed)
    f = 3
    K = kante * f
    bild = Image.new('RGBA', (K, K), (0, 0, 0, 0))
    z = ImageDraw.Draw(bild)
    def bueschel_(x, y, r):
        for _ in range(260):
            w = rnd.uniform(0, 2 * math.pi); t = rnd.random()
            farbe = (int(44 + 44 * t), int(86 + 48 * t), int(58 + 32 * t), 255)
            nadelstrich(z, x, y, w, r * rnd.uniform(0.55, 1), farbe, f)
    def ast(x0, y0, w, l, dicke, tiefe):
        x1, y1 = x0 + math.cos(w) * l, y0 + math.sin(w) * l
        z.line([(x0, y0), (x1, y1)], fill=(92, 66, 46, 255), width=max(f, int(dicke)))
        if tiefe == 0:
            bueschel_(x1, y1, K * rnd.uniform(0.11, 0.15))
            return
        for s in (-1, 0, 1):
            if s == 0 or rnd.random() < 0.9:
                ast(x1, y1, w + s * rnd.uniform(0.5, 0.95) + rnd.uniform(-0.15, 0.15), l * rnd.uniform(0.62, 0.8), dicke * 0.6, tiefe - 1)
        bueschel_(x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6, K * 0.07)
    ast(K * 0.5, K * 0.97, -math.pi / 2, K * 0.26, 5 * f, 3)
    return bild.resize((kante, kante), Image.LANCZOS)


def speichere(bild, name, guete=82):
    aus = {}
    for endung, faktor in (('', 1), ('_512', 0.5)):
        b = bild if faktor == 1 else bild.resize((int(bild.size[0] * faktor), int(bild.size[1] * faktor)), Image.LANCZOS)
        pfad = os.path.join(ZIEL, f'{name}{endung}')
        if bild.mode == 'RGBA':
            pfad += '.webp'; b.save(pfad, quality=guete, method=6, alpha_quality=90, exact=True)
        else:
            pfad += '.jpg'; b.save(pfad, quality=guete, optimize=True, progressive=True, subsampling='4:2:0')
        aus[os.path.basename(pfad)] = os.path.getsize(pfad)
    return aus


def baeume(q):
    lies = lambda n: Image.open(os.path.join(q, n))
    # Rinde: vier Streifen 256 × 512
    rinde = Image.new('RGB', (1024, 512))
    def streifen(n, ziel, anteil=0.7, kontrast=1.0):
        a = np.asarray(lies(n).convert('RGB').resize((256, 512), Image.LANCZOS), dtype=np.float32)
        m = a.reshape(-1, 3).mean(axis=0)
        a = a * (1 + (np.array(ziel, dtype=np.float32) / m - 1) * anteil)
        m = a.reshape(-1, 3).mean(axis=0)
        return Image.fromarray(np.clip((a - m) * kontrast + m, 0, 255).astype(np.uint8))
    rinde.paste(streifen('oak_bark.jpg', (104, 92, 76)), (0, 0))
    rinde.paste(streifen('beech_bark1.jpg', (150, 150, 142), 0.8, 0.55), (256, 0))    # Buche: glatt und silbergrau
    rinde.paste(birkenrinde(), (512, 0))
    rinde.paste(streifen('beech_bark2.jpg', (128, 104, 86), 0.75, 0.9), (768, 0))     # schuppig (Kiefer, Fichte)
    print(speichere(rinde, 'baum_rinde', 80))
    # Laub: vier Felder 512 × 512
    laub = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    felder = [
        (bueschel(toene(lies('beech_leaves.png').convert('RGBA'), (70, 112, 44), 0.85, 0.9), 14, 11), (0, 0)),
        (bueschel(toene(lies('oak_leaves.png').convert('RGBA'), (78, 108, 42), 0.85, 0.8), 13, 12), (512, 0)),
        (bueschel(toene(lies('elm_leaves.png').convert('RGBA'), (84, 122, 48), 0.85, 0.9), 14, 13), (0, 512)),
        (staerke(bueschel(fuelle(toene(lies('oak_branch.png').convert('RGBA'), (70, 60, 50), holz=(84, 72, 60))), 17, 14, groesse=(0.5, 0.72)), 1.6, 3.2), (512, 512)),
    ]
    for feld, ort in felder:
        laub.paste(fuelle(feld), ort)
    print(speichere(laub, 'baum_laub', 84))
    nadel = Image.new('RGBA', (1024, 512), (0, 0, 0, 0))
    nadel.paste(fuelle(fichtenast()), (0, 0))
    nadel.paste(fuelle(kiefernbueschel()), (512, 0))
    print(speichere(nadel, 'baum_nadel', 84))
    for n, b in (('laub', laub), ('nadel', nadel)):
        a = np.asarray(b)
        print(n, 'Deckung je Feld:', [round(float((a[y:y + 512, x:x + 512, 3] > 100).mean()), 2) for y in range(0, a.shape[0], 512) for x in range(0, a.shape[1], 512)])


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    os.makedirs(ZIEL, exist_ok=True)
    baeume(sys.argv[1])
    if len(sys.argv) >= 4:
        from pflanzen import pflanzen
        pflanzen(sys.argv[2], sys.argv[3], ZIEL, fuelle, toene, speichere)
