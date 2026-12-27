"""The agency objects (public/library/3d-models/agency-*.webp) in one champagne colour, for the Agency template of the
company profile PDF. Same shades as src/studio/modeltone.js. Run from the repo root: python3 scripts/profile-stills.py"""
import glob, os
from PIL import Image

MID = (0xd8, 0xc3, 0xa0); MIDDLE = 0.75
DARK = tuple(round(v * 0.16) for v in MID); LIGHT = tuple(round(v + (255 - v) * 0.72) for v in MID)
lut = []
for c in range(3):
    for i in range(256):
        y = i / 255
        a, b, k = (DARK[c], MID[c], y / MIDDLE) if y < MIDDLE else (MID[c], LIGHT[c], (y - MIDDLE) / (1 - MIDDLE))
        lut.append(round(a + (b - a) * k))
os.makedirs('public/profile', exist_ok=True)
for f in sorted(glob.glob('public/library/3d-models/agency-*.webp')):
    im = Image.open(f).convert('RGBA'); alpha = im.getchannel('A'); grey = im.convert('RGB').convert('L')
    out = Image.merge('RGB', (grey, grey, grey)).point(lut); out.putalpha(alpha)
    out.save('public/profile/' + os.path.basename(f), quality=88, method=6)
