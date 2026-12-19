#!/usr/bin/env python3
"""Eigene Laubfelder für Birke, Linde und Erle zeichnen (Etappe M3) und den Laubatlas erweitern.

Aufruf: python3 werkzeuge/wald/laub_eigen.py
Liest die vier vorhandenen Felder aus public/medien/texturen/baum_laub.webp (Buche, Eiche, Ulme, kahles Gezweig;
Nachweis in quellen/nachweise/wald.json) und schreibt einen Atlas mit 4 × 2 Feldern:
  oben:  Buche, Eiche, Birke, Linde
  unten: Ulme, Gezweig, Erle, Gezweig (Ersatz)
nach public/medien/texturen/baum_laub.webp (2048 × 1024) und baum_laub_512.webp (1024 × 512).
Die drei neuen Felder sind vollständig gezeichnet (keine Vorlage): Zweige strahlen von der Mitte aus, daran sitzen
wechselständig Blätter in der Form der Art (Birke: rautenförmig-dreieckig, doppelt gesägt, lang zugespitzt; Linde:
herzförmig mit schiefem Grund und kurzer Spitze; Erle: rundlich bis verkehrt eiförmig mit eingekerbter Spitze).
Die Farbe durchsichtiger Bildpunkte wird aus der Nachbarschaft aufgefüllt (kein heller Saum beim Verkleinern).
"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(os.path.dirname(HIER))
ZIEL = os.path.join(WURZEL, 'public', 'medien', 'texturen')
sys.path.insert(0, HIER)
from baue import fuelle  # noqa: E402  (gemeinsame Hilfe: Farbe in durchsichtige Bereiche ausbreiten)

FELD = 512          # Kantenlänge eines Feldes im großen Atlas
UEBER = 2           # Überabtastung beim Zeichnen


# --- Blattumrisse: Punkte (x quer, y längs) für ein Blatt der Länge 1, Grund bei y = 0, Spitze bei y = 1 ----------
def saege(punkte, zaehne, tiefe, doppelt=False):
    """Rand gesägt: jeder zweite Punkt nach außen (bzw. innen) versetzt; doppelt: größere und kleinere Zähne."""
    aus = []
    n = len(punkte)
    for i, (x, y) in enumerate(punkte):
        if 0 < i < n - 1 and y > 0.08 and y < 0.97:
            k = (i % 2) * 2 - 1
            t = tiefe * (1.6 if doppelt and i % 4 == 1 else 1.0)
            aus.append((x + math.copysign(t, x) * (0.5 + 0.5 * k), y + t * 0.6 * k))
        else:
            aus.append((x, y))
    return aus


def umriss(art):
    m = 28
    rechts = []
    for i in range(m + 1):
        t = i / m
        if art == 'birke':
            # rautenförmig bis dreieckig: breitester Punkt tief unten, gerader Grund, lang ausgezogene Spitze
            w = 0.62 * (t / 0.28) ** 0.55 if t < 0.28 else 0.62 * (1 - (t - 0.28) / 0.72) ** 1.15
            w = max(w, 0.0) if t > 0.02 else 0.22
        elif art == 'linde':
            # herzförmig: Lappen am Grund, breit, kurze Spitze
            w = 0.66 * math.sin(math.pi * min(1.0, t * 0.92 + 0.06)) ** 0.75 * (1 - t ** 6)
        else:  # erle: rundlich, breitester Punkt oberhalb der Mitte, Spitze eingekerbt
            w = 0.6 * math.sin(math.pi * (0.12 + t * 0.8)) ** 0.6 * (1 - 0.18 * (1 - t))
        rechts.append((w, t))
    if art == 'linde':
        # Herzgrund: die Lappen reichen unter den Stielansatz
        rechts[0] = (0.22, 0.05)
        rechts.insert(1, (0.42, -0.06))
        rechts.insert(2, (0.6, 0.06))
    if art == 'erle':
        # eingekerbte Spitze
        rechts[-1] = (0.12, 0.93)
        rechts.append((0.0, 0.86))
    rechts = saege(rechts, m, 0.035 if art != 'linde' else 0.025, doppelt=(art != 'linde'))
    links = [(-x, y) for x, y in reversed(rechts)]
    pkt = rechts + links
    if art == 'linde':
        # schiefer Grund: die eine Hälfte etwas größer
        pkt = [(x * (1.08 if x > 0 else 0.94), y) for x, y in pkt]
    return pkt


ART = {
    # farbe: Grundton (sRGB), streuung: Spanne der Helligkeit, groesse: Blattlänge in Bildpunkten (bei FELD = 512),
    # zweige: Hauptzweige, dichte: Blätter je Bildpunkt Zweiglänge, haengt: Zweige biegen sich (Birke)
    'birke': {'farbe': (112, 146, 62), 'streuung': 0.22, 'groesse': 11, 'zweige': 16, 'dichte': 0.16, 'haengt': 0.0, 'holz': (70, 52, 44), 'saat': 11, 'unterseite': 0.12},
    'linde': {'farbe': (88, 128, 50), 'streuung': 0.2, 'groesse': 14, 'zweige': 14, 'dichte': 0.125, 'haengt': 0.0, 'holz': (92, 74, 56), 'saat': 23, 'unterseite': 0.3},
    'erle':  {'farbe': (62, 98, 42), 'streuung': 0.18, 'groesse': 13, 'zweige': 14, 'dichte': 0.135, 'haengt': 0.0, 'holz': (74, 64, 56), 'saat': 37, 'unterseite': 0.08},
}


def zweige(rnd, n, mitte, radius):
    """Zweige als Linienzüge: von der Mitte nach außen, leicht gebogen, mit Seitenzweigen."""
    alle = []
    for i in range(n):
        w = (i + rnd.uniform(-0.45, 0.45)) / n * math.tau
        laenge = radius * rnd.uniform(0.75, 1.25)
        teile = 9
        x, y = mitte
        krumm = rnd.uniform(-0.5, 0.5)
        zug = [(x, y)]
        for k in range(1, teile + 1):
            w2 = w + krumm * (k / teile) ** 1.5 + rnd.uniform(-0.08, 0.08)
            x += math.cos(w2) * laenge / teile
            y += math.sin(w2) * laenge / teile
            zug.append((x, y))
        alle.append((zug, 1.0))
        # Seitenzweige
        for k in range(1, teile - 1):
            if rnd.random() < 0.8:
                bx, by = zug[k]
                seite = 1 if k % 2 else -1
                w3 = w + seite * rnd.uniform(0.45, 1.0)
                l3 = laenge * rnd.uniform(0.25, 0.48) * (1 - k / teile * 0.5)
                sz = [(bx, by)]
                for j in range(1, 5):
                    bx += math.cos(w3 + seite * 0.1 * j) * l3 / 4
                    by += math.sin(w3 + seite * 0.1 * j) * l3 / 4
                    sz.append((bx, by))
                alle.append((sz, 0.55))
    return alle


def zeichne_feld(art):
    A = ART[art]
    rnd = random.Random(A['saat'])
    S = FELD * UEBER
    bild = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(bild)
    mitte = (S / 2, S / 2)
    radius = S * 0.5
    alle = zweige(rnd, A['zweige'], mitte, radius)
    holz = A['holz']
    # Zweige (dünner nach außen)
    for zug, staerke in alle:
        for i in range(len(zug) - 1):
            b = max(1, int((4.0 - 2.8 * i / len(zug)) * staerke * UEBER))
            t = 0.85 + 0.3 * rnd.random()
            d.line([zug[i], zug[i + 1]], fill=(int(holz[0] * t), int(holz[1] * t), int(holz[2] * t), 255), width=b)
    # Blätter entlang der Zweige, wechselständig
    form = umriss(art)
    blaetter = []
    for zug, staerke in alle:
        laenge = sum(math.dist(zug[i], zug[i + 1]) for i in range(len(zug) - 1))
        n = int(laenge / UEBER * A['dichte'] * (1.2 if staerke < 1 else 1))
        for j in range(n):
            u = (j + 0.5 + rnd.uniform(-0.3, 0.3)) / n
            # Punkt auf dem Linienzug
            ziel = u * laenge
            for i in range(len(zug) - 1):
                l = math.dist(zug[i], zug[i + 1])
                if ziel <= l or i == len(zug) - 2:
                    a, b = zug[i], zug[i + 1]
                    q = min(1.0, ziel / max(l, 1e-6))
                    px, py = a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q
                    rw = math.atan2(b[1] - a[1], b[0] - a[0])
                    break
                ziel -= l
            seite = 1 if j % 2 else -1
            w = rw + seite * rnd.uniform(0.6, 1.05)
            g = A['groesse'] * UEBER * rnd.uniform(0.75, 1.2) * (0.85 + 0.15 * (1 - u))
            blaetter.append((px, py, w, g))
    # Endblätter an den Zweigspitzen
    for zug, staerke in alle:
        (ax, ay), (bx, by) = zug[-2], zug[-1]
        blaetter.append((bx, by, math.atan2(by - ay, bx - ax) + rnd.uniform(-0.2, 0.2), A['groesse'] * UEBER * rnd.uniform(0.9, 1.15)))
    rnd.shuffle(blaetter)
    for nr, (px, py, w, g) in enumerate(blaetter):
        # Stiel
        sx, sy = px + math.cos(w) * g * 0.18, py + math.sin(w) * g * 0.18
        d.line([(px, py), (sx, sy)], fill=(holz[0], holz[1] + 10, holz[2], 255), width=max(1, UEBER))
        # Blattfläche: Umriss gedreht und verschoben (y = längs, Grund am Stielende)
        c, s = math.cos(w), math.sin(w)
        pkt = [(sx + (yy * g) * c - (xx * g) * s, sy + (yy * g) * s + (xx * g) * c) for xx, yy in form]
        # (später gezeichnete Blätter liegen oben und sind heller: Tiefe im Büschel)
        hell = 0.74 + 0.4 * nr / max(1, len(blaetter) - 1) + rnd.uniform(-A['streuung'], A['streuung']) * 0.6
        unter = rnd.random() < A['unterseite']
        f0 = A['farbe']
        if unter:   # hellere, mattere Blattunterseite
            f = (min(255, int(f0[0] * 1.28 + 18)), min(255, int(f0[1] * 1.18 + 14)), min(255, int(f0[2] * 1.2 + 10)))
        else:
            f = (min(255, int(f0[0] * hell)), min(255, int(f0[1] * hell)), min(255, int(f0[2] * hell * rnd.uniform(0.92, 1.08))))
        d.polygon(pkt, fill=f + (255,))
        # Licht von oben links: die eine Blatthälfte etwas heller
        halb = [p for p, (xx, yy) in zip(pkt, form) if xx >= 0]
        if len(halb) > 2:
            d.polygon([(sx, sy)] + halb, fill=(min(255, int(f[0] * 1.1)), min(255, int(f[1] * 1.1)), min(255, int(f[2] * 1.06)), 255))
        # Mittelrippe und einige Seitennerven
        tx, ty = sx + c * g * 0.92, sy + s * g * 0.92
        ader = (min(255, int(f[0] * 1.25 + 12)), min(255, int(f[1] * 1.22 + 12)), min(255, int(f[2] * 1.15 + 6)), 255)
        d.line([(sx, sy), (tx, ty)], fill=ader, width=max(1, UEBER // 2))
        for k in (0.3, 0.5, 0.7):
            mx, my = sx + c * g * k, sy + s * g * k
            for sd in (-1, 1):
                ex = mx + c * g * 0.12 - s * g * 0.2 * sd * (1 - k * 0.6)
                ey = my + s * g * 0.12 + c * g * 0.2 * sd * (1 - k * 0.6)
                d.line([(mx, my), (ex, ey)], fill=ader, width=1)
    # Rand der Büschel weich in die Durchsichtigkeit (wie die übrigen Felder): Alpha nach außen ausdünnen
    bild = bild.resize((FELD, FELD), Image.LANCZOS)
    a = np.asarray(bild, dtype=np.float32)
    yy, xx = np.mgrid[0:FELD, 0:FELD]
    # (fast quadratisch wie die übrigen Felder: der Rand läuft in den Ecken etwas früher aus)
    qx, qy = np.abs(xx - FELD / 2) / (FELD / 2), np.abs(yy - FELD / 2) / (FELD / 2)
    r = 0.65 * np.maximum(qx, qy) + 0.35 * np.hypot(qx, qy) / math.sqrt(2) * 1.25
    aus = np.clip((0.99 - r) / 0.07, 0, 1)
    a[..., 3] *= aus
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def main():
    alt = Image.open(os.path.join(ZIEL, 'baum_laub.webp')).convert('RGBA')
    if alt.size != (1024, 1024):
        sys.exit(f'Erwartet wird der Atlas mit 2 × 2 Feldern (1024 × 1024), gefunden {alt.size}: Wurde er schon erweitert?')
    h = alt.size[0] // 2
    feld = lambda x, y: alt.crop((x * h, y * h, (x + 1) * h, (y + 1) * h)).resize((FELD, FELD), Image.LANCZOS)
    buche, eiche, ulme, zweig = feld(0, 0), feld(1, 0), feld(0, 1), feld(1, 1)
    neu = {a: zeichne_feld(a) for a in ('birke', 'linde', 'erle')}
    atlas = Image.new('RGBA', (FELD * 4, FELD * 2), (0, 0, 0, 0))
    for (x, y), b in {(0, 0): buche, (1, 0): eiche, (2, 0): neu['birke'], (3, 0): neu['linde'],
                      (0, 1): ulme, (1, 1): zweig, (2, 1): neu['erle'], (3, 1): zweig}.items():
        atlas.paste(b, (x * FELD, y * FELD))
    atlas = fuelle(atlas)
    atlas.save(os.path.join(ZIEL, 'baum_laub.webp'), 'WEBP', quality=86, method=6)
    atlas.resize((FELD * 2, FELD), Image.LANCZOS).save(os.path.join(ZIEL, 'baum_laub_512.webp'), 'WEBP', quality=86, method=6)
    print('Atlas geschrieben:', atlas.size)


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--nur-felder':
        # nur die neuen Felder als Vorschau in ein Verzeichnis schreiben (der Atlas bleibt unverändert)
        for a in ('birke', 'linde', 'erle'):
            b = zeichne_feld(a)
            grund = Image.new('RGBA', b.size, (236, 236, 228, 255))
            grund.alpha_composite(b)
            grund.save(os.path.join(sys.argv[2], f'laub_{a}.png'))
        print('Vorschau geschrieben')
    else:
        main()
