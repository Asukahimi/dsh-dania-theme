# -*- coding: utf-8 -*-
"""把 4 个达妮娅表情 GIF 做成 UI 贴纸：取动作最舒展的中间帧 + 白边 + 静态 WebP。

为什么加白边：vesna 那六张贴纸本身带白描边，贴在侧栏/按钮上任何底色都清楚；
达妮娅官方图是普通 Q 版立绘（透明底、无描边），直接贴上去边缘会糊。
白边用 alpha 通道膨胀实现（不做抠图）。

输出 assets/sticker-0..3.webp（384px，索引对齐 src/art.js 里的挂载位置）。
顺带出一张 preview 供人眼确认。
"""
import os, glob
import numpy as np
from PIL import Image, ImageFilter, ImageSequence

SRC = r"C:\Users\LUNAYS\Pictures\达妮娅-官方图\06-品牌联动官方美术"
ROOT = r"C:\Users\LUNAYS\Documents\deepseek-harness\默认工作区\dsh-dania-theme"
ASSETS = os.path.join(ROOT, "assets")
WORK = os.path.join(ROOT, "work")
os.makedirs(ASSETS, exist_ok=True)

# 索引 = art.js 里的挂载位置，顺序是刻意排的
PLAN = [
    ("14", "比耶", "新会话按钮头像"),      # 0
    ("13", "吃甜点", "主页欢迎区"),        # 1
    ("12", "举道具", "添加文件按钮悬停"),  # 2
    ("15", "气鼓鼓", "负面评价悬停"),      # 3
]

SIDE = 384
EDGE = 7          # 白边膨胀核（奇数），512px 下约 3px

def outline(im):
    """alpha 膨胀做白边，再叠回原图。"""
    a = im.split()[3]
    grown = a.filter(ImageFilter.MaxFilter(EDGE))
    plate = Image.new("RGBA", im.size, (255, 255, 255, 255))
    plate.putalpha(grown)
    return Image.alpha_composite(plate, im)

made = []
for idx, (tag, name, where) in enumerate(PLAN):
    cands = glob.glob(os.path.join(SRC, f"{tag}_*.gif"))
    if not cands:
        print(f"!! 找不到 {tag}_*.gif")
        continue
    im = Image.open(cands[0])
    n = getattr(im, "n_frames", 1)
    im.seek(n // 2)                       # 中间帧：动作最舒展
    fr = im.convert("RGBA").resize((SIDE, SIDE), Image.LANCZOS)
    fr = outline(fr)
    out = os.path.join(ASSETS, f"sticker-{idx}.webp")
    fr.save(out, format="WEBP", quality=88, method=6)
    made.append((idx, name, where, os.path.getsize(out)))

for idx, name, where, size in made:
    print(f"sticker-{idx}  {name:6s} -> {where:14s} {size//1024}KB")

# 预览：棋盘格底，确认白边和透明
CELL = 200
sheet = Image.new("RGB", (CELL * 4 + 50, CELL + 20), (58, 56, 78))
for yy in range(0, sheet.height, 16):
    for xx in range(0, sheet.width, 16):
        if ((yy // 16) + (xx // 16)) % 2 == 0:
            for y in range(yy, min(yy + 16, sheet.height)):
                for x in range(xx, min(xx + 16, sheet.width)):
                    sheet.putpixel((x, y), (86, 83, 112))
for idx, *_ in made:
    im = Image.open(os.path.join(ASSETS, f"sticker-{idx}.webp")).convert("RGBA")
    im.thumbnail((CELL, CELL), Image.LANCZOS)
    sheet.paste(im, (idx * CELL + 10 + (CELL - im.width) // 2, 10 + (CELL - im.height) // 2), im)
prev = os.path.join(WORK, "sticker-ui-preview.png")
sheet.save(prev)
print("preview:", prev)
