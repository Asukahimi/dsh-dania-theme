# -*- coding: utf-8 -*-
"""生成吉祥物用的动画 WebP（打进 bundle 的那一张）。

界面里显示尺寸约 152px，按 2x 屏留到 384px 源图。
method=4 比 6 快得多，体积略大；这里先看实际数字再决定要不要压更狠。
"""
import os, sys
import numpy as np
from PIL import Image, ImageSequence

SRC = r"C:\Users\LUNAYS\Pictures\达妮娅-官方图\06-品牌联动官方美术\12_达妮娅-雷蛇联动表情1.gif"
ROOT = r"C:\Users\LUNAYS\Documents\deepseek-harness\默认工作区\dsh-dania-theme"
ASSETS = os.path.join(ROOT, "assets")
os.makedirs(ASSETS, exist_ok=True)

SIDE = int(sys.argv[1]) if len(sys.argv) > 1 else 384
QUALITY = int(sys.argv[2]) if len(sys.argv) > 2 else 80

im = Image.open(SRC)
frames, durs = [], []
for f in ImageSequence.Iterator(im):
    durs.append(max(60, int(f.info.get("duration", 100))))
    frames.append(f.convert("RGBA").resize((SIDE, SIDE), Image.LANCZOS))

out = os.path.join(ASSETS, "mascot.webp")
frames[0].save(out, format="WEBP", save_all=True, append_images=frames[1:],
               duration=durs, loop=0, lossless=False, quality=QUALITY, method=4)
print(f"side={SIDE} quality={QUALITY} frames={len(frames)} "
      f"bytes={os.path.getsize(out)} ({os.path.getsize(out)//1024}KB)")
print("base64 inflates to about", round(os.path.getsize(out) * 4 / 3 / 1024), "KB in the bundle")
