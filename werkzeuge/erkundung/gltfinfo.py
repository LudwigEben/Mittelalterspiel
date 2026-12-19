# Liest .gltf/.glb und gibt Kennzahlen aus: Dreiecke, Meshes, Materialien, Texturen (URIs), Animationen, Skins.
import json, struct, sys, os
def lade(p):
    b = open(p, 'rb').read()
    if b[:4] == b'glTF':
        l = struct.unpack('<I', b[12:16])[0]
        return json.loads(b[20:20+l].decode('utf-8'))
    return json.loads(b.decode('utf-8'))
for p in sys.argv[1:]:
    try:
        g = lade(p)
    except Exception as e:
        print('%s: FEHLER %s' % (os.path.basename(p), e)); continue
    acc = g.get('accessors', [])
    tri = 0; vert = 0
    for m in g.get('meshes', []):
        for pr in m.get('primitives', []):
            mode = pr.get('mode', 4)
            pos = pr.get('attributes', {}).get('POSITION')
            if pos is not None: vert += acc[pos]['count']
            if mode == 4:
                if 'indices' in pr: tri += acc[pr['indices']]['count'] // 3
                elif pos is not None: tri += acc[pos]['count'] // 3
    imgs = [i.get('uri', '(eingebettet %s)' % i.get('mimeType', '?')) for i in g.get('images', [])]
    imgs = [u if not u.startswith('data:') else '(data-URI)' for u in imgs]
    bufs = [bf.get('uri', '(GLB)') for bf in g.get('buffers', [])]
    bufs = [u if not u.startswith('data:') else '(data-URI)' for u in bufs]
    anims = [a.get('name', '?') for a in g.get('animations', [])]
    mats = [m.get('name', '?') for m in g.get('materials', [])]
    ext = g.get('extensionsUsed', [])
    print('%s | %d B | Dreiecke %d | Ecken %d | Meshes %d | Knoten %d | Mat %d %s | Bilder %s | Puffer %s | Skins %d | Anim %d %s | Ext %s | %s' % (
        os.path.basename(p), os.path.getsize(p), tri, vert, len(g.get('meshes', [])), len(g.get('nodes', [])), len(mats), mats[:6], imgs[:6], bufs[:2],
        len(g.get('skins', [])), len(anims), anims[:14], ext, g.get('asset', {}).get('generator', '')))
