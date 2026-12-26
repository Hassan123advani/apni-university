"""Makes the picture that WhatsApp and Facebook show for a shared link: one for each topic and subject.
Usage: python cards.py <frontend folder>      (needs Pillow; run build.py first)"""
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
web = sys.argv[1]; out = f'{web}/public/img/share'; os.makedirs(out, exist_ok=True); W, H, GOLD = 1200, 630, '#ffb547'
topics = json.load(open(f'{web}/src/data/topics.json', encoding='utf8')); subjects = {s['id']: s for s in json.load(open(f'{web}/src/data/catalog.json', encoding='utf8'))}
def font(size): return ImageFont.truetype(f'{web}/public/fonts/head.ttf', size)
def lines(d, text, f, width):
    rows = ['']
    for w in text.split():
        t = f'{rows[-1]} {w}'.strip()
        if d.textlength(t, f) <= width: rows[-1] = t
        else: rows.append(w)
    return rows
shade = Image.new('L', (1, H)); [shade.putpixel((0, y), int(255 * min(1, max(0, (y - 170) / 330)) * .94)) for y in range(H)]; shade = shade.resize((W, H))
def card(src, title, small, name, play):
    im = Image.open(src).convert('RGB'); k = max(W / im.width, H / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x, y = (im.width - W) // 2, (im.height - H) // 2; im = im.crop((x, y, x + W, y + H))
    im.paste(Image.new('RGB', (W, H), '#0a1230'), (0, 0), shade); d = ImageDraw.Draw(im); size = 76
    while len(rows := lines(d, title, font(size), 880)) > 2 and size > 46: size -= 4
    y = H - 60 - len(rows) * size * 1.08
    d.text((60, y - 54), small, font=font(32), fill='#c9d4fb')
    for r in rows: d.text((60, y), r, font=font(size), fill='white'); y += size * 1.08
    mark = 'Apni University'; w = d.textlength(mark, font(34)); d.rounded_rectangle((44, 40, 44 + w + 44, 104), 18, fill='#0c1533'); d.text((66, 51), mark, font=font(34), fill='white')
    if play: cx, cy = W - 120, H - 120; d.ellipse((cx - 58, cy - 58, cx + 58, cy + 58), fill=GOLD); d.polygon([(cx - 17, cy - 27), (cx - 17, cy + 27), (cx + 29, cy)], fill='#0c1533')
    im.save(f'{out}/{name}.jpg', quality=80, optimize=True, progressive=True)
for i, title in topics.items(): card(f'{web}/public/img/topics/{i}.webp', title, subjects[i.split('.')[0]]['name'], i, True)
for i, s in subjects.items(): card(f'{web}/public/img/subjects/{i}.webp', s['name'], f"BSCS, {s['topics']} topics", i, False)
print(len(topics) + len(subjects), 'pictures')
