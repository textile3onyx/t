"""홈 화면에 추가했을 때 보일 아이콘을 내 캐릭터 그림에서 만든다.

쓰는 법: python3 tools/make-icons.py  (Pillow 필요)
heroes_sheet의 내 캐릭터를 바꾼 뒤에만 다시 돌린다. 결과는 public/icons/에 덮어쓴다.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DST = ROOT / 'public/icons'
NIGHT, TILE, GOLD = (8, 12, 26), (24, 34, 63), (212, 162, 76)
SIZE = 512


def main() -> None:
    sheet = Image.open(ROOT / 'art/sprites/heroes_sheet.png').convert('RGBA')
    hero = sheet.crop((0, 0, sheet.width // 2, sheet.height // 2))
    hero = hero.crop(hero.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox())
    # 기기가 둥글게 오려도 얼굴이 남도록 가운데 80% 안에 담는다.
    scale = SIZE * 0.72 / max(hero.size)
    hero = hero.resize((round(hero.width * scale), round(hero.height * scale)), Image.LANCZOS)
    icon = Image.new('RGBA', (SIZE, SIZE), (*NIGHT, 255))
    for y in range(SIZE):
        t = 1 - y / SIZE
        icon.paste(tuple(round(n + (k - n) * t) for n, k in zip(NIGHT, TILE)) + (255,), (0, y, SIZE, y + 1))
    icon.paste((*GOLD, 255), (0, SIZE - 14, SIZE, SIZE))
    icon.alpha_composite(hero, ((SIZE - hero.width) // 2, round(SIZE * 0.5 - hero.height / 2)))
    DST.mkdir(parents=True, exist_ok=True)
    for size in (180, 192, 512):
        icon.convert('RGB').resize((size, size), Image.LANCZOS).save(DST / f'icon-{size}.png', optimize=True)


main()
