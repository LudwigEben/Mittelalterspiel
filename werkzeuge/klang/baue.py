#!/usr/bin/env python3
"""Baut die Tondateien des Spiels aus freien Aufnahmen (Etappe E1 des Experiments).

Das Rezept (rezept.json) nennt je Klang die Quelle (Repository, Commit, Pfad), den Ausschnitt und die Bearbeitung.
Das Werkzeug lädt die Quelldateien in genau dieser Fassung, schneidet sie, blendet die Ränder, gleicht die Lautheit an
(Schleifen nach EBU R 128, Einzelklänge nach dem A-bewerteten Pegel ihres lautesten Abschnitts) und wandelt sie nach
MP3 (44,1 kHz; mono 96 kbit/s, Stereo-Schleifen 128 kbit/s). Es schreibt
  public/medien/ton/<id>.mp3, quellen/nachweise/klang.json und src/daten/medien/klang.js.
Danach: npm run nachweise.

Aufruf: python3 werkzeuge/klang/baue.py [--nur <Kennungsteil>] [--bericht datei.json]
Braucht ffmpeg (mit libmp3lame), curl und numpy. Zwischenablage der Quellen: $KLANG_ZWISCHEN (sonst /tmp/klang-quellen).
"""
import json, os, re, subprocess, sys, urllib.parse
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.normpath(os.path.join(HIER, '..', '..'))
ZIEL = os.path.join(WURZEL, 'public', 'medien', 'ton')
ZWISCHEN = os.environ.get('KLANG_ZWISCHEN', '/tmp/klang-quellen')
SR = 44100
args = sys.argv[1:]
NUR = args[args.index('--nur') + 1] if '--nur' in args else ''
BERICHT = args[args.index('--bericht') + 1] if '--bericht' in args else ''

with open(os.path.join(HIER, 'rezept.json'), encoding='utf-8') as f:
    R = json.load(f)
Q = R['quellen']


def adresse(q, pfad, roh=True):
    """Adresse der Quelldatei: zum Laden (roh) bzw. zum Nachlesen (Seite im Repository)."""
    d = Q[q]; p = urllib.parse.quote(d['basis'] + pfad)
    if not roh:
        return f"https://github.com/{d['repo']}/blob/{d['commit']}/{p}"
    wirt = 'media.githubusercontent.com/media' if d.get('lfs') else 'raw.githubusercontent.com'
    return f"https://{wirt}/{d['repo']}/{d['commit']}/{p}"


def hole(q, pfad):
    ziel = os.path.join(ZWISCHEN, q, Q[q]['commit'][:12], pfad)
    if not (os.path.exists(ziel) and os.path.getsize(ziel) > 200):
        os.makedirs(os.path.dirname(ziel), exist_ok=True)
        lauf = subprocess.run(['curl', '-sS', '-f', '-m', '180', '--retry', '3', '--retry-delay', '2', '-o', ziel, adresse(q, pfad)], capture_output=True, text=True)
        if lauf.returncode != 0 or os.path.getsize(ziel) < 200:
            raise SystemExit(f'Abruf gescheitert: {adresse(q, pfad)}\n{lauf.stderr}')
    return ziel


def kanaele(datei):
    aus = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels', '-of', 'csv=p=0', datei], capture_output=True, text=True).stdout
    return int(aus.strip() or 1)


def lies(datei, stereo, filter_=None):
    """Datei als Gleitkommawerte (Abtastwerte × Kanäle) mit 44,1 kHz."""
    befehl = ['ffmpeg', '-v', 'error', '-i', datei]
    if filter_:
        befehl += ['-af', filter_]
    befehl += ['-f', 'f32le', '-ac', '2' if stereo else '1', '-ar', str(SR), '-']
    roh = subprocess.run(befehl, capture_output=True, check=True).stdout
    x = np.frombuffer(roh, dtype=np.float32).astype(np.float64)
    return x.reshape(-1, 2 if stereo else 1)


def blende(x, ein, aus):
    n = len(x); a = min(n // 2, int(ein * SR)); b = min(n - a, int(aus * SR))
    y = x.copy()
    if a > 0:
        y[:a] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a))[:, None]
    if b > 0:
        y[n - b:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(b) / b))[:, None]
    return y


def stutze(x, vor=0.003):
    """Stille am Anfang und am Ende entfernen (Schwellen relativ zur Spitze)."""
    m = np.abs(x).max(axis=1); spitze = m.max()
    if spitze <= 0:
        return x
    laut = np.nonzero(m > spitze * 10 ** (-38 / 20))[0]
    a = max(0, laut[0] - int(vor * SR))
    leise = np.nonzero(m > spitze * 10 ** (-52 / 20))[0]
    b = min(len(x), leise[-1] + int(0.02 * SR))
    return x[a:b]


def a_pegel(x):
    """A-bewerteter Pegel (dB) des lautesten Abschnitts von 250 ms."""
    mono = x.mean(axis=1); n = len(mono); fenster = min(n, int(0.25 * SR))
    if n > fenster:
        q = np.cumsum(np.concatenate([[0.0], mono ** 2])); schritt = int(0.01 * SR)
        orte = np.arange(0, n - fenster, schritt)
        i = int(orte[np.argmax(q[orte + fenster] - q[orte])])
        mono = mono[i:i + fenster]
    sp = np.fft.rfft(mono); f = np.fft.rfftfreq(len(mono), 1 / SR); f2 = f ** 2
    ra = (12194.0 ** 2 * f2 ** 2) / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194.0 ** 2) + 1e-30)
    leistung = 2 * np.sum(np.abs(sp * ra * 1.2589) ** 2) / len(mono) ** 2
    return 10 * np.log10(max(leistung, 1e-20))


def lufs(x):
    """Programmlautheit nach EBU R 128 (über ffmpeg gemessen)."""
    lauf = subprocess.run(['ffmpeg', '-v', 'info', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-af', 'ebur128', '-f', 'null', '-'],
                          input=x.astype(np.float32).tobytes(), capture_output=True)
    treffer = re.findall(r'I:\s+(-?[\d.]+) LUFS', lauf.stderr.decode('utf-8', 'replace'))
    return float(treffer[-1]) if treffer else -70.0


def begrenze(x, grenze):
    """Weiche Begrenzung der Spitzen oberhalb von 70 % der Grenze (nur wo nötig)."""
    knie = 0.7 * grenze; b = np.abs(x)
    if b.max() <= grenze:
        return x
    y = x.copy(); ueber = b > knie
    y[ueber] = np.sign(x[ueber]) * (knie + (grenze - knie) * np.tanh((b[ueber] - knie) / (grenze - knie)))
    return y


def schreibe(x, ziel, kbit):
    os.makedirs(os.path.dirname(ziel), exist_ok=True)
    befehl = ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-',
              '-codec:a', 'libmp3lame', '-b:a', f'{kbit}k', '-ar', str(SR), '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0',
              '-fflags', '+bitexact', '-flags:a', '+bitexact', ziel]
    subprocess.run(befehl, input=x.astype(np.float32).tobytes(), check=True)


def filterkette(e):
    teile = []
    if e.get('hochpass'):
        teile.append(f"highpass=f={e['hochpass']}")
    if e.get('tiefpass'):      # zwei Stufen: steilere Flanke
        teile += [f"lowpass=f={e['tiefpass']}"] * 2
    return ','.join(teile) or None


GRENZE = 10 ** (-2.0 / 20)      # Spitzen bleiben darunter (MP3 schwingt beim Entschlüsseln leicht über)
eintraege = []    # je Ausgabedatei: Kennung, Datei, Quelle, Bearbeitung, Kennzahlen
wartend = []      # vorbereitete Einzelklänge: werden je Satz (gleicher Name ohne Nummer) gemeinsam ausgesteuert


def fertige(e, kennung, pfad, x, schritte, schleife, stereo, kq, ausschnitt):
    if kq >= 2 and not stereo:
        schritte.append('auf Mono gemischt')
    if filterkette(e):
        schritte.append('gefiltert')
    schritte += ['Lautheit angeglichen', 'in MP3 umgewandelt']
    kbit = e.get('kbit', 128 if stereo else 96)
    datei = f'ton/{kennung}.mp3'; ziel = os.path.join(WURZEL, 'public', 'medien', datei)
    schreibe(x, ziel, kbit)
    eintraege.append({
        'id': kennung, 'datei': datei, 'e': e, 'pfad': pfad, 'schleife': schleife, 'kanaele': 2 if stereo else 1,
        'sek': round(len(x) / SR, 2), 'bytes': os.path.getsize(ziel), 'bearbeitung': ', '.join(schritte),
        'pegel': round(lufs(x), 1) if schleife else round(a_pegel(x), 1), 'spitze': round(20 * np.log10(max(1e-9, np.abs(x).max())), 1),
        'ausschnitt': ausschnitt,
    })


def baue(e, kennung, pfad, von, bis, schleife):
    if NUR and NUR not in kennung:
        return
    quelle = hole(e['quelle'], pfad); kq = kanaele(quelle)
    stereo = bool(e.get('stereo')) and kq >= 2
    x = lies(quelle, stereo, filterkette(e))
    schritte = []; ausschnitt = None if von is None and bis is None else [von or 0, bis]
    if ausschnitt:
        x = x[int((von or 0) * SR):int(bis * SR) if bis is not None else len(x)]; schritte.append('geschnitten')
    if schleife:
        x = blende(x, 0.03, 0.03)
        ist = lufs(x); soll = e.get('lufs', R.get('lufs', -23))
        fertige(e, kennung, pfad, begrenze(x * 10 ** ((soll - ist) / 20), GRENZE), schritte, True, stereo, kq, ausschnitt)
        return
    n0 = len(x)
    if not e.get('roh'):
        x = stutze(x)
    if e.get('max') and len(x) > e['max'] * SR:
        x = x[:int(e['max'] * SR)]
    if len(x) != n0 and 'geschnitten' not in schritte:
        schritte.append('geschnitten')
    x = blende(x, e.get('ein', 0.002), e.get('aus', 0.04))
    ist = a_pegel(x); soll = e.get('dba', R.get('dba', -22))
    # sehr spitze Klänge: Pegel zurücknehmen, statt hart zu begrenzen (höchstens 4 dB über die Grenze, weich begrenzt)
    erreichbar = min(soll, ist + 20 * np.log10(GRENZE * 1.6 / max(1e-9, np.abs(x).max())))
    wartend.append({'satz': re.sub(r'_\d+$', '', kennung), 'ist': ist, 'erreichbar': erreichbar,
                    'args': (e, kennung, pfad, x, schritte, False, stereo, kq, ausschnitt)})


def schliesse_ab():
    """Alle Varianten eines Satzes erhalten denselben Pegel: den leisesten, den eine von ihnen erreichen kann."""
    je = {}
    for w in wartend:
        je[w['satz']] = min(je.get(w['satz'], 99), w['erreichbar'])
    for w in wartend:
        e, kennung, pfad, x, schritte, schleife, stereo, kq, ausschnitt = w['args']
        x = begrenze(x * 10 ** ((je[w['satz']] - w['ist']) / 20), GRENZE)
        fertige(e, kennung, pfad, x, schritte, schleife, stereo, kq, ausschnitt)


for e in R['schleifen']:
    baue(e, e['id'], e['pfad'], e.get('von'), e.get('bis'), True)
for e in R['einzel']:
    ab = e.get('ab', 1)
    if 'varianten' in e:
        for i, v in enumerate(e['varianten']):
            if isinstance(v, str):
                baue(e, f"{e['id']}_{ab + i}", v, None, None, False)
            else:
                baue(e, f"{e['id']}_{ab + i}", v[0], v[1], v[2], False)
    elif 'schnitte' in e:
        for i, (von, bis) in enumerate(e['schnitte']):
            baue(e, f"{e['id']}_{ab + i}", e['pfad'], von, bis, False)
    else:
        baue(e, e['id'], e['pfad'], e.get('von'), e.get('bis'), False)
schliesse_ab()

if NUR:
    for d in eintraege:
        print(f"{d['id']:22s} {d['sek']:6.2f} s {d['bytes'] / 1024:7.1f} KB  Pegel {d['pegel']:6.1f}  Spitze {d['spitze']:5.1f} dB")
    sys.exit(0)

# ----- Nachweise: je Rezepteintrag ein Nachweis (mehrere Varianten mit „*“, wo die Kennung eindeutig ist) -----
nach = {}
for d in eintraege:
    nach.setdefault(id(d['e']), []).append(d)
alle_ids = [d['id'] for d in eintraege]
nachweise = []
for gruppe in nach.values():
    e = gruppe[0]['e']; q = Q[e['quelle']]
    praefix = e['id'] + '_'
    eindeutig = len(gruppe) > 1 and all(i.startswith(praefix) for i in [d['id'] for d in gruppe]) and \
        sum(1 for i in alle_ids if i.startswith(praefix)) == len(gruppe)
    pfade = sorted({d['pfad'] for d in gruppe})
    ort = adresse(e['quelle'], pfade[0], roh=False) if len(pfade) == 1 else f"https://github.com/{q['repo']}/tree/{q['commit']}/{urllib.parse.quote(q['basis'])} ({', '.join(os.path.basename(p) for p in pfade)})"
    quelle = f"{e['original']} („{e['originalTitel']}“), übernommen aus {ort}" if e.get('original') else ort
    bearbeitung = gruppe[0]['bearbeitung'] + (f"; {q['zusatz']}" if q.get('zusatz') else '')
    basis = {
        'titel': e['titel'] + (f' ({len(gruppe)} Varianten)' if len(gruppe) > 1 and '(' not in e['titel'] else ''),
        'urheber': e.get('urheber') or q['urheber'], 'quelle': quelle, 'lizenz': q['lizenz'],
        **({'lizenzAdresse': q['lizenzAdresse']} if q.get('lizenzAdresse') else {}),
        'abruf': R['abruf'], 'nennung': bool(q.get('nennung')), 'bearbeitung': bearbeitung,
    }
    if eindeutig:
        nachweise.append({'datei': f'ton/{praefix}*', **basis})
    else:
        for d in gruppe:
            nachweise.append({'datei': d['datei'], **basis})
nachweise.sort(key=lambda n: n['datei'])
with open(os.path.join(WURZEL, 'quellen', 'nachweise', 'klang.json'), 'w', encoding='utf-8') as f:
    f.write('[\n' + ',\n'.join(' ' + json.dumps(n, ensure_ascii=False) for n in nachweise) + '\n]\n')

# ----- Medien-Verzeichnis des Spiels -----
zeilen = [
    '// Tondateien der Etappe E1 (echte Aufnahmen). Erzeugt von werkzeuge/klang/baue.py aus werkzeuge/klang/rezept.json:',
    '// nicht von Hand ändern. sek: Dauer; db: Pegel nach der Angleichung (Einzelklänge: A-bewertet über den lautesten',
    '// Abschnitt; Schleifen: LUFS), damit das Spiel leise gebliebene, sehr spitze Klänge ausgleichen kann;',
    '// schleife: Dauergeräusch (wird mit weicher Überblendung wiederholt).',
    'export default {',
]
for d in sorted(eintraege, key=lambda d: (not d['schleife'], d['id'])):
    mehr = ', schleife: true' if d['schleife'] else ''
    zeilen.append(f"  {d['id']}: {{ art: 'ton', datei: '{d['datei']}', gruppe: 'klang', sek: {d['sek']}, db: {d['pegel']}{mehr} }},")
zeilen.append('};')
with open(os.path.join(WURZEL, 'src', 'daten', 'medien', 'klang.js'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(zeilen) + '\n')

summe = sum(d['bytes'] for d in eintraege)
for d in eintraege:
    print(f"{d['id']:22s} {d['sek']:6.2f} s {d['kanaele']}ch {d['bytes'] / 1024:7.1f} KB  Pegel {d['pegel']:6.1f}  Spitze {d['spitze']:5.1f} dB  {d['e']['quelle']}")
print(f"{len(eintraege)} Dateien, {sum(d['sek'] for d in eintraege):.0f} s, {summe / 1024 / 1024:.2f} MB; {len(nachweise)} Nachweise")
if BERICHT:
    with open(BERICHT, 'w', encoding='utf-8') as f:
        json.dump([{k: v for k, v in d.items() if k != 'e'} | {'quelle': d['e']['quelle'], 'lizenz': Q[d['e']['quelle']]['lizenz']} for d in eintraege], f, ensure_ascii=False, indent=1)
