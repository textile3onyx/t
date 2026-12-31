"""art/sprites의 원본 시트를 게임이 쓰는 가벼운 webp로 옮긴다.

쓰는 법: python3 tools/pack-sprites.py  (Pillow, numpy 필요)
원본을 바꾼 뒤에만 다시 돌린다. 결과는 public/sprites/에 덮어쓴다.
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC, DST = ROOT / 'art/sprites', ROOT / 'public/sprites'
SHEETS = ['heroes_sheet', 'monsters_sheet', 'smear_vfx', 'forge_props', 'gear_icons']


def pack(name: str) -> None:
    a = np.array(Image.open(SRC / f'{name}.png').convert('RGBA'))
    a[a[..., 3] < 8] = 0
    if name == 'gear_icons':
        # 세 칸으로 나눠떨어지지 않는 폭이라 칸마다 여백을 더해 정수로 맞춘다.
        w = a.shape[1]
        cell = -(-w // 6) * 2
        wide = np.zeros((a.shape[0], cell * 3, 4), np.uint8)
        for c in range(3):
            x0, x1 = round(c * w / 3), round((c + 1) * w / 3)
            wide[:, c * cell:c * cell + (x1 - x0)] = a[:, x0:x1]
        a = wide
    half = Image.fromarray(a).convert('RGBa').resize((a.shape[1] // 2, a.shape[0] // 2), Image.BOX).convert('RGBA')
    b = np.array(half)
    b[b[..., 3] < 8] = 0
    Image.fromarray(b).save(DST / f'{name}.webp', lossless=True, quality=60, method=6)


if __name__ == '__main__':
    DST.mkdir(parents=True, exist_ok=True)
    for sheet in SHEETS:
        pack(sheet)
    bg = Image.open(SRC / 'bg_night.jpg')
    bg.resize((1792, round(1792 * bg.height / bg.width)), Image.LANCZOS).save(DST / 'bg_night.webp', quality=88, method=6)
    for f in sorted(DST.glob('*.webp')):
        print(f.name, Image.open(f).size, f.stat().st_size // 1024, 'KB')
