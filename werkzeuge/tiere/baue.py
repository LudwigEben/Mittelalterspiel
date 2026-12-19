#!/usr/bin/env python3
"""Tiermodelle der Etappe E6 aufbereiten (nachvollziehbar, wiederholbar).

Aufruf: python3 -I werkzeuge/tiere/baue.py <Quelle.gltf> <Ziel.glb> <Animationen, mit Komma> [Farbe=r,g,b …]

Liest ein glTF mit eingebetteten Daten (Quaternius, CC0), behält nur die genannten Animationen, dünnt deren
Schlüsselbilder aus (jedes dritte, konstante Kanäle auf zwei Schlüssel), brennt die Materialfarben als Eckenfarben
ein und fasst die Teilnetze je Netz zu einem zusammen (ein Zeichenaufruf je Netz statt einem je Material). Gewichte
werden als Bytes abgelegt. „Farbe=…“ ersetzt die Grundfarbe eines Materials (linear, 0 … 1).
"""
import base64, json, struct, sys
import numpy as np

quelle, ziel, anim_namen = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
farben = {}
for a in sys.argv[4:]:
    name, wert = a.split('=')
    farben[name] = [float(x) for x in wert.split(',')]

g = json.load(open(quelle))
roh = base64.b64decode(g['buffers'][0]['uri'].split(',', 1)[1])
TYP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
ZAHL = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def lies(nr):
    a = g['accessors'][nr]; bv = g['bufferViews'][a['bufferView']]
    dt = np.dtype(TYP[a['componentType']]); n = ZAHL[a['type']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0); schritt = bv.get('byteStride', dt.itemsize * n)
    aus = np.zeros((a['count'], n), dtype=dt)
    for i in range(a['count']):
        aus[i] = np.frombuffer(roh, dtype=dt, count=n, offset=start + i * schritt)
    return aus

puffer = bytearray(); sichten = []; zugriffe = []
def schreibe(daten, typ, ziel_art=None, normalisiert=False, minmax=False):
    daten = np.ascontiguousarray(daten)
    while len(puffer) % 4: puffer.append(0)
    sicht = {'buffer': 0, 'byteOffset': len(puffer), 'byteLength': daten.nbytes}
    if ziel_art: sicht['target'] = ziel_art
    puffer.extend(daten.tobytes()); sichten.append(sicht)
    ct = {v: k for k, v in TYP.items()}[daten.dtype.type]
    z = {'bufferView': len(sichten) - 1, 'componentType': ct, 'count': daten.shape[0], 'type': typ}
    if normalisiert: z['normalized'] = True
    if minmax: z['min'] = [float(x) for x in daten.min(axis=0)]; z['max'] = [float(x) for x in daten.max(axis=0)]
    zugriffe.append(z)
    return len(zugriffe) - 1

# --- Netze: Teilnetze zusammenfassen, Materialfarbe als Eckenfarbe ---
for netz in g['meshes']:
    pos, nrm, gel, gew, col, idx = [], [], [], [], [], []
    versatz = 0
    for p in netz['primitives']:
        P = lies(p['attributes']['POSITION']); pos.append(P); nrm.append(lies(p['attributes']['NORMAL']))
        if 'JOINTS_0' in p['attributes']:
            gel.append(lies(p['attributes']['JOINTS_0']).astype(np.uint8)); gew.append(lies(p['attributes']['WEIGHTS_0']).astype(np.float64))
        m = g['materials'][p['material']]
        f = farben.get(m['name'], m.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1])[:3])
        col.append(np.tile(np.array([min(255, round(x * 255)) for x in f] + [255], dtype=np.uint8), (len(P), 1)))
        idx.append(lies(p['indices']).astype(np.uint32).reshape(-1) + versatz); versatz += len(P)
    attribute = {
        'POSITION': schreibe(np.concatenate(pos).astype(np.float32), 'VEC3', 34962, minmax=True),
        'NORMAL': schreibe(np.concatenate(nrm).astype(np.float32), 'VEC3', 34962),
        'COLOR_0': schreibe(np.concatenate(col), 'VEC4', 34962, normalisiert=True),
    }
    if gel:
        w = np.concatenate(gew); w = w / w.sum(axis=1, keepdims=True)
        b = np.floor(w * 255).astype(np.int32)
        # (die Summe muss genau 255 ergeben: Rest auf das größte Gewicht)
        b[np.arange(len(b)), b.argmax(axis=1)] += 255 - b.sum(axis=1)
        attribute['JOINTS_0'] = schreibe(np.concatenate(gel), 'VEC4', 34962)
        attribute['WEIGHTS_0'] = schreibe(b.astype(np.uint8), 'VEC4', 34962, normalisiert=True)
    alle = np.concatenate(idx)
    ind = schreibe((alle.astype(np.uint16) if versatz < 65536 else alle).reshape(-1, 1), 'SCALAR', 34963)
    netz['primitives'] = [{'attributes': attribute, 'indices': ind, 'material': 0}]
g['materials'] = [{'name': 'Tier', 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0, 'roughnessFactor': 0.9}}]

for haut in g.get('skins', []):
    haut['inverseBindMatrices'] = schreibe(lies(haut['inverseBindMatrices']), 'MAT4')

# --- Animationen: nur die gewünschten, ausgedünnt ---
behalten = []
for a in g['animations']:
    if a['name'] not in anim_namen: continue
    zeiten = {}; neu = []
    for s in a['samplers']:
        t = lies(s['input']).reshape(-1); w = lies(s['output'])
        if np.abs(w - w[0]).max() < 1e-5: wahl = [0, len(t) - 1]
        else: wahl = sorted(set(list(range(0, len(t), 3)) + [len(t) - 1]))
        schluessel = tuple(np.round(t[wahl], 5))
        if schluessel not in zeiten: zeiten[schluessel] = schreibe(t[wahl].astype(np.float32).reshape(-1, 1), 'SCALAR', minmax=True)
        neu.append({'input': zeiten[schluessel], 'output': schreibe(w[wahl].astype(np.float32), 'VEC4' if w.shape[1] == 4 else 'VEC3'), 'interpolation': 'LINEAR'})
    a['samplers'] = neu
    behalten.append(a)
g['animations'] = behalten
g['accessors'] = zugriffe; g['bufferViews'] = sichten
while len(puffer) % 4: puffer.append(0)
g['buffers'] = [{'byteLength': len(puffer)}]
g['asset']['generator'] = g['asset'].get('generator', '') + ' + werkzeuge/tiere/baue.py'

text = json.dumps(g, separators=(',', ':')).encode()
while len(text) % 4: text += b' '
with open(ziel, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(text) + 8 + len(puffer)))
    f.write(struct.pack('<I4s', len(text), b'JSON')); f.write(text)
    f.write(struct.pack('<I4s', len(puffer), b'BIN\0')); f.write(bytes(puffer))
print(ziel, 12 + 16 + len(text) + len(puffer), 'Bytes;', [a['name'] for a in behalten])
