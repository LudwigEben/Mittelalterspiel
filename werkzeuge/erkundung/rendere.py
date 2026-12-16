# Einfacher Software-Renderer fuer glTF/GLB (nur Sichtpruefung des Stils, kein Qualitaetsmassstab).
# Aufruf: python3 -I rendere.py AUSGABE.png GROESSE modell1 [modell2 ...]  -> je Modell eine Kachel
import base64, json, math, os, struct, sys, io
import numpy as np
from PIL import Image, ImageDraw

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def lade(p):
    b = open(p, 'rb').read()
    binchunk = None
    if b[:4] == b'glTF':
        l = struct.unpack('<I', b[12:16])[0]
        g = json.loads(b[20:20 + l].decode('utf-8'))
        o = 20 + l
        if o + 8 <= len(b):
            l2 = struct.unpack('<I', b[o:o + 4])[0]
            binchunk = b[o + 8:o + 8 + l2]
    else:
        g = json.loads(b.decode('utf-8'))
    bufs = []
    for bf in g.get('buffers', []):
        u = bf.get('uri')
        if u is None:
            bufs.append(binchunk)
        elif u.startswith('data:'):
            bufs.append(base64.b64decode(u.split(',', 1)[1]))
        else:
            q = os.path.join(os.path.dirname(p), u.replace('%20', ' '))
            bufs.append(open(q, 'rb').read() if os.path.exists(q) else None)
    return g, bufs


def acc(g, bufs, i):
    a = g['accessors'][i]
    bv = g['bufferViews'][a['bufferView']]
    dt = np.dtype(CT[a['componentType']])
    n = NC[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0)
    raw = bufs[bv['buffer']]
    if stride and stride != dt.itemsize * n:
        arr = np.zeros((a['count'], n), dtype=dt)
        for k in range(a['count']):
            arr[k] = np.frombuffer(raw, dtype=dt, count=n, offset=off + k * stride)
    else:
        arr = np.frombuffer(raw, dtype=dt, count=a['count'] * n, offset=off).reshape(a['count'], n)
    arr = arr.astype(np.float64) if dt == np.float32 else arr
    if a.get('normalized') and dt != np.float32:
        arr = arr.astype(np.float64) / np.iinfo(dt).max
    return arr


def nodemat(nd):
    if 'matrix' in nd:
        return np.array(nd['matrix'], dtype=np.float64).reshape(4, 4).T
    t = nd.get('translation', [0, 0, 0]); r = nd.get('rotation', [0, 0, 0, 1]); s = nd.get('scale', [1, 1, 1])
    x, y, z, w = r
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t
    return M


def bild(g, bufs, p, ti):
    try:
        tex = g['textures'][ti]; im = g['images'][tex['source']]
        if 'uri' in im and not im['uri'].startswith('data:'):
            q = os.path.join(os.path.dirname(p), im['uri'].replace('%20', ' '))
            return Image.open(q).convert('RGB').resize((128, 128))
        if 'uri' in im:
            return Image.open(io.BytesIO(base64.b64decode(im['uri'].split(',', 1)[1]))).convert('RGB').resize((128, 128))
        bv = g['bufferViews'][im['bufferView']]
        o = bv.get('byteOffset', 0)
        return Image.open(io.BytesIO(bufs[bv['buffer']][o:o + bv['byteLength']])).convert('RGB').resize((128, 128))
    except Exception:
        return None


def dreiecke(p):
    g, bufs = lade(p)
    out_v = []; out_c = []
    def lauf(ni, M):
        nd = g['nodes'][ni]
        M2 = M @ nodemat(nd)
        if 'mesh' in nd:
            Mm = M if 'skin' in nd else M2
            for pr in g['meshes'][nd['mesh']]['primitives']:
                if pr.get('mode', 4) != 4 or 'POSITION' not in pr['attributes']:
                    continue
                pos = acc(g, bufs, pr['attributes']['POSITION'])[:, :3]
                pos = (np.c_[pos, np.ones(len(pos))] @ Mm.T)[:, :3]
                idx = acc(g, bufs, pr['indices']).reshape(-1).astype(np.int64) if 'indices' in pr else np.arange(len(pos))
                idx = idx[:len(idx) // 3 * 3].reshape(-1, 3)
                col = np.array([0.7, 0.7, 0.7])
                percol = None
                if 'material' in pr:
                    m = g['materials'][pr['material']].get('pbrMetallicRoughness', {})
                    col = np.array(m.get('baseColorFactor', [0.7, 0.7, 0.7, 1])[:3])
                    col = np.power(np.clip(col, 0, 1), 1 / 2.2)
                    t = m.get('baseColorTexture')
                    if t is not None and 'TEXCOORD_0' in pr['attributes']:
                        im = bild(g, bufs, p, t['index'])
                        if im is not None:
                            uv = acc(g, bufs, pr['attributes']['TEXCOORD_0'])[:, :2]
                            a = np.asarray(im, dtype=np.float64) / 255.0
                            uu = (np.mod(uv[:, 0], 1.0) * 127).astype(int); vv = (np.mod(uv[:, 1], 1.0) * 127).astype(int)
                            percol = a[vv, uu]
                if percol is None and 'COLOR_0' in pr['attributes']:
                    c = acc(g, bufs, pr['attributes']['COLOR_0'])[:, :3]
                    percol = np.power(np.clip(c, 0, 1), 1 / 2.2) * col
                tri = pos[idx]
                out_v.append(tri)
                out_c.append(percol[idx].mean(axis=1) if percol is not None else np.tile(col, (len(tri), 1)))
        for c in nd.get('children', []):
            lauf(c, M2)
    sc = g.get('scenes', [{}])[g.get('scene', 0)] if g.get('scenes') else {'nodes': list(range(len(g.get('nodes', []))))}
    for n in sc.get('nodes', []):
        lauf(n, np.eye(4))
    if not out_v:
        return None, None
    return np.concatenate(out_v), np.concatenate(out_c)


def rendere(p, S):
    img = np.full((S, S, 3), 0.33); img[:, :] = [0.36, 0.42, 0.48]
    try:
        tri, col = dreiecke(p)
    except Exception as e:
        tri = None; fehler = str(e)[:60]
    if tri is None:
        im = Image.fromarray((img * 255).astype(np.uint8)); ImageDraw.Draw(im).text((4, 4), 'FEHLER ' + os.path.basename(p), fill=(255, 80, 80)); return im
    yaw, pitch = math.radians(35), math.radians(18)
    Ry = np.array([[math.cos(yaw), 0, math.sin(yaw)], [0, 1, 0], [-math.sin(yaw), 0, math.cos(yaw)]])
    Rx = np.array([[1, 0, 0], [0, math.cos(pitch), -math.sin(pitch)], [0, math.sin(pitch), math.cos(pitch)]])
    R = Rx @ Ry
    v = tri @ R.T
    mn = v.reshape(-1, 3).min(axis=0); mx = v.reshape(-1, 3).max(axis=0)
    size = tri.reshape(-1, 3).max(axis=0) - tri.reshape(-1, 3).min(axis=0)
    sc = (S * 0.86) / max(mx[0] - mn[0], mx[1] - mn[1], 1e-9)
    cx, cy = (mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2
    X = (v[:, :, 0] - cx) * sc + S / 2; Y = S / 2 - (v[:, :, 1] - cy) * sc; Z = v[:, :, 2]
    n = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]); ln = np.linalg.norm(n, axis=1); ln[ln == 0] = 1; n = n / ln[:, None]
    L = np.array([0.35, 0.75, 0.55]); L = L / np.linalg.norm(L)
    sh = 0.42 + 0.58 * np.abs(n @ L)
    zb = np.full((S, S), -1e18)
    for i in range(len(tri)):
        x0, x1 = int(max(0, math.floor(X[i].min()))), int(min(S - 1, math.ceil(X[i].max())))
        y0, y1 = int(max(0, math.floor(Y[i].min()))), int(min(S - 1, math.ceil(Y[i].max())))
        if x1 < x0 or y1 < y0:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        ax, ay, bx, by, cx2, cy2 = X[i, 0], Y[i, 0], X[i, 1], Y[i, 1], X[i, 2], Y[i, 2]
        d = (by - cy2) * (ax - cx2) + (cx2 - bx) * (ay - cy2)
        if abs(d) < 1e-12:
            continue
        w0 = ((by - cy2) * (xs - cx2) + (cx2 - bx) * (ys - cy2)) / d
        w1 = ((cy2 - ay) * (xs - cx2) + (ax - cx2) * (ys - cy2)) / d
        w2 = 1 - w0 - w1
        m = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
        if not m.any():
            continue
        z = w0 * Z[i, 0] + w1 * Z[i, 1] + w2 * Z[i, 2]
        sub = zb[y0:y1 + 1, x0:x1 + 1]
        m &= z > sub
        sub[m] = z[m]
        img[y0:y1 + 1, x0:x1 + 1][m] = np.clip(col[i] * sh[i], 0, 1)
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.text((4, 3), os.path.basename(p)[:34], fill=(255, 255, 255))
    d.text((4, S - 14), '%d Dreiecke, %.2fx%.2fx%.2f' % (len(tri), size[0], size[1], size[2]), fill=(255, 255, 210))
    return im


if __name__ == '__main__':
    aus, S, dateien = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
    spalten = min(6, len(dateien)); zeilen = (len(dateien) + spalten - 1) // spalten
    blatt = Image.new('RGB', (spalten * S, zeilen * S), (30, 30, 30))
    for k, p in enumerate(dateien):
        blatt.paste(rendere(p, S), ((k % spalten) * S, (k // spalten) * S))
    blatt.save(aus)
    print('geschrieben', aus, blatt.size)
