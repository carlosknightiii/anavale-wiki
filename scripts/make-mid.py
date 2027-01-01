#!/usr/bin/env python3
"""Make the missing 800px copies that wiki cards load (see docs/egress.md).

  python3 scripts/make-mid.py

For every picture in media/world-images/t1/ that can appear on a large card and
has no copy in t1-mid/. Run it after mirror-pictures.mjs copy. Needs Pillow."""
import shutil
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent.parent / 'media/world-images'
SKIP = {'items', 'spells', 'battle-map-assets'}  # never shown on large cards


def make_mid(source):
    dest = root / 't1-mid' / source.relative_to(root / 't1')
    dest.parent.mkdir(parents=True, exist_ok=True)
    picture = Image.open(source)
    if max(picture.size) <= 800:
        shutil.copyfile(source, dest)
        return dest
    picture = picture.convert('RGBA' if picture.has_transparency_data else 'RGB')
    picture.thumbnail((800, 800), Image.LANCZOS)
    # Keep the source's format, so the file matches its name
    options = {'.png': ('PNG', {'optimize': True}),
               '.jpg': ('JPEG', {'quality': 80}), '.jpeg': ('JPEG', {'quality': 80})}
    kind, extra = options.get(dest.suffix.lower(), ('WEBP', {'quality': 80}))
    if kind == 'JPEG':
        picture = picture.convert('RGB')
    picture.save(dest, kind, **extra)
    if dest.stat().st_size > source.stat().st_size:
        shutil.copyfile(source, dest)
    return dest


if __name__ == '__main__':
    made = 0
    for source in sorted((root / 't1').rglob('*')):
        inside = source.relative_to(root / 't1')
        if source.is_file() and inside.parts[0] not in SKIP and not (root / 't1-mid' / inside).exists():
            make_mid(source)
            made += 1
    print(f'made {made} copies')
