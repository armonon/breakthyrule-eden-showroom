"""Six collage faces for the home page's mystery box (site/mystery-box.mjs): every archive graphic
(images/breakthyrule/graphics/thumb/) as a die-cut sticker, piled at random over each face of a kraft box.
Seeded, so a rerun gives the same box.  python3 tools/site/build-mystery-collage.py"""
import os, random, math
from PIL import Image, ImageFilter, ImageChops, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'images/breakthyrule/graphics/thumb')
OUT = os.path.join(ROOT, 'images/mystery')
S = 720
rnd = random.Random(7)
files = sorted(f for f in os.listdir(SRC) if f.endswith('.webp'))

def sticker(path, size):
    im = Image.open(path).convert('RGBA')
    bb = im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
    if not bb: return None
    im = im.crop(bb); im.thumbnail((size, size), Image.LANCZOS)
    pad = max(4, size // 26)
    canvas = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2))
    canvas.alpha_composite(im, (pad, pad))
    a = canvas.getchannel('A').point(lambda v: 255 if v > 30 else 0)
    edge = a.filter(ImageFilter.MaxFilter(pad * 2 - 1 if pad * 2 % 2 == 0 else pad * 2)).filter(ImageFilter.GaussianBlur(.8))
    out = Image.new('RGBA', canvas.size, (250, 248, 240, 0)); out.putalpha(edge)
    shadow = Image.new('RGBA', canvas.size, (0, 0, 0, 0)); shadow.putalpha(edge.point(lambda v: v * .45))
    shadow = shadow.filter(ImageFilter.GaussianBlur(3))
    base = Image.new('RGBA', (canvas.width + 8, canvas.height + 8))
    base.alpha_composite(shadow, (5, 6)); base.alpha_composite(out, (0, 0)); base.alpha_composite(canvas, (0, 0))
    return base

def kraft():
    im = Image.new('RGB', (S, S), (176, 138, 88)); px = im.load(); r = random.Random(3)
    noise = Image.effect_noise((S, S), 22).convert('L')
    im = Image.composite(Image.new('RGB', (S, S), (150, 112, 66)), im, noise.point(lambda v: max(0, v - 120)))
    d = ImageDraw.Draw(im)
    for _ in range(90):  # fibres
        x, y = r.randrange(S), r.randrange(S); a = r.random() * math.pi; l = r.randrange(8, 40)
        d.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], fill=(130, 96, 55), width=1)
    return im.convert('RGBA')

order = files[:]; rnd.shuffle(order)
per = math.ceil(len(order) / 6)
for k, name in enumerate(['front', 'back', 'left', 'right', 'top', 'bottom']):
    face = kraft()
    mine = order[k * per:(k + 1) * per]
    extra = rnd.sample(files, 40)        # and more on top, so no kraft shows through
    for i, f in enumerate(mine + extra):
        size = rnd.randint(int(S * .2), int(S * .44)) if i < len(mine) else rnd.randint(int(S * .14), int(S * .3))
        st = sticker(os.path.join(SRC, f), size)
        if not st: continue
        st = st.rotate(rnd.uniform(-38, 38), resample=Image.BICUBIC, expand=True)
        face.alpha_composite(st, (rnd.randint(-st.width // 3, S - st.width * 2 // 3), rnd.randint(-st.height // 3, S - st.height * 2 // 3)))
    # a little wear: soft light over the top and darker edges, like printed card
    shade = Image.new('L', (S, S)); ImageDraw.Draw(shade).rectangle([0, 0, S, S], fill=0)
    vign = Image.radial_gradient('L').resize((S, S)).point(lambda v: int(v * .35))
    face = Image.composite(Image.new('RGBA', (S, S), (20, 14, 8, 255)), face, vign)
    face.convert('RGB').save(os.path.join(OUT, f'face-{name}.webp'), 'WEBP', quality=80, method=6)
    print(name, len(mine), 'graphics')
