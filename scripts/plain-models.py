"""Copies of two ready 3D models without the Dorma artwork, for sites of other companies (the ready site kits):
plain-paper-bag.glb and plain-gift-box.glb. The printed surface keeps its ARTWORK_ name, so a logo or picture can go on it.
Run: python3 scripts/plain-models.py, then node scripts/agency-models-stills.mjs "" plain-   (their still pictures). Needs Pillow."""
import io, json, os, struct
from PIL import Image
DIR = os.path.join(os.path.dirname(__file__), '..', 'public', 'library', '3d-models')
GREY = {'Woven dark blue cotton cord': [0.09, 0.08, 0.07, 1], 'Dorma cyan blue': [0.62, 0.58, 0.5, 1]}

def plain(src, out):
    d = open(os.path.join(DIR, src + '.glb'), 'rb').read()
    n = struct.unpack('<I', d[12:16])[0]
    j, body = json.loads(d[20:20 + n]), d[28 + n:]
    pic = io.BytesIO(); Image.new('RGB', (8, 8), '#f6f3ec').save(pic, 'JPEG', quality=95)
    at, data, views = j['images'][0]['bufferView'], b'', []
    for i, v in enumerate(j['bufferViews']):
        o = v.get('byteOffset', 0)
        part = pic.getvalue() if i == at else body[o:o + v['byteLength']]
        views.append({**v, 'byteOffset': len(data), 'byteLength': len(part)})
        data += part + b'\0' * (-len(part) % 4)
    j['bufferViews'], j['buffers'], j['images'][0]['name'] = views, [{'byteLength': len(data)}], 'plain'
    for m in j['materials']:
        if m['name'] in GREY:
            m['pbrMetallicRoughness']['baseColorFactor'] = GREY[m['name']]; m['name'] = 'Plain colour'
    text = json.dumps(j, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
    file = struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(data)) + struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(data), 0x004E4942) + data
    open(os.path.join(DIR, out + '.glb'), 'wb').write(file); print(out, len(file))

plain('branded-paper-bag', 'plain-paper-bag')
plain('premium-rigid-gift-box', 'plain-gift-box')
