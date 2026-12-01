"""vlog 封面：把學習場景 v1（像素風）的筆電貼紙換成 8 區圖示。

基底：Lonck 2026-12-01 傳的 scene-v1-upscaled.jpg（2560×1429，AI 原圖 256 寬、他自行放大）。
貼紙上 AI 畫了 Python 官方 logo ⇒ 先用白色圓蓋掉，再貼各區圖示。
圖示先縮到小尺寸再用最近鄰放大，做出跟場景一致的像素感。

用法：python make_covers.py probe   # 量貼紙位置
      python make_covers.py build   # 產 8 張
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

BASE = Path.home() / "AIAgent/vlog/design/character/scene-v1-upscaled.jpg"
ICONS = Path.home() / ".hermes/cache/scratch/stickers"
OUT = Path.home() / "AIAgent/vlog/docs/public/img/covers"
AREAS = ["javascript", "typescript", "vue", "scss", "tailwind", "ai", "python", "stock"]


def probe():
    im = Image.open(BASE).convert("RGB")
    px = im.load()
    xs, ys = [], []
    for y in range(780, 1220, 2):
        for x in range(640, 1080, 2):
            r, g, b = px[x, y]
            if r > 225 and g > 225 and b > 225:
                xs.append(x)
                ys.append(y)
    print(len(xs), min(xs), max(xs), min(ys), max(ys))
    for pt in [(650, 900), (1050, 900), (800, 1200), (855, 1003)]:
        print(pt, px[pt])


def build(cx, cy, r):
    OUT.mkdir(parents=True, exist_ok=True)
    base = Image.open(BASE).convert("RGB")
    W, H = base.size
    # 先蓋掉原貼紙：白色圓（含原本的白邊範圍）
    clean = base.copy()
    ImageDraw.Draw(clean).ellipse((cx - r, cy - r, cx + r, cy + r), fill=(246, 246, 244))
    for area in AREAS:
        img = clean.copy()
        icon = Image.open(ICONS / f"{area}.png").convert("RGBA")
        size = int(r * 1.25)
        # 像素化：縮到 18×18 再最近鄰放大
        small = icon.resize((18, 18), Image.LANCZOS)
        pix = small.resize((size, size), Image.NEAREST)
        img.paste(pix, (cx - size // 2, cy - size // 2), pix)
        # 裁成 16:9 再縮成 1280×720
        tw = int(H * 16 / 9)
        left = (W - tw) // 2
        img = img.crop((left, 0, left + tw, H)).resize((1280, 720), Image.LANCZOS)
        img.save(OUT / f"{area}.jpg", quality=86)
        print(area, (OUT / f"{area}.jpg").stat().st_size)


if __name__ == "__main__":
    if sys.argv[1] == "probe":
        probe()
    else:
        build(int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]))
