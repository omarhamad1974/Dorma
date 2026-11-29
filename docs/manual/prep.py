"""Turn the screenshots into the JPEGs the manual uses: screenshots/shots/*.png -> img/*.jpg,
copy extra/*.jpg (pictures taken in feature work, kept in the repository) and the logo, and make the phone trio."""
import glob, os, shutil
from PIL import Image
os.makedirs('img', exist_ok=True)
def save(im, name):
    im = im.convert('RGB')
    if im.width > 1800: im = im.resize((1800, round(im.height * 1800 / im.width)), Image.LANCZOS)
    im.save('img/' + name + '.jpg', quality=84, optimize=True)
for f in glob.glob('screenshots/shots/*.png'): save(Image.open(f), os.path.basename(f)[:-4])
for f in glob.glob('extra/*.jpg'): shutil.copy(f, 'img/')
shutil.copy('../../public/brand/dorma-logo.png', 'img/dorma-logo.png')
ims = [Image.open('screenshots/shots/' + n + '.png').convert('RGB') for n in ['67-phone-editor', '68-phone-more', '66-phone-start']]
w, h, g = ims[0].width, max(i.height for i in ims), 60
t = Image.new('RGB', (w * 3 + g * 2, h), 'white')
for i, im in enumerate(ims): t.paste(im, (i * (w + g), 0))
t.thumbnail((2000, 2000)); t.save('img/p-phone-trio.jpg', quality=84, optimize=True)
print(len(glob.glob('img/*.jpg')), 'pictures')
