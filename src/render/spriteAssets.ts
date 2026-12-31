// src/render/spriteAssets.ts
export interface TrimmedSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

/**
 * 격자 셀(cols x rows)에서 (col, row) 영역을 잘라낸 뒤,
 * 셀의 4면 가장자리에서 시작하는 BFS Flood-Fill로 바깥 흰색 배경만 투명(alpha=0) 처리하고
 * 실제 도트 픽셀의 Bounding Box만 타이트하게 크롭하여 반환
 */
export function sliceAndCleanCell(
  img: HTMLImageElement,
  cols: number,
  rows: number,
  col: number,
  row: number,
  flipX = false
): TrimmedSprite {
  const cellW = Math.floor(img.naturalWidth / cols);
  const cellH = Math.floor(img.naturalHeight / rows);
  const sx = col * cellW;
  const sy = row * cellH;

  const temp = document.createElement('canvas');
  temp.width = cellW;
  temp.height = cellH;
  const ctx = temp.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, cellW, cellH, 0, 0, cellW, cellH);

  const imgData = ctx.getImageData(0, 0, cellW, cellH);
  const d = imgData.data;
  const visited = new Uint8Array(cellW * cellH);
  const queue = new Int32Array(cellW * cellH);
  let head = 0, tail = 0;

  const isBgWhite = (idx: number) => {
    const a = d[idx + 3]!;
    if (a < 16) return true;
    const r = d[idx]!, g = d[idx + 1]!, b = d[idx + 2]!;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    return r > 236 && g > 236 && b > 236 && (max - min) < 20;
  };

  const pushIfBg = (x: number, y: number) => {
    if (x < 0 || x >= cellW || y < 0 || y >= cellH) return;
    const p = y * cellW + x;
    if (visited[p]) return;
    if (isBgWhite(p * 4)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < cellW; x++) { pushIfBg(x, 0); pushIfBg(x, cellH - 1); }
  for (let y = 0; y < cellH; y++) { pushIfBg(0, y); pushIfBg(cellW - 1, y); }

  while (head < tail) {
    const p = queue[head++]!;
    d[p * 4 + 3] = 0; // 배경 완전 투명화
    const x = p % cellW, y = (p / cellW) | 0;
    pushIfBg(x + 1, y); pushIfBg(x - 1, y);
    pushIfBg(x, y + 1); pushIfBg(x, y - 1);
  }

  // 비투명 픽셀 Bounding Box 자동 계산
  let minX = cellW, minY = cellH, maxX = 0, maxY = 0;
  for (let y = 0; y < cellH; y++) {
    for (let x = 0; x < cellW; x++) {
      if (d[(y * cellW + x) * 4 + 3]! > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  if (minX > maxX) return { canvas: temp, width: cellW, height: cellH };

  const outW = maxX - minX + 1;
  const outH = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  if (flipX) {
    octx.translate(outW, 0);
    octx.scale(-1, 1);
  }
  octx.drawImage(temp, minX, minY, outW, outH, 0, 0, outW, outH);
  return { canvas: out, width: outW, height: outH };
}

// ── 여섯 장의 시트와 칸 이름 ────────────────────────────────────
export type SheetId = 'bg_night' | 'heroes_sheet' | 'monsters_sheet' | 'smear_vfx' | 'forge_props' | 'gear_icons';

/** 실제 파일 이름(확장자 포함). vite.config.ts가 빌드할 때 public/sprites/를 읽어 채운다. */
declare const __SHEETS__: Partial<Record<SheetId, string>>;
const FILES: Partial<Record<SheetId, string>> = typeof __SHEETS__ === 'undefined' ? {} : __SHEETS__;

interface CellSpec {
  sheet: SheetId;
  cols: number;
  rows: number;
  col: number;
  row: number;
  flipX?: boolean;
  /** 칸 안에서 둥근 한 부분만 쓴다. [가운데 x, 가운데 y, 반지름] / 칸 폭 */
  round?: readonly [number, number, number];
}

const quad = (sheet: SheetId, col: number, row: number, flipX = false): CellSpec => ({ sheet, cols: 2, rows: 2, col, row, flipX });
const icon = (col: number, row: number): CellSpec => ({ sheet: 'gear_icons', cols: 3, rows: 2, col, row });

export const CELLS = {
  dokkaebi: quad('heroes_sheet', 0, 0),
  reaper: quad('heroes_sheet', 1, 0),
  gumiho: quad('heroes_sheet', 0, 1),
  vajra: quad('heroes_sheet', 1, 1),
  oneeye: quad('monsters_sheet', 0, 0),
  skullspear: quad('monsters_sheet', 1, 0),
  blacktiger: quad('monsters_sheet', 0, 1),
  duoksini: quad('monsters_sheet', 1, 1),
  smearFire: quad('smear_vfx', 0, 0),
  smearIce: quad('smear_vfx', 1, 0, true),
  smearThunder: quad('smear_vfx', 0, 1),
  smearAbyss: quad('smear_vfx', 1, 1),
  furnace: quad('forge_props', 0, 0),
  hammer: quad('forge_props', 1, 0),
  bundle: quad('forge_props', 0, 1),
  coins: quad('forge_props', 1, 1),
  coin: { ...quad('forge_props', 1, 1), round: [0.27, 0.598, 0.126] },
  orb: { ...quad('forge_props', 1, 1), round: [0.694, 0.49, 0.118] },
  weapon: icon(0, 0),
  helmet: icon(1, 0),
  armor: icon(2, 0),
  gloves: icon(0, 1),
  boots: icon(1, 1),
  relic: icon(2, 1),
} as const satisfies Record<string, CellSpec>;
export type CellId = keyof typeof CELLS;

const images = new Map<SheetId, HTMLImageElement>();
const cells = new Map<CellId, TrimmedSprite>();

/** 시트가 저장소에 없거나 불러오지 못했으면 null. 부르는 쪽은 매트릭스 도트로 대신 그린다. */
export function sprite(id: CellId): TrimmedSprite | null {
  const hit = cells.get(id);
  if (hit) return hit;
  const spec: CellSpec = CELLS[id];
  const img = images.get(spec.sheet);
  if (!img) return null;
  const made = spec.round ? cutRound(img, spec, spec.round) : sliceAndCleanCell(img, spec.cols, spec.rows, spec.col, spec.row, spec.flipX);
  cells.set(id, made);
  return made;
}

/** 엽전 한 닢, 여의주 한 알처럼 묶음 그림에서 둥근 것 하나만 오린다. */
function cutRound(img: HTMLImageElement, spec: CellSpec, [cx, cy, r]: readonly [number, number, number]): TrimmedSprite {
  const cell = Math.floor(img.naturalWidth / spec.cols);
  const size = Math.round(r * 2 * cell);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, Math.round((spec.col + cx - r) * cell), Math.round((spec.row + cy - r) * cell), size, size, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size);
  const mid = (size - 1) / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (Math.hypot(x - mid, y - mid) > size / 2) data.data[(y * size + x) * 4 + 3] = 0;
  ctx.putImageData(data, 0, 0);
  return { canvas, width: size, height: size };
}

export const backgroundImage = (): HTMLImageElement | null => images.get('bg_night') ?? null;

let loading: Promise<void> | null = null;

/** 있는 시트를 모두 불러온다. 한 장이 실패해도 나머지는 쓴다. */
export function loadSheets(): Promise<void> {
  loading ??= Promise.all((Object.entries(FILES) as [SheetId, string][]).map(async ([id, file]) => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}sprites/${encodeURIComponent(file)}`;
    try {
      await img.decode();
      images.set(id, img);
    } catch {
      console.warn(`스프라이트 시트를 불러오지 못했습니다: ${file}`);
    }
  })).then(() => undefined);
  return loading;
}

/**
 * 높이를 정확히 h픽셀로 맞춘 그림. 그릴 때마다 줄이면 도트가 들쭉날쭉해지므로 미리 한 번만 맞춰 둔다.
 * 줄일 때는 반씩 접어 색이 뭉개지지 않게 하고, 키울 때는 네모 도트를 그대로 키운다.
 */
export function fitHeight(src: TrimmedSprite, h: number): HTMLCanvasElement {
  let from: HTMLCanvasElement = src.canvas;
  const target = Math.max(1, Math.round(h));
  const step = (w: number, height: number, smooth: boolean) => {
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(w));
    out.height = Math.max(1, Math.round(height));
    const ctx = out.getContext('2d')!;
    ctx.imageSmoothingEnabled = smooth;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(from, 0, 0, out.width, out.height);
    from = out;
  };
  while (from.height > target * 2) step(from.width / 2, from.height / 2, true);
  if (from.height !== target) step((from.width * target) / from.height, target, from.height > target);
  return from;
}
