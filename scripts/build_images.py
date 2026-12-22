#!/usr/bin/env python3
"""Make the small AVIF/WebP files the site serves from the originals in src/images.
Needs: pip install pillow pillow-avif-plugin. Run only when an original changes."""
from pathlib import Path
from PIL import Image
import pillow_avif  # noqa: F401  registers AVIF
R=Path(__file__).resolve().parents[1]; SRC=R/'src/images'; OUT=R/'public/img'; OUT.mkdir(exist_ok=True)
COVER=(200,320,480,640)
SIZES={'japan-anthology':(200,320,480,640,900),'japan-landscape':(480,720,1024),'ux-is-dead-long-live-ux':(320,480,700),
 'portrait-cutout':(240,440),'hero-ux-japan':(900,1672),'passport-japan':(400,780),'passport-china':(400,780),'passport-thailand':(400,780),
 'th-chat':(200,360,585),'zh-chat':(200,360,585),'ja-chat':(200,360,585),'ko-chat':(200,360,585),'th-face':(200,360,585),'th-phrases':(360,585)}
QUALITY={'hero-ux-japan':48,'japan-landscape':48}
for f in sorted(SRC.iterdir()):
    im=Image.open(f); im=im.convert('RGBA' if 'A' in im.mode else 'RGB')
    widths=sorted({min(w,im.width) for w in SIZES.get(f.stem,COVER)})
    at=lambda w:im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    for w in widths:
        t=OUT/f'{f.stem}-{w}.avif'
        if not t.exists() or t.stat().st_mtime<f.stat().st_mtime: at(w).save(t,quality=QUALITY.get(f.stem,52),speed=3)
    fb=min((w for w in widths if w>=480),default=widths[-1])
    at(fb).save(OUT/f'{f.stem}.webp',quality=68,method=6)
