"""Assemble exact Blender inspection renders; this is not concept artwork.
python3 tools/helmet-fit/contact_sheet.py RENDER_DIRECTORY OUTPUT_WEBP
"""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

source, target = map(Path, sys.argv[1:])
rows = [('gladiator', 'Gladyatör'), ('knights', 'Şövalye'), ('winged', 'Kanatlı'),
        ('roman', 'Roma'), ('sylvain_helmet', 'Vizörlü'), ('viking_helmet', 'Viking'),
        ('steel_helmet', 'Çelik')]
views = [('front', 'Ön'), ('side', 'Yan'), ('back', 'Arka')]
width, height, top = 350, 350, 80
sheet = Image.new('RGB', (width*3, top+height*len(rows)), '#eeede9')
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype('DejaVuSans.ttf', 17)
draw.text((16, 10), 'MİĞFER UYUMU / SABİT DURUŞ KONTROLÜ', font=font, fill='#252525')
draw.text((16, 35), 'Gerçek Male Muscle geometrisi; tam nötr beden ve boyun dahil.', font=font, fill='#454545')
draw.text((16, 57), 'Nötr inceleme malzemesi. Oyun içi ekran görüntüsü değildir.', font=font, fill='#454545')
for row, (identifier, label) in enumerate(rows):
    for col, (view, direction) in enumerate(views):
        image = Image.open(source / f'{identifier}-{view}.png').convert('RGB')
        image.thumbnail((width, height-25), Image.Resampling.LANCZOS)
        x, y = col*width, top+row*height
        draw.text((x+10, y+2), f'{label} / {direction}', font=font, fill='#252525')
        sheet.paste(image, (x+(width-image.width)//2, y+25))
target.parent.mkdir(parents=True, exist_ok=True)
sheet.save(target, quality=90)
