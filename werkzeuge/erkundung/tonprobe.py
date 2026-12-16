#!/usr/bin/env python3
"""Probt Audiodateien mit ffprobe/ffmpeg: Dauer, Codec, Rate, Kanäle, Größe, Pegel (mean/max dB).
Aufruf: probe.py [--pegel] [--kurz] PFAD... (Verzeichnisse werden rekursiv durchsucht)"""
import json, os, subprocess, sys, re
EXT = ('.ogg', '.oga', '.opus', '.mp3', '.wav', '.flac', '.m4a', '.aif', '.aiff')
def dateien(pfade):
    for p in pfade:
        if os.path.isdir(p):
            for w, _, fs in sorted(os.walk(p)):
                if '/.git' in w: continue
                for f in sorted(fs):
                    if f.lower().endswith(EXT): yield os.path.join(w, f)
        else: yield p
def probe(f):
    r = subprocess.run(['ffprobe', '-hide_banner', '-v', 'error', '-show_entries',
                        'format=duration,size:stream=codec_name,sample_rate,channels', '-of', 'json', f],
                       capture_output=True, text=True)
    try:
        j = json.loads(r.stdout); s = j['streams'][0]; fm = j['format']
        return dict(codec=s.get('codec_name'), rate=int(s.get('sample_rate', 0)), ch=int(s.get('channels', 0)),
                    dauer=float(fm.get('duration', 0)), groesse=int(fm.get('size', 0)))
    except Exception:
        return None
def pegel(f):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'],
                       capture_output=True, text=True)
    m = re.search(r'mean_volume: ([-\d.]+) dB', r.stderr); x = re.search(r'max_volume: ([-\d.]+) dB', r.stderr)
    return (float(m.group(1)) if m else None, float(x.group(1)) if x else None)
def main():
    args = sys.argv[1:]; mit_pegel = '--pegel' in args; kurz = '--kurz' in args
    pfade = [a for a in args if not a.startswith('--')]
    n = 0; d = 0.0; g = 0; arten = {}
    for f in dateien(pfade):
        p = probe(f)
        if not p: print(f'?? {f}'); continue
        n += 1; d += p['dauer']; g += p['groesse']
        k = f"{p['codec']} {p['rate']} Hz {p['ch']}ch"; arten[k] = arten.get(k, 0) + 1
        if not kurz:
            z = f"{p['dauer']:8.2f} s  {p['groesse']/1024:8.0f} KB  {p['codec']:9s} {p['rate']:6d} Hz {p['ch']}ch"
            if mit_pegel:
                me, mx = pegel(f); z += f"  mittel {me} dB, max {mx} dB"
            print(z + '  ' + f)
    print(f"SUMME: {n} Dateien, {d:.1f} s, {g/1024/1024:.2f} MB; " + '; '.join(f'{k} x{v}' for k, v in arten.items()))
main()
