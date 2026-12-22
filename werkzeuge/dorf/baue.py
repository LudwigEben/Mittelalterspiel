#!/usr/bin/env python3
"""Texturen der Etappe E5 (Dorf-Optik) erzeugen: alles selbst gezeichnet, keine fremden Vorlagen.

Aufruf: python3 werkzeuge/dorf/baue.py [Vorschauordner]
Es entsteht public/medien/texturen/dorf_flaechen.webp: zwölf kachelbare Felder von 512 × 512 Bildpunkten in
einem Raster von 4 × 3 (Reihenfolge wie FELDER unten; dieselbe Reihenfolge steht in src/daten/dorfflaechen.js).
Das Spiel zerlegt das Bild beim Laden in die Lagen einer Feldtextur (sampler2DArray). Außerdem
public/medien/texturen/dorf_getreide.webp (Halme mit Ähren, durchsichtig) und die mittleren Farben der Felder
(Ausgabe am Ende: in src/daten/dorfflaechen.js eintragen).
"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(os.path.dirname(HIER))
ZIEL = os.path.join(WURZEL, 'public', 'medien', 'texturen')
N = 512
FELDER = ['lehm', 'bohlen', 'balken', 'stein', 'stroh', 'schindel', 'tuer', 'flecht', 'lehmboden', 'heu', 'acker', 'kalk']


def rausch(seed, beta=1.6, sx=1.0, sy=1.0, n=N):
    """Kachelbares Rauschen 0 … 1 aus dem Spektrum (Amplitude 1/f^beta); sx, sy strecken die Frequenzachsen:
    Ein großes sy legt die Energie auf langsame Änderungen in y (Fasern laufen senkrecht)."""
    rng = np.random.default_rng(seed)
    fx = np.fft.fftfreq(n)[None, :] * n * sx
    fy = np.fft.fftfreq(n)[:, None] * n * sy
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    amp = 1.0 / f ** beta
    amp[0, 0] = 0
    phase = rng.uniform(0, 2 * np.pi, (n, n))
    a = np.real(np.fft.ifft2(amp * np.exp(1j * phase)))
    a = (a - a.mean()) / (a.std() + 1e-9)
    return np.clip(0.5 + a / 5.0, 0, 1)


def weich(a, sigma):
    """Kachelbarer Weichzeichner (Gauß über das Spektrum)."""
    n = a.shape[0]
    fx = np.fft.fftfreq(n)[None, :]
    fy = np.fft.fftfreq(n)[:, None]
    g = np.exp(-2 * (np.pi * sigma) ** 2 * (fx * fx + fy * fy))
    if a.ndim == 3:
        return np.stack([np.real(np.fft.ifft2(np.fft.fft2(a[..., i]) * g)) for i in range(a.shape[2])], -1)
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))


def flaeche(farbe):
    return np.ones((N, N, 3), np.float32) * np.array(farbe, np.float32)[None, None, :]


def maske(zeichne, weichheit=0.0):
    """Graustufenmaske 0 … 1; zeichne(d, ox, oy) wird für die neun Nachbarkacheln aufgerufen (kachelbar)."""
    bild = Image.new('L', (N, N), 0)
    d = ImageDraw.Draw(bild)
    for oy in (-N, 0, N):
        for ox in (-N, 0, N):
            zeichne(d, ox, oy)
    a = np.asarray(bild, np.float32) / 255
    return weich(a, weichheit) if weichheit else a


def striche(rng, anzahl, lang, breite=1, winkel=None):
    """Maske aus kurzen Strichen (Strohhalme, Fasern)."""
    daten = [(rng.uniform(0, N), rng.uniform(0, N), rng.uniform(0, math.pi) if winkel is None else rng.gauss(winkel[0], winkel[1]), rng.uniform(*lang), rng.uniform(0.5, 1)) for _ in range(anzahl)]

    def z(d, ox, oy):
        for x, y, w, l, h in daten:
            d.line([(x + ox, y + oy), (x + ox + math.cos(w) * l, y + oy + math.sin(w) * l)], fill=int(255 * h), width=breite)
    return maske(z, 0.5)


def mische(a, farbe, m):
    return a * (1 - m[..., None]) + np.array(farbe, np.float32)[None, None, :] * m[..., None]


def lehm():
    rng = random.Random(1)
    a = flaeche((203, 184, 146))
    a *= (0.86 + 0.28 * rausch(11, 2.2))[..., None]
    a *= (0.93 + 0.14 * rausch(12, 1.2))[..., None]
    a *= (0.95 + 0.1 * rausch(13, 0.4))[..., None]
    # wolkige, leicht rötliche Flecken (ungleichmäßig aufgetragener Lehm)
    a = mische(a, (188, 160, 120), np.clip(rausch(14, 2.4) * 2.2 - 0.95, 0, 1) * 0.5)
    # Strohhäcksel im Putz
    a = mische(a, (232, 216, 170), striche(rng, 620, (5, 13)) * 0.42)
    a = mische(a, (120, 100, 72), striche(rng, 260, (3, 8)) * 0.3)
    # Schwundrisse
    wege = []
    for _ in range(9):
        x, y, w = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(0, 6.28)
        p = [(x, y)]
        for _ in range(rng.randint(8, 22)):
            w += rng.gauss(0, 0.5)
            x += math.cos(w) * 9
            y += math.sin(w) * 9 + 3
            p.append((x, y))
        wege.append(p)
    riss = maske(lambda d, ox, oy: [d.line([(x + ox, y + oy) for x, y in p], fill=255, width=1) for p in wege], 0.6)
    return mische(a, (96, 80, 60), np.clip(riss * 1.5, 0, 1) * 0.55)


def holzmaser(seed, kontrast=0.5):
    """Senkrechte Maserung 0 … 1."""
    m = 0.6 * rausch(seed, 1.5, 1.0, 14.0) + 0.4 * rausch(seed + 1, 0.9, 1.0, 30.0)
    return 0.5 + (m - 0.5) * kontrast * 2


def bohlen():
    rng = random.Random(2)
    a = flaeche((128, 104, 78))
    maser = holzmaser(21, 0.75)
    breite = 64
    aus = np.zeros((N, N), np.float32)
    tonf = np.ones((N, N), np.float32)
    for i in range(N // breite):
        x0 = i * breite
        aus[:, x0:x0 + breite] = np.roll(maser, rng.randint(0, N), axis=0)[:, x0:x0 + breite]
        tonf[:, x0:x0 + breite] = rng.uniform(0.8, 1.12)
    a *= (tonf * (0.62 + 0.76 * aus))[..., None]
    # Vergrauung in Flecken
    a = mische(a, (140, 134, 122), np.clip(rausch(23, 2.0) * 1.8 - 0.6, 0, 1) * 0.42)
    # Äste
    for _ in range(7):
        x, y, r = rng.uniform(8, N - 8), rng.uniform(0, N), rng.uniform(4, 8)
        ast = maske(lambda d, ox, oy: d.ellipse([x + ox - r, y + oy - r * 1.5, x + ox + r, y + oy + r * 1.5], fill=255), 1.2)
        a = mische(a, (62, 46, 32), ast * 0.75)
    # Fugen mit Schatten
    xs = np.arange(N)
    fuge = np.minimum(xs % breite, breite - xs % breite).astype(np.float32)
    a *= (0.25 + 0.75 * np.clip(fuge / 2.2, 0, 1))[None, :, None] * (0.86 + 0.14 * np.clip(fuge / 7, 0, 1))[None, :, None]
    return a


def balken():
    rng = random.Random(3)
    a = flaeche((104, 80, 56))
    a *= (0.6 + 0.8 * holzmaser(31, 0.7))[..., None]
    a *= (0.88 + 0.24 * rausch(33, 2.0, 3.0, 1.0))[..., None]      # Beilhiebe: flache Querwellen
    a = mische(a, (128, 120, 106), np.clip(rausch(34, 2.0) * 1.6 - 0.62, 0, 1) * 0.35)
    wege = []
    for _ in range(11):
        x, y = rng.uniform(0, N), rng.uniform(0, N)
        p = [(x, y)]
        for _ in range(rng.randint(6, 18)):
            x += rng.gauss(0, 1.2)
            y += 14
            p.append((x, y))
        wege.append((p, rng.choice((1, 1, 2))))
    riss = maske(lambda d, ox, oy: [d.line([(x + ox, y + oy) for x, y in p], fill=255, width=b) for p, b in wege], 0.7)
    return mische(a, (40, 30, 22), np.clip(riss * 1.4, 0, 1) * 0.8)


def stein():
    rng = random.Random(4)
    # Lagen ungleicher Höhe, darin Steine ungleicher Breite
    hoehen = []
    while sum(hoehen) < N:
        hoehen.append(rng.choice((44, 52, 60, 70, 80)))
    hoehen[-1] -= sum(hoehen) - N
    if hoehen[-1] < 30:
        hoehen[-2] += hoehen.pop()
    steine = []
    y = 0
    for h in hoehen:
        breiten = []
        while sum(breiten) < N:
            breiten.append(rng.randint(int(h * 1.1), int(h * 2.6)))
        breiten[-1] -= sum(breiten) - N
        if breiten[-1] < 34:
            breiten[-2] += breiten.pop()
        x = rng.randint(0, N)
        for b in breiten:
            steine.append((x, y, b, h, rng.random(), rng.random(), rng.random()))
            x += b
        y += h
    palette = [(150, 146, 136), (134, 130, 122), (165, 156, 138), (142, 132, 116), (120, 118, 114), (158, 148, 126)]
    a = flaeche((178, 166, 142)) * (0.9 + 0.2 * rausch(41, 0.6))[..., None]     # Mörtel
    form = np.zeros((N, N), np.float32)
    farbe = np.zeros((N, N, 3), np.float32)
    for x, y, b, h, r1, r2, r3 in steine:
        fuge = 3 + r1 * 3
        rad = 3 + r2 * 6
        f = np.array(palette[int(r3 * len(palette)) % len(palette)], np.float32) * (0.85 + 0.3 * r1)

        def z(d, ox, oy, x=x, y=y, b=b, h=h, fuge=fuge, rad=rad):
            for k in (-N, 0, N):
                d.rounded_rectangle([x + ox + k + fuge, y + oy + fuge + r2 * 2, x + ox + k + b - fuge, y + oy + h - fuge], radius=rad, fill=255)
        m = maske(z)
        form = np.maximum(form, m)
        farbe = farbe * (1 - m[..., None]) + f[None, None, :] * m[..., None]
    rand = weich(form, 1.2)
    tief = weich(form, 5.0)
    # Relief: Licht von oben links, Schatten unten rechts
    licht = np.roll(np.roll(tief, 3, 0), 3, 1) - np.roll(np.roll(tief, -3, 0), -3, 1)
    koerper = farbe * (0.78 + 0.44 * rausch(42, 1.3))[..., None] * (0.9 + 0.2 * rausch(43, 2.2))[..., None]
    koerper *= (1.0 - 0.9 * licht)[..., None] * (0.8 + 0.2 * np.clip(tief * 1.6, 0, 1))[..., None]
    koerper = mische(koerper, (112, 106, 96), np.clip(rausch(44, 1.8) * 2.2 - 1.0, 0, 1) * 0.45)
    a = a * (0.7 + 0.3 * (1 - np.clip(tief * 2.2, 0, 1)))[..., None]            # Mörtel liegt im Schatten der Steine
    m = np.clip(rand * 1.25 - 0.12, 0, 1)
    return a * (1 - m[..., None]) + koerper * m[..., None]


def stroh():
    a = flaeche((176, 152, 96))
    faser = 0.55 * rausch(51, 1.3, 1.0, 22.0) + 0.45 * rausch(52, 0.7, 1.0, 40.0)
    a *= (0.5 + 1.0 * faser)[..., None]
    # helle und dunkle Halme, verwitterte graue Bahnen
    a = mische(a, (226, 206, 150), np.clip(rausch(53, 0.6, 1.0, 34.0) * 3 - 1.75, 0, 1) * 0.6)
    a = mische(a, (118, 106, 84), np.clip(rausch(54, 2.0, 1.0, 5.0) * 2.0 - 0.75, 0, 1) * 0.55)
    # Lagen: unter jeder ausgefransten Kante liegt ein Schatten
    kante = (rausch(55, 1.4, 1.0, 0.02)[0:1, :] - 0.5) * 60 + (rausch(56, 0.5, 1.0, 0.02)[0:1, :] - 0.5) * 30
    yy = np.arange(N, dtype=np.float32)[:, None]
    lage = (yy + kante) % 128.0
    schatten = np.clip(lage / 34.0, 0, 1)
    a *= (0.58 + 0.42 * schatten ** 0.7)[..., None]
    a *= (1.0 + 0.12 * np.clip((lage - 112) / 16.0, 0, 1))[..., None]
    return a


def schindel():
    rng = random.Random(6)
    a = flaeche((118, 104, 88))
    maser = holzmaser(61, 0.7)
    reihe = 64
    ton_ = np.ones((N, N), np.float32)
    schatten = np.ones((N, N), np.float32)
    fuge = np.ones((N, N), np.float32)
    ms = np.zeros((N, N), np.float32)
    for r in range(N // reihe):
        breiten = []
        while sum(breiten) < N:
            breiten.append(rng.randint(26, 50))
        breiten[-1] -= sum(breiten) - N
        if breiten[-1] < 18:
            breiten[-2] += breiten.pop()
        x = rng.randint(0, N)
        for b in breiten:
            xs = np.arange(x, x + b) % N
            t = rng.uniform(0.7, 1.15)
            ab = rng.randint(-3, 3)          # ungleich lange Schindeln
            ys = (np.arange(r * reihe + ab, (r + 1) * reihe + ab)) % N
            ton_[np.ix_(ys, xs)] = t
            ms[np.ix_(ys, xs)] = np.roll(maser, rng.randint(0, N), axis=0)[np.ix_(ys, xs)]
            # oben der Schatten der überdeckenden Reihe, unten die helle Kante und darunter die dunkle Stirn
            v = np.arange(reihe, dtype=np.float32)[:, None] / reihe
            s = 0.55 + 0.45 * np.clip(v / 0.3, 0, 1) ** 0.8
            s = s * (1 + 0.14 * np.clip((v - 0.86) / 0.1, 0, 1)) * (1 - 0.6 * np.clip((v - 0.965) / 0.035, 0, 1))
            schatten[np.ix_(ys, xs)] = np.repeat(s, b, axis=1)
            fuge[np.ix_(ys, xs[:2])] = 0.45
            x += b
    a *= (ton_ * (0.6 + 0.8 * ms) * schatten * fuge)[..., None]
    a = mische(a, (150, 146, 136), np.clip(rausch(63, 2.0) * 1.8 - 0.7, 0, 1) * 0.35)       # vergraut
    a = mische(a, (96, 104, 70), np.clip(rausch(64, 2.2) * 2.0 - 1.1, 0, 1) * 0.3)          # etwas Moos
    return a


def tuer():
    """Bohlentür mit Eisenbändern (nicht kachelbar: ein Feld = ein Türblatt)."""
    rng = random.Random(7)
    a = flaeche((112, 86, 60))
    maser = holzmaser(71, 0.75)
    breite = 128
    aus = np.zeros((N, N), np.float32)
    tonf = np.ones((N, N), np.float32)
    for i in range(4):
        x0 = i * breite
        aus[:, x0:x0 + breite] = np.roll(maser, rng.randint(0, N), axis=0)[:, x0:x0 + breite]
        tonf[:, x0:x0 + breite] = rng.uniform(0.82, 1.1)
    a *= (tonf * (0.6 + 0.8 * aus))[..., None]
    xs = np.arange(N)
    f = np.minimum(xs % breite, breite - xs % breite).astype(np.float32)
    a *= (0.3 + 0.7 * np.clip(f / 2.5, 0, 1))[None, :, None]
    bild = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(bild)
    eisen, hell, dunkel = (58, 56, 60), (96, 94, 98), (26, 24, 26)
    for y in (84, 256, 428):
        # Langband vom Scharnier (links) mit Spitze
        d.polygon([(0, y - 13), (410, y - 11), (470, y), (410, y + 11), (0, y + 13)], fill=eisen)
        d.line([(0, y - 13), (410, y - 11), (470, y)], fill=hell, width=2)
        d.line([(0, y + 14), (410, y + 12), (470, y + 1)], fill=dunkel, width=2)
        for x in range(34, 400, 62):
            d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=hell)
            d.ellipse([x - 3, y - 2, x + 5, y + 5], fill=(70, 68, 72))
    # Zugring
    d.ellipse([436, 236 + 60, 480, 280 + 60], outline=eisen, width=6)
    d.ellipse([450, 228 + 60, 466, 244 + 60], fill=eisen)
    a = np.asarray(bild, np.float32)
    return a * (0.92 + 0.16 * rausch(73, 1.0))[..., None]


def flecht():
    """Flechtwerk: waagrechte Ruten, die abwechselnd vor und hinter den Staken laufen."""
    rng = random.Random(8)
    ruten, staken = 32, 4
    rh, sa = N // ruten, N // staken
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    nr = (yy // rh).astype(int)
    quer = (yy % rh) / rh
    rund = np.sin(np.pi * quer) ** 0.7
    # Welle der Rute: vorn (hell) oder hinten (dunkel), Periode zwei Staken
    welle = np.cos(2 * np.pi * xx / (2 * sa) + np.pi * nr)
    tonr = np.array([rng.uniform(0.75, 1.15) for _ in range(ruten)], np.float32)[nr]
    farbr = np.array([(168, 138, 98), (150, 128, 98), (180, 150, 108), (140, 118, 90)], np.float32)[np.array([rng.randrange(4) for _ in range(ruten)])[nr]]
    a = farbr * (tonr * (0.42 + 0.58 * rund) * (0.76 + 0.24 * welle))[..., None]
    a *= (0.8 + 0.4 * rausch(81, 1.0, 18.0, 1.0))[..., None]
    # Staken dort sichtbar, wo die Rute hinten läuft
    sx = (xx % sa) - sa / 2 + 0.0
    stake = np.clip(1 - np.abs(sx) / 12.0, 0, 1)
    sichtbar = (stake > 0) & (welle < -0.2)
    sf = np.array((120, 96, 70), np.float32)[None, None, :] * (0.45 + 0.75 * np.sqrt(stake))[..., None] * (0.8 + 0.4 * rausch(82, 1.0, 1.0, 18.0))[..., None]
    a = np.where(sichtbar[..., None], sf, a)
    # Schatten der Ruten neben den Staken
    return a * (0.9 + 0.1 * np.clip(np.abs(sx) / 20.0, 0, 1))[..., None]


def lehmboden():
    rng = random.Random(9)
    a = flaeche((124, 102, 76))
    a *= (0.78 + 0.44 * rausch(91, 2.0))[..., None] * (0.9 + 0.2 * rausch(92, 0.8))[..., None]
    a = mische(a, (84, 70, 54), np.clip(rausch(93, 2.2) * 2.0 - 1.0, 0, 1) * 0.5)
    a = mische(a, (206, 184, 122), striche(rng, 520, (8, 26)) * 0.6)
    a = mische(a, (160, 140, 96), striche(rng, 380, (6, 18)) * 0.45)
    return a


def heu():
    rng = random.Random(10)
    a = flaeche((120, 106, 66))
    a *= (0.7 + 0.6 * rausch(101, 1.6))[..., None]
    for farbe, anzahl, st in (((150, 132, 80), 2600, 0.55), ((196, 176, 112), 2200, 0.6), ((228, 210, 150), 900, 0.6), ((82, 72, 46), 900, 0.5)):
        a = mische(a, farbe, striche(rng, anzahl, (10, 34), winkel=(0.3, 0.9)) * st)
    return a


def acker():
    """Gepflügte Erde: Furchen laufen senkrecht (entlang v), Schollen."""
    a = flaeche((112, 88, 64))
    xx = np.arange(N, dtype=np.float32)[None, :]
    versatz = (rausch(111, 1.6, 1.0, 6.0) - 0.5) * 26
    furche = 0.5 + 0.5 * np.cos(2 * np.pi * (xx + versatz) / 64.0)
    a *= (0.62 + 0.5 * furche)[..., None]
    a *= (0.75 + 0.5 * rausch(112, 1.1))[..., None] * (0.85 + 0.3 * rausch(113, 0.3))[..., None]
    a = mische(a, (150, 126, 96), np.clip(rausch(114, 0.9) * 3 - 1.9, 0, 1) * 0.5)
    return a


def kalk():
    a = flaeche((222, 214, 196))
    a *= (0.9 + 0.2 * rausch(121, 2.2))[..., None] * (0.95 + 0.1 * rausch(122, 0.8))[..., None]
    a = mische(a, (176, 164, 140), np.clip(rausch(123, 2.0) * 2.0 - 1.1, 0, 1) * 0.5)
    return a


def getreide():
    """Halme mit Ähren vor durchsichtigem Grund (kachelbar in x): weiß-gelb, das Spiel färbt nach Jahreszeit."""
    rng = random.Random(12)
    B, H = 512, 256
    bild = Image.new('RGBA', (B * 3, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(bild)
    for _ in range(150):
        x = rng.uniform(0, B)
        h = rng.uniform(0.62, 0.97) * H
        neig = rng.gauss(0, 0.11)
        t = rng.uniform(0.72, 1.0)
        f = (int(222 * t), int(196 * t), int(112 * t), 255)
        for k in (0, B, 2 * B):
            x1 = x + k + math.sin(neig) * h
            d.line([(x + k, H), (x1, H - h * 0.8)], fill=f, width=2)
            # Ähre: gedrungen, mit Grannen
            for i in range(7):
                yy = H - h * 0.8 - i * h * 0.028
                xx = x1 + math.sin(neig) * i * 2
                d.ellipse([xx - 3.2, yy - 4, xx + 3.2, yy + 4], fill=(int(238 * t), int(208 * t), int(118 * t), 255))
                d.line([(xx, yy), (xx - 6, yy - 9)], fill=f, width=1)
                d.line([(xx, yy), (xx + 6, yy - 9)], fill=f, width=1)
            if rng.random() < 0.5:
                yb = H - h * rng.uniform(0.2, 0.5)
                xb = x + k + math.sin(neig) * (H - yb)
                s = rng.choice((-1, 1))
                d.line([(xb, yb), (xb + s * 14, yb - 10), (xb + s * 22, yb + 2)], fill=f, width=2)
    return bild.crop((B, 0, 2 * B, H))


def main():
    os.makedirs(ZIEL, exist_ok=True)
    bauer = dict(lehm=lehm, bohlen=bohlen, balken=balken, stein=stein, stroh=stroh, schindel=schindel, tuer=tuer, flecht=flecht, lehmboden=lehmboden, heu=heu, acker=acker, kalk=kalk)
    blatt = Image.new('RGB', (4 * N, 3 * N))
    mittel = {}
    for i, name in enumerate(FELDER):
        a = np.clip(bauer[name](), 0, 255)
        blatt.paste(Image.fromarray(a.astype(np.uint8)), ((i % 4) * N, (i // 4) * N))
        # mittlere Farbe im linearen Farbraum (das Spiel teilt die Textur durch sie und färbt mit der Flächenfarbe)
        lin = np.where(a / 255 <= 0.04045, a / 255 / 12.92, ((a / 255 + 0.055) / 1.055) ** 2.4).reshape(-1, 3).mean(0)
        srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055)
        mittel[name] = '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in srgb)
    blatt.save(os.path.join(ZIEL, 'dorf_flaechen.webp'), quality=82, method=6)
    getreide().save(os.path.join(ZIEL, 'dorf_getreide.webp'), quality=85, method=6)
    if len(sys.argv) > 1:
        os.makedirs(sys.argv[1], exist_ok=True)
        blatt.resize((2 * N, 3 * N // 2)).save(os.path.join(sys.argv[1], 'flaechen.jpg'), quality=88)
        g = Image.new('RGB', (512, 256), (90, 110, 70))
        g.paste(getreide(), (0, 0), getreide())
        g.save(os.path.join(sys.argv[1], 'getreide.jpg'))
    print('Mittlere Farben (für src/daten/dorfflaechen.js):')
    print('  ' + ', '.join(f"{k}: '{v}'" for k, v in mittel.items()))
    for d in ('dorf_flaechen.webp', 'dorf_getreide.webp'):
        print(d, os.path.getsize(os.path.join(ZIEL, d)) // 1024, 'kB')


if __name__ == '__main__':
    main()
