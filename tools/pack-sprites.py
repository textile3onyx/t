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
# 칸을 넘나들거나 옅은 막이 낀 채로 받은 시트. 그림을 덩어리째 찾아 제 칸 한가운데로 옮겨 담는다. (열, 행)
GRIDS = {
    'bosses_sheet': (2, 2), 'yokai_wild': (2, 2), 'yokai_haunt': (2, 2), 'allies_sheet': (2, 2), 'item_icons': (4, 4),
    'allies_ur': (2, 2), 'allies_ssr': (3, 2), 'allies_a': (3, 3), 'allies_b': (3, 3), 'allies_c': (3, 3),
}
# 지역 배경. bg_night와 같은 구도(하늘·건물, 그 아래 돌마당 한 줄)여야 한다.
SCENES = ['bg_frost', 'bg_fungal', 'bg_cathedral', 'bg_abyss']
# 이보다 작은 덩어리는 생성 도구가 남긴 티끌로 보고 버린다(픽셀 수).
DUST = 8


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


def blobs(mask: np.ndarray) -> np.ndarray:
    """이어진 덩어리마다 같은 번호를 매긴다(대각선도 이어진 것으로 본다). 바탕은 0."""
    h = mask.shape[0]
    labels = np.zeros(mask.shape, np.int32)
    parent = [0]

    def find(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    above: list[tuple[int, int, int]] = []
    for y in range(h):
        edges = np.flatnonzero(np.diff(np.concatenate(([0], mask[y].astype(np.int8), [0]))))
        row: list[tuple[int, int, int]] = []
        for x0, x1 in zip(edges[::2].tolist(), edges[1::2].tolist()):
            cur = 0
            for p0, p1, pid in above:
                if p0 <= x1 and x0 <= p1:
                    root = find(pid)
                    if cur == 0:
                        cur = root
                    elif root != cur:
                        lo, hi = min(root, cur), max(root, cur)
                        parent[hi] = lo
                        cur = lo
            if cur == 0:
                parent.append(len(parent))
                cur = len(parent) - 1
            labels[y, x0:x1] = cur
            row.append((x0, x1, cur))
        above = row
    return np.array([find(i) for i in range(len(parent))], np.int32)[labels]


def settle(name: str, cols: int, rows: int) -> None:
    """그림 하나가 칸 하나에 온전히 들어가도록 다시 앉힌다. 가장자리는 반투명 없이 딱 끊는다."""
    a = np.array(Image.open(SRC / f'{name}.png').convert('RGBA'))
    solid = a[..., 3] >= 128
    a[..., 3] = np.where(solid, 255, 0)
    a[~solid] = 0
    h, w = solid.shape
    ch, cw = h // rows, w // cols
    lab = blobs(solid)
    n = int(lab.max()) + 1
    ys, xs = np.nonzero(lab)
    ids = lab[ys, xs]
    area = np.bincount(ids, minlength=n)
    cx = np.bincount(ids, xs, n) / np.maximum(area, 1)
    cy = np.bincount(ids, ys, n) / np.maximum(area, 1)
    x0, y0 = np.full(n, w), np.full(n, h)
    x1, y1 = np.zeros(n, np.int64), np.zeros(n, np.int64)
    np.minimum.at(x0, ids, xs)
    np.minimum.at(y0, ids, ys)
    np.maximum.at(x1, ids, xs)
    np.maximum.at(y1, ids, ys)
    live = [i for i in range(1, n) if area[i] >= DUST]
    # 칸마다 가장 큰 덩어리가 그 칸의 주인이다. 불티·눈송이 같은 부스러기는 가장 가까운 주인을 따라간다.
    owner: dict[int, int] = {}
    for i in live:
        cell = min(rows - 1, int(cy[i] // ch)) * cols + min(cols - 1, int(cx[i] // cw))
        if cell not in owner or area[i] > area[owner[cell]]:
            owner[cell] = i
    if len(owner) != cols * rows:
        raise SystemExit(f'{name}: 그림이 {len(owner)}개뿐입니다. {cols}×{rows}칸을 채워야 합니다.')
    home = np.full(n, -1)
    for i in live:
        def gap(cell: int) -> float:
            o = owner[cell]
            dx = max(x0[o] - x1[i], x0[i] - x1[o], 0)
            dy = max(y0[o] - y1[i], y0[i] - y1[o], 0)
            return float(np.hypot(dx, dy))
        home[i] = min(owner, key=gap)
    for cell, o in owner.items():
        home[o] = cell
    out = np.zeros_like(a)
    where = home[lab]
    for cell in range(cols * rows):
        mine = where == cell
        py, px = np.nonzero(mine)
        top, left, bh, bw = py.min(), px.min(), py.max() - py.min() + 1, px.max() - px.min() + 1
        if bh > ch or bw > cw:
            raise SystemExit(f'{name}: {cell}번 그림({bw}×{bh})이 칸({cw}×{ch})보다 큽니다.')
        part = a[top:top + bh, left:left + bw].copy()
        part[~mine[top:top + bh, left:left + bw]] = 0
        oy = (cell // cols) * ch + (ch - bh) // 2
        ox = (cell % cols) * cw + (cw - bw) // 2
        out[oy:oy + bh, ox:ox + bw] = part
    Image.fromarray(out).save(DST / f'{name}.webp', lossless=True, quality=60, method=6)


if __name__ == '__main__':
    DST.mkdir(parents=True, exist_ok=True)
    for sheet in SHEETS:
        pack(sheet)
    for sheet, (cols, rows) in GRIDS.items():
        settle(sheet, cols, rows)
    bg = Image.open(SRC / 'bg_night.jpg')
    bg.resize((1792, round(1792 * bg.height / bg.width)), Image.LANCZOS).save(DST / 'bg_night.webp', quality=88, method=6)
    for scene in SCENES:
        Image.open(SRC / f'{scene}.png').convert('RGB').save(DST / f'{scene}.webp', quality=88, method=6)
    for f in sorted(DST.glob('*.webp')):
        print(f.name, Image.open(f).size, f.stat().st_size // 1024, 'KB')
