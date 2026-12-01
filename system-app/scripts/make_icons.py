"""Generate the app icon, adaptive icon layers, splash and favicon in the System style.
Run from the app folder: python3 scripts/make_icons.py"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = 'node_modules/@expo-google-fonts/russo-one/400Regular/RussoOne_400Regular.ttf'
BG, CY = (4, 6, 12), (79, 216, 255)


def glow_bg(size):
    im = Image.new('RGB', (size, size), BG)
    g = Image.new('L', (size, size), 0)
    ImageDraw.Draw(g).ellipse([size * .1, size * .05, size * .9, size * .85], fill=150)
    g = g.filter(ImageFilter.GaussianBlur(size * .14))
    im.paste(Image.new('RGB', (size, size), (13, 50, 90)), (0, 0), g)
    v = Image.new('L', (size, size), 0)
    ImageDraw.Draw(v).ellipse([size * .55, size * .6, size * 1.2, size * 1.2], fill=110)
    v = v.filter(ImageFilter.GaussianBlur(size * .12))
    im.paste(Image.new('RGB', (size, size), (40, 18, 80)), (0, 0), v)
    return im


def symbol(size, scale=1.0, color=CY, glow=True):
    """Transparent layer: window frame with corner brackets and a big '!'."""
    lay = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    c, w = size / 2, size * .30 * scale
    box = [c - w, c - w, c + w, c + w]
    lw = max(2, int(size * .012 * scale))
    d.rounded_rectangle(box, radius=size * .03 * scale, outline=color + (255,), width=lw)
    k, o, bw = size * .07 * scale, size * .022 * scale, max(3, int(size * .02 * scale))
    x0, y0, x1, y1 = box[0] - o, box[1] - o, box[2] + o, box[3] + o
    d.line([(x0, y0 + k), (x0, y0), (x0 + k, y0)], fill=color + (255,), width=bw)
    d.line([(x1, y1 - k), (x1, y1), (x1 - k, y1)], fill=color + (255,), width=bw)
    font = ImageFont.truetype(FONT, int(size * .42 * scale))
    tb = d.textbbox((0, 0), '!', font=font)
    d.text((c - (tb[0] + tb[2]) / 2, c - (tb[1] + tb[3]) / 2), '!', font=font, fill=(230, 246, 255, 255))
    if not glow:
        return lay
    blur = lay.filter(ImageFilter.GaussianBlur(size * .025))
    tint = Image.new('RGBA', (size, size), color + (0,))
    tint.putalpha(blur.getchannel('A'))
    out = Image.alpha_composite(tint, tint)
    return Image.alpha_composite(out, lay)


def compose(bg, lay):
    im = bg.convert('RGBA')
    return Image.alpha_composite(im, lay)


icon = compose(glow_bg(1024), symbol(1024, 1.0))
icon.convert('RGB').save('assets/icon.png')
# Android adaptive: content must sit inside the central 66% safe zone
symbol(1024, .78).save('assets/android-icon-foreground.png')
glow_bg(1024).save('assets/android-icon-background.png')
mono = symbol(432, .78, color=(255, 255, 255), glow=False)
white = Image.new('RGBA', mono.size, (255, 255, 255, 0)); white.putalpha(mono.getchannel('A'))
white.save('assets/android-icon-monochrome.png')
symbol(1024, 1.0).save('assets/splash-icon.png')
icon.resize((48, 48), Image.LANCZOS).save('assets/favicon.png')
print('icons written')
