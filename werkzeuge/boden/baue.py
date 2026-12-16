#!/usr/bin/env python3
"""Bodentexturen der Etappe E2 aus den CC0-Vorlagen erzeugen.

Aufruf: python3 werkzeuge/boden/baue.py <Verzeichnis mit den Vorlagen>
Vorlagen: stuntrally/stuntrally3, data/textures/terrain/ (siehe quellen/nachweise/boden.json).
Je Textur: großflächige Helligkeitsunterschiede dämpfen (damit die Kachelung nicht auffällt), den Farbton an die
Farben des Spiels annähern, als JPG mit 1024 und 512 Bildpunkten speichern. Die mittlere Farbe steht danach in
src/daten/medien/boden.js (für die Farbabweichung im Shader und die Ferne).
"""
import json, os, sys
from PIL import Image, ImageFilter
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.dirname(os.path.dirname(HIER))
ZIEL = os.path.join(WURZEL, 'public', 'medien', 'texturen')
REZEPT = json.load(open(os.path.join(HIER, 'rezept.json'), encoding='utf-8'))


def ausgleichen(a, staerke, radius=110):
    """Zieht die weiche Fassung (über den Kachelrand hinweg) anteilig ab: weniger Flecken im Großen."""
    if staerke <= 0:
        return a
    h, w, _ = a.shape
    gross = np.tile(a, (3, 3, 1))
    bild = Image.fromarray(np.clip(gross, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))
    weich = np.asarray(bild, dtype=np.float32)[h:2 * h, w:2 * w]
    mittel = a.reshape(-1, 3).mean(axis=0)
    return a - (weich - mittel) * staerke


def baue(name, r, quelle):
    a = np.asarray(Image.open(os.path.join(quelle, r['vorlage'])).convert('RGB'), dtype=np.float32)
    if not r.get('normale'):
        a = ausgleichen(a, r.get('ausgleich', 0.7))
        mittel = a.reshape(-1, 3).mean(axis=0)
        if 'ziel' in r:   # Farbton anteilig zur Zielfarbe ziehen (je Kanal skalieren)
            ziel = np.array(r['ziel'], dtype=np.float32)
            faktor = 1 + (ziel / np.maximum(mittel, 1) - 1) * r.get('anteil', 0.6)
            a = a * faktor
        if 'saettigung' in r:   # Buntheit um die Helligkeit herum dämpfen oder heben
            grau = a.mean(axis=2, keepdims=True)
            a = grau + (a - grau) * r['saettigung']
        if 'kontrast' in r:
            m = a.reshape(-1, 3).mean(axis=0)
            a = (a - m) * r['kontrast'] + m
    a = np.clip(a, 0, 255)
    bild = Image.fromarray(a.astype(np.uint8))
    aus = {}
    for kante, endung in ((1024, ''), (512, '_512')):
        if r.get('normale') and kante == 512:
            continue          # Normalen gibt es nur auf der höchsten Stufe
        b = bild if bild.size[0] == kante else bild.resize((kante, kante), Image.LANCZOS)
        pfad = os.path.join(ZIEL, f'boden_{name}{endung}.jpg')
        b.save(pfad, quality=r.get('guete', 74), optimize=True, progressive=True, subsampling='4:2:0')
        aus[kante] = os.path.getsize(pfad)
    mittel = [round(float(c) / 255, 3) for c in a.reshape(-1, 3).mean(axis=0)]
    return aus, mittel


def main():
    quelle = sys.argv[1]
    os.makedirs(ZIEL, exist_ok=True)
    zeilen, summe = [], 0
    for name, r in REZEPT.items():
        aus, mittel = baue(name, r, quelle)
        summe += sum(aus.values())
        print(f'{name:10s} {r["vorlage"]:26s} {aus}  Mittel {mittel}')
        klein = '' if r.get('normale') else f" klein: 'texturen/boden_{name}_512.jpg',"
        farbraum = 'linear' if r.get('normale') else 'srgb'
        ersatz = '' if r.get('normale') else " ersatz: '#%02x%02x%02x'," % tuple(int(round(c * 255)) for c in mittel)
        zeilen.append(f"  boden_{name}: {{ art: 'textur', datei: 'texturen/boden_{name}.jpg',{klein} farbraum: '{farbraum}',{ersatz} gruppe: '{r.get('gruppe', 'boden')}', mittel: {json.dumps(mittel)}, meter: {r['meter']} }},")
    kopf = ('// Bodentexturen der Etappe E2 (CC0, siehe quellen/nachweise/boden.json). Erzeugt von werkzeuge/boden/baue.py\n'
            '// aus werkzeuge/boden/rezept.json: nicht von Hand ändern. mittel: mittlere Farbe (sRGB, 0 … 1);\n'
            '// meter: Kantenlänge einer Kachel im Gelände; ersatz: Farbe, bis das Bild geladen ist.\n')
    with open(os.path.join(WURZEL, 'src', 'daten', 'medien', 'boden.js'), 'w', encoding='utf-8') as f:
        f.write(kopf + 'export default {\n' + '\n'.join(zeilen) + '\n};\n')
    print(f'Summe: {summe / 1024:.0f} kB')


if __name__ == '__main__':
    main()
