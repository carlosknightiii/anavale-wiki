#!/usr/bin/env python3
"""Add a new picture straight to the website (see docs/egress.md).

  python3 scripts/add-picture.py <source file> <folder> <entry id>

Writes the picture (1200px at most) and its 800px and 400px copies into media/ under a new
name, so an old copy can never be shown, and prints the address to store.
Commit, publish, check the address loads, then set it on the entry's row.
Needs Pillow (pip install pillow)."""
import re
import sys
import time
from pathlib import Path

from PIL import Image, ImageOps

SITE = 'https://carlosknightiii.github.io/anavale-wiki/'

if len(sys.argv) != 4 or not all(re.fullmatch(r'[a-z0-9][a-z0-9_-]*', a) for a in sys.argv[2:]):
    sys.exit(__doc__)
source, folder, entry = sys.argv[1:]
name = f'{folder}/{entry}-{int(time.time())}.webp'
picture = ImageOps.exif_transpose(Image.open(source))
picture = picture.convert('RGBA' if picture.has_transparency_data else 'RGB')
root = Path(__file__).resolve().parent.parent
for tier, size, quality in (('t1', 1200, 82), ('t1-mid', 800, 80), ('t1-thumb', 400, 75)):
    copy = picture.copy()
    copy.thumbnail((size, size), Image.LANCZOS)
    dest = root / 'media/world-images' / tier / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    copy.save(dest, 'WEBP', quality=quality)
    print(f'{dest.relative_to(root)}  {copy.width}x{copy.height}  {dest.stat().st_size // 1024} KB')
print(f'{SITE}media/world-images/t1/{name}')
