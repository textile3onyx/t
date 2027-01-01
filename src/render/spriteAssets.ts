// src/render/spriteAssets.ts
import type { ThemeId } from '../data/stages';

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

// ── 시트와 칸 이름 ──────────────────────────────────────────────
export type SheetId =
  | 'bg_night' | 'heroes_sheet' | 'monsters_sheet' | 'smear_vfx' | 'forge_props' | 'gear_icons'
  | 'allies_sheet' | 'item_icons' | 'bosses_sheet' | 'yokai_wild' | 'yokai_haunt' | 'allies_ur' | 'allies_ssr'
  | 'allies_a' | 'allies_b' | 'allies_c'
  | 'bg_frost' | 'bg_fungal' | 'bg_cathedral' | 'bg_abyss';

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
const item = (col: number, row: number): CellSpec => ({ sheet: 'item_icons', cols: 4, rows: 4, col, row });
const legend = (col: number, row: number): CellSpec => ({ sheet: 'allies_ssr', cols: 3, rows: 2, col, row });
const nine = (sheet: SheetId, col: number, row: number): CellSpec => ({ sheet, cols: 3, rows: 3, col, row });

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
  // 제 그림이 있는 동료
  haetae: quad('allies_sheet', 0, 0),
  sansam: quad('allies_sheet', 1, 0),
  bulgasari: quad('allies_sheet', 0, 1),
  sindansu: quad('allies_sheet', 1, 1),
  // 신화 동료: 해오, 벽라, 아라, 묵현
  haeo: quad('allies_ur', 0, 0),
  byeokra: quad('allies_ur', 1, 0),
  ara: quad('allies_ur', 0, 1),
  mukhyeon: quad('allies_ur', 1, 1),
  // 전설 동료: 금강, 묵갑, 월하 / 적두, 뇌공, 설화
  geumgang: legend(0, 0),
  mukgap: legend(1, 0),
  wolha: legend(2, 0),
  jeokdu: legend(0, 1),
  noegong: legend(1, 1),
  seolhwa: legend(2, 1),
  // 일반부터 영웅까지의 동료 스물일곱. 한 장에 아홉 명씩, 등급 순서로 담았다.
  // 장승이, 짚신이, 도칠 / 숯돌이, 물쥐, 옹달이 / 초롱이, 돌쇠, 달순
  jangseungi: nine('allies_a', 0, 0),
  jipsini: nine('allies_a', 1, 0),
  dochil: nine('allies_a', 2, 0),
  sutdori: nine('allies_a', 0, 1),
  muljwi: nine('allies_a', 1, 1),
  ongdari: nine('allies_a', 2, 1),
  chorongi: nine('allies_a', 0, 2),
  dolsoe: nine('allies_a', 1, 2),
  dalsun: nine('allies_a', 2, 2),
  // 설미, 칠복, 뎅이 / 쑥이, 먹필, 곡소 / 류하, 순돌, 떡쇠
  seolmi: nine('allies_b', 0, 0),
  chilbok: nine('allies_b', 1, 0),
  dengi: nine('allies_b', 2, 0),
  ssugi: nine('allies_b', 0, 1),
  meokpil: nine('allies_b', 1, 1),
  gokso: nine('allies_b', 2, 1),
  ryuha: nine('allies_b', 0, 2),
  sundol: nine('allies_b', 1, 2),
  tteoksoe: nine('allies_b', 2, 2),
  // 해동, 화연, 방울 / 노달, 청풍, 흑영 / 뇌랑, 묵랑, 염초
  haedong: nine('allies_c', 0, 0),
  hwayeon: nine('allies_c', 1, 0),
  bangul: nine('allies_c', 2, 0),
  nodal: nine('allies_c', 0, 1),
  cheongpung: nine('allies_c', 1, 1),
  heugyeong: nine('allies_c', 2, 1),
  noerang: nine('allies_c', 0, 2),
  mukrang: nine('allies_c', 1, 2),
  yeomcho: nine('allies_c', 2, 2),
  // 제 그림이 있는 보스
  imugi: quad('bosses_sheet', 0, 0),
  dangsan: quad('bosses_sheet', 1, 0),
  skullmonk: quad('bosses_sheet', 0, 1),
  jangseung: quad('bosses_sheet', 1, 1),
  // 들과 물가의 요괴, 집과 무덤의 요괴
  icefox: quad('yokai_wild', 0, 0),
  crow: quad('yokai_wild', 1, 0),
  drowned: quad('yokai_wild', 0, 1),
  shroom: quad('yokai_wild', 1, 1),
  imp: quad('yokai_haunt', 0, 0),
  husk: quad('yokai_haunt', 1, 0),
  jar: quad('yokai_haunt', 0, 1),
  mirror: quad('yokai_haunt', 1, 1),
  // 재화 아이콘
  itemTicket: item(0, 0),
  itemStone: item(1, 0),
  itemScroll: item(2, 0),
  itemMemory: item(3, 0),
  itemKey: item(0, 1),
  itemExp: item(1, 1),
  itemHaste: item(2, 1),
  itemGuildCoin: item(3, 1),
  itemPickup: item(0, 2),
  itemDuel: item(1, 2),
  itemEssence: item(2, 2),
  itemMileage: item(3, 2),
  itemPickSR: item(0, 3),
  itemPickSSR: item(1, 3),
  itemPickUR: item(2, 3),
  itemChest: item(3, 3),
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

/** 지역마다 따로 그린 배경. 자정 기와거리는 bg_night를 그대로 쓴다. */
const SCENES: Partial<Record<ThemeId, SheetId>> = { frost: 'bg_frost', fungal: 'bg_fungal', cathedral: 'bg_cathedral', abyss: 'bg_abyss' };

/** 그 지역의 배경 그림. 처음 부르면 받기 시작하고, 다 받을 때까지는 null이라 부르는 쪽이 bg_night로 대신 그린다. */
export function sceneImage(theme: ThemeId): HTMLImageElement | null {
  const id = SCENES[theme];
  if (!id) return null;
  const img = images.get(id);
  if (!img) void fetchSheet(id);
  return img ?? null;
}

const fetching = new Map<SheetId, Promise<void>>();
const arrivals = new Set<() => void>();

/** 시트가 한 장 도착할 때마다 부른다. 한 번 그리고 마는 초상화가 늦게 온 그림으로 다시 그리는 데 쓴다. 돌려주는 함수로 끊는다. */
export function onSheet(tell: () => void): () => void {
  arrivals.add(tell);
  return () => void arrivals.delete(tell);
}

/** 지금까지 도착한 시트의 수. onSheet와 함께 화면을 다시 그릴 때를 정한다. */
export const loadedSheets = (): number => images.size;

/** 시트 한 장을 받는다. 저장소에 없거나 실패하면 그 시트만 빠지고, 그 자리는 대신할 그림이 맡는다. */
function fetchSheet(id: SheetId): Promise<void> {
  const file = FILES[id];
  if (!file) return Promise.resolve();
  let job = fetching.get(id);
  if (!job) {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}sprites/${encodeURIComponent(file)}`;
    job = img.decode().then(() => {
      images.set(id, img);
      for (const tell of arrivals) tell();
    }, () => console.warn(`스프라이트 시트를 불러오지 못했습니다: ${file}`));
    fetching.set(id, job);
  }
  return job;
}

/** 첫 화면이 그리는 시트. 창과 목록이 한 번 그리고 마는 그림(동료·아이콘)은 모두 여기에 든다. */
const FIRST: readonly SheetId[] = ['bg_night', 'heroes_sheet', 'monsters_sheet', 'smear_vfx', 'forge_props', 'gear_icons', 'allies_sheet', 'item_icons'];
/** 첫 화면에 없어도 되는 시트(전투의 요괴, 소환해야 얻는 동료). 첫 화면의 시트를 다 받은 뒤에 받기 시작하고, 도착하기 전에는 옛 그림이 대신 선다. */
const LATER: readonly SheetId[] = ['bosses_sheet', 'yokai_wild', 'yokai_haunt', 'allies_a', 'allies_b', 'allies_c', 'allies_ur', 'allies_ssr'];

let loading: Promise<void> | null = null;

/** 그 칸이 든 시트 */
export const sheetOf = (id: CellId): SheetId => CELLS[id].sheet;

/**
 * 첫 화면에 필요한 시트를 불러온다. 한 장이 실패해도 나머지는 쓴다. 지역 배경은 그 지역에 들어설 때 받는다.
 * also에는 이번에 꼭 기다릴 시트를 더 적는다(지금 덱에 선 동료의 그림).
 */
export function loadSheets(also: readonly SheetId[] = []): Promise<void> {
  loading ??= Promise.all([...FIRST, ...also].map(fetchSheet)).then(() => {
    // 함께 받으면 회선을 나눠 써 첫 화면이 늦어진다.
    for (const id of LATER) void fetchSheet(id);
  });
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
