import type { ClassId } from '../data/classes';
import type { ElementId } from '../data/elements';
import { getHero, LEADER_ID, RARITIES, type BodyBase, type HeroLook } from '../data/heroes';
import type { MonsterShape } from '../data/monsters';
import { lookFromKey } from '../data/skins';
import type { UnitInit, YokaiRank } from '../engine/battle';
import { dyeLeader } from './dye';
import { drawHero, HERO_BOX, type Motion, type PoseId } from './heroSprite';
import { WISPS } from './heroParts';
import { dither } from './pixel';
import { bakePixelSprite, ELEMENT_PALETTES } from './pixelArtKit';
import type { Sheet } from './sheet';
import { fitHeight, sheetOf, sprite, type CellId, type SheetId } from './spriteAssets';
import { drawYokai, yokaiBox } from './yokaiSprite';

/** 구워 낸 도트 한 장. x·y는 그림 안에서 발밑이 놓이는 자리 */
export interface Frame {
  key: string;
  img: HTMLCanvasElement;
  /** 피격 순간의 순백 실루엣 */
  white: HTMLCanvasElement;
  x: number;
  y: number;
  /** 몸의 키와 폭(도트). 무기와 외곽선은 뺀 크기 */
  tall: number;
  wide: number;
  /** 그림의 한 픽셀이 차지하는 도트 수. 매트릭스 그림은 1이다 */
  k: number;
  /** 시트 그림의 자세. 한 장을 눌러 늘이고 기울여 움직인다. 매트릭스 그림은 자세마다 따로 찍으므로 없다 */
  stance?: Stance;
}

interface Stance {
  sx: number;
  sy: number;
  /** 한 칸 올라갈 때마다 앞으로 미는 양 */
  lean: number;
  lift: number;
}

/** 준비 1.12×0.88 → 타격 1.18×0.92 → 잔심 */
const STANCE: Record<PoseId, Stance> = {
  idle0: { sx: 1, sy: 1, lean: 0, lift: 0 },
  idle1: { sx: 1.012, sy: 0.982, lean: 0, lift: 0 },
  idle2: { sx: 1.024, sy: 0.964, lean: 0, lift: 0 },
  idle3: { sx: 1.012, sy: 0.982, lean: 0, lift: 0 },
  walk0: { sx: 1, sy: 1, lean: 0.07, lift: 1.4 },
  walk1: { sx: 1.03, sy: 0.96, lean: 0.03, lift: 0 },
  walk2: { sx: 1, sy: 1, lean: 0.07, lift: 1.4 },
  walk3: { sx: 1.03, sy: 0.96, lean: 0.03, lift: 0 },
  wind0: { sx: 1.06, sy: 0.94, lean: -0.08, lift: 0 },
  wind1: { sx: 1.12, sy: 0.88, lean: -0.15, lift: 0 },
  smear0: { sx: 1.18, sy: 0.92, lean: 0.3, lift: 2 },
  smear1: { sx: 1.18, sy: 0.92, lean: 0.2, lift: 0.7 },
  follow: { sx: 1.04, sy: 0.96, lean: 0.1, lift: 0 },
  hit: { sx: 0.95, sy: 1.02, lean: -0.18, lift: 0 },
};

export const POSES: readonly PoseId[] = ['idle0', 'idle1', 'idle2', 'idle3', 'walk0', 'walk1', 'walk2', 'walk3', 'wind0', 'wind1', 'smear0', 'smear1', 'follow', 'hit'];

const MOTION: Record<ClassId, Motion> = { guardian: 'slam', swordsman: 'slash', fighter: 'rush', strategist: 'cast' };
export const motionOf = (cls: ClassId | null): Motion => (cls ? MOTION[cls] : 'slash');

/** 게임의 속성과 pixelArtKit 오행 팔레트의 짝 */
export type KitElement = keyof typeof ELEMENT_PALETTES;
export const KIT: Record<ElementId, KitElement> = { fire: 'fire', water: 'ice', nature: 'wind', light: 'thunder', dark: 'abyss' };

const frames = new Map<string, Frame>();

/** 그림을 복사해 한 점씩 고친다. paint가 false를 돌려주면 그 점을 지운다. */
export function repaint(img: HTMLCanvasElement, paint: (x: number, y: number) => boolean, tint?: string): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = img.width;
  out.height = img.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return out;
  ctx.drawImage(img, 0, 0);
  if (tint) {
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.globalCompositeOperation = 'source-over';
  }
  const data = ctx.getImageData(0, 0, out.width, out.height);
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) if (!paint(x, y)) data.data[(y * out.width + x) * 4 + 3] = 0;
  ctx.putImageData(data, 0, 0);
  return out;
}

const all = () => true;

function keep(key: string, make: () => { sheet: Sheet; x: number; y: number; tall: number; wide: number }): Frame {
  const hit = frames.get(key);
  if (hit) return hit;
  const { sheet, x, y, tall, wide } = make();
  const img = sheet.bake(key);
  // bakePixelSprite가 외곽선 자리로 한 칸을 덧대므로 발밑도 한 칸 밀린다.
  const frame: Frame = { key, img, white: repaint(img, all, '#FFFFFF'), x: x + 1, y: y + 1, tall, wide, k: 1 };
  frames.set(key, frame);
  return frame;
}

// ── 스프라이트 시트 ─────────────────────────────────────────────
/** 도트 하나가 기기 픽셀 몇 개인지. 시트 그림을 이 크기에 맞춰 미리 줄여 둔다. */
let density = 3;
/** 시트 영웅의 기준 키(도트). 진형의 줄 간격에 맞춰 뒷줄이 앞줄에 묻히지 않게 한다 */
let stand = 20;

export function setDensity(px: number, tall: number): void {
  if (px === density && tall === stand) return;
  density = px;
  stand = tall;
  for (const [key, f] of frames) if (f.stance) frames.delete(key);
  tints.clear();
}

/** 밝기와 흰 부분은 그대로 두고 색조만 옮긴다. */
export function hueTint(img: HTMLCanvasElement, color: string, strength: number): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = img.width;
  out.height = img.height;
  const ctx = out.getContext('2d');
  if (!ctx) return img;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'color';
  ctx.globalAlpha = strength;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  // 색을 덮는 동안 칠해진 투명한 바깥을 다시 오려 낸다.
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(img, 0, 0);
  return out;
}

const HERO_CELL: Record<ClassId, CellId> = { fighter: 'dokkaebi', swordsman: 'reaper', strategist: 'gumiho', guardian: 'vajra' };
/** 등급이 높을수록 몸집이 커진다 */
const RARITY_SCALE = [0.94, 0.97, 1, 1.04, 1.08, 1.13] as const;

/** 제 그림이 있는 동료와 그 몸집. 나머지는 직업의 그림을 나눠 쓴다 */
const HERO_ART: Partial<Record<string, { cell: CellId; scale: number }>> = {
  greta: { cell: 'haetae', scale: 1.04 },
  doto: { cell: 'sansam', scale: 0.92 },
  bronte: { cell: 'bulgasari', scale: 1 },
  silvar: { cell: 'sindansu', scale: 1.04 },
  elkarion: { cell: 'haeo', scale: 1 },
  reivine: { cell: 'byeokra', scale: 1.05 },
  nasra: { cell: 'ara', scale: 1.04 },
  orpheon: { cell: 'mukhyeon', scale: 1.04 },
  arden: { cell: 'geumgang', scale: 1.08 },
  morkan: { cell: 'mukgap', scale: 1.06 },
  belisa: { cell: 'wolha', scale: 1 },
  targon: { cell: 'jeokdu', scale: 1.1 },
  torben: { cell: 'noegong', scale: 1.1 },
  isolde: { cell: 'seolhwa', scale: 1.02 },
  // 일반: 장승이, 짚신이, 도칠, 숯돌이, 물쥐, 옹달이, 초롱이
  gildo: { cell: 'jangseungi', scale: 1.05 },
  seni: { cell: 'jipsini', scale: 1.03 },
  ben: { cell: 'dochil', scale: 0.98 },
  pik: { cell: 'sutdori', scale: 0.94 },
  rat: { cell: 'muljwi', scale: 0.92 },
  mari: { cell: 'ongdari', scale: 0.96 },
  tomi: { cell: 'chorongi', scale: 0.96 },
  // 고급: 돌쇠, 달순, 설미, 칠복, 뎅이, 쑥이, 먹필
  dolsoe: { cell: 'dolsoe', scale: 0.93 },
  hilda: { cell: 'dalsun', scale: 1 },
  kori: { cell: 'seolmi', scale: 1.01 },
  lino: { cell: 'chilbok', scale: 0.97 },
  pell: { cell: 'dengi', scale: 0.97 },
  ceda: { cell: 'ssugi', scale: 1.03 },
  nokt: { cell: 'meokpil', scale: 1.02 },
  // 희귀: 곡소, 류하, 순돌, 떡쇠, 해동, 화연, 방울
  os: { cell: 'gokso', scale: 0.98 },
  ryu: { cell: 'ryuha', scale: 0.96 },
  abel: { cell: 'sundol', scale: 1.02 },
  bran: { cell: 'tteoksoe', scale: 0.97 },
  moro: { cell: 'haedong', scale: 0.94 },
  pina: { cell: 'hwayeon', scale: 1.04 },
  serafin: { cell: 'bangul', scale: 1.07 },
  // 영웅: 노달, 청풍, 흑영, 뇌랑, 묵랑, 염초
  volkan: { cell: 'nodal', scale: 0.92 },
  hayak: { cell: 'cheongpung', scale: 1.02 },
  serak: { cell: 'heugyeong', scale: 1.03 },
  kaz: { cell: 'noerang', scale: 1.04 },
  rowen: { cell: 'mukrang', scale: 1.04 },
  rubio: { cell: 'yeomcho', scale: 1.03 },
};

/** 그 동료만의 그림. 시트가 없으면 null */
const ownArt = (id: string) => {
  const own = id === LEADER_ID ? undefined : HERO_ART[id];
  return own && sprite(own.cell) ? own : null;
};

/** 이 동료들의 제 그림이 든 시트. 첫 화면을 열기 전에 덱의 그림을 기다리는 데 쓴다 */
export function heroSheets(ids: readonly (string | null | undefined)[]): SheetId[] {
  const cells = ids.map((id) => (id ? HERO_ART[id]?.cell : undefined)).filter((c): c is CellId => c !== undefined);
  return [...new Set(cells.map(sheetOf))];
}

const heroCell = (id: string): CellId => (id === LEADER_ID ? 'dokkaebi' : ownArt(id)?.cell ?? HERO_CELL[getHero(id).cls]);

/** 시트에서 오려 낸 영웅 한 명. 높이를 기기 픽셀로 받아 그 크기에 맞춘 그림을 돌려준다. 시트가 없으면 null */
export function heroPicture(id: string, worn: string | undefined, h: number): HTMLCanvasElement | null {
  const src = sprite(heroCell(id));
  if (!src) return null;
  const size = Math.max(1, Math.round(h));
  // 늦게 도착한 제 그림으로 바뀔 수 있으므로 열쇠에 칸 이름을 넣는다.
  return tinted(`p:${id}:${heroCell(id)}:${worn ?? ''}:${size}`, () => {
    const look = lookOf(id, worn);
    // 내 캐릭터는 무기·탈·도포의 색을 부위마다 따로 입고, 동료는 타고난 옷 색을 옅게 입는다.
    if (id === LEADER_ID) return fitHeight(worn ? dyeLeader(src, worn, look) : src, size);
    // 제 그림은 제 색으로 그렸으므로 물들이지 않는다.
    return ownArt(id) ? fitHeight(src, size) : hueTint(fitHeight(src, size), look.cloth, 0.2);
  });
}

function sheetFrame(key: string, pose: PoseId, tall: number, make: (h: number) => HTMLCanvasElement): Frame {
  const id = `${key}:${pose}`;
  const hit = frames.get(id);
  if (hit) return hit;
  // 자세마다 같은 그림을 쓰므로 한 번만 만든다.
  const img = tinted(`img:${key}`, () => make(Math.round(tall * density)));
  const k = tall / img.height;
  const frame: Frame = { key, img, white: tinted(`white:${key}`, () => repaint(img, all, '#FFFFFF')), x: img.width / 2, y: img.height, tall, wide: Math.min(img.width * k, tall), k, stance: STANCE[pose] };
  frames.set(id, frame);
  return frame;
}

/** 등장 장면의 큰 그림. 매트릭스 도트는 정수 배로 키우고, 시트는 그 크기로 다시 오려 온다. px는 도트 하나의 기기 픽셀 */
export function heroFigure(id: string, pose: PoseId, zoom: number, px: number): Frame {
  const f = heroFrame(id, undefined, pose);
  if (!f.stance) return { ...f, k: zoom };
  const tall = TALL * 1.4 * (f.tall / stand) * zoom;
  const img = heroPicture(id, undefined, tall * px)!;
  const k = tall / img.height;
  return { ...f, key: `big:${id}:${heroCell(id)}`, img, white: img, x: img.width / 2, y: img.height, tall, wide: img.width * k, k };
}

/** 실루엣에서 빛나는 두 눈. 발밑 가운데에서 잰 [왼눈 x, 오른눈 x, 높이] (키에 대한 비율) */
const EYES: Record<BodyBase, { matrix: readonly [number, number, number]; sheet: readonly [number, number, number] }> = {
  dokkaebi: { matrix: [-4, 2, 12], sheet: [-0.09, 0.065, 0.625] },
  reaper: { matrix: [-3, 2, 10], sheet: [-0.1, 0.045, 0.623] },
  gumiho: { matrix: [-4, 2, 9], sheet: [0.073, 0.212, 0.635] },
  vajra: { matrix: [-4, 2, 9], sheet: [0, 0.12, 0.727] },
};

export function eyesOf(id: string, f: Frame): { x: number; y: number; w: number }[] {
  const e = EYES[f.stance ? HERO_CELL_BASE[heroCell(id)] ?? 'dokkaebi' : getHero(id).look.base];
  const sheet = ART_EYES[heroCell(id)] ?? e.sheet;
  const [l, r, up] = f.stance ? sheet.map((v) => v * f.tall) as [number, number, number] : e.matrix.map((v) => v * f.k) as [number, number, number];
  const w = f.stance ? f.tall * 0.04 : f.k * 2;
  return [l, r].map((x) => ({ x: f.stance ? x - w / 2 : x, y: -up, w }));
}
const HERO_CELL_BASE: Partial<Record<CellId, BodyBase>> = { dokkaebi: 'dokkaebi', reaper: 'reaper', gumiho: 'gumiho', vajra: 'vajra' };
/** 제 그림이 있는 동료의 두 눈. EYES의 sheet와 같은 자로 잰다 */
const ART_EYES: Partial<Record<CellId, readonly [number, number, number]>> = {
  haetae: [0.08, 0.205, 0.755],
  sansam: [-0.03, 0.078, 0.595],
  // 옆얼굴이라 눈이 하나만 보인다. 두 점을 붙여 한 눈으로 그린다.
  bulgasari: [0.11, 0.14, 0.795],
  sindansu: [0.004, 0.086, 0.655],
  // 비스듬한 옆얼굴 넷은 한쪽 눈만 보인다.
  haeo: [0.01, 0.04, 0.696],
  byeokra: [-0.015, 0.012, 0.7],
  ara: [-0.025, 0.003, 0.725],
  mukhyeon: [-0.044, -0.016, 0.782],
  geumgang: [0.077, 0.163, 0.69],
  mukgap: [0.037, 0.102, 0.682],
  wolha: [0.035, 0.112, 0.691],
  jeokdu: [0.061, 0.151, 0.704],
  noegong: [0.002, 0.095, 0.563],
  seolhwa: [0.071, 0.146, 0.732],
};

/** 프레임을 발밑 (x, y)에 찍는다. img는 원본·실루엣·잔상처럼 같은 크기의 그림이면 무엇이든 된다. */
export function drawFrame(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, f: Frame, x: number, y: number, dir: 1 | -1): void {
  if (!f.stance && dir > 0 && f.k === 1) {
    ctx.drawImage(img, x - f.x, y - f.y);
    return;
  }
  ctx.save();
  if (f.stance) {
    const { sx, sy, lean, lift } = f.stance;
    ctx.transform(dir * sx * f.k, 0, -dir * lean * f.k, sy * f.k, x, y - lift);
  } else {
    ctx.translate(x, y);
    ctx.scale(dir * f.k, f.k);
  }
  ctx.drawImage(img, -f.x, -f.y);
  ctx.restore();
}

/** 장비 외형 열쇠가 있으면 그 모습으로, 없으면 타고난 모습으로 */
export function lookOf(id: string, look?: string): HeroLook {
  const base = getHero(id).look;
  return look === undefined ? base : lookFromKey(base, look);
}

/** 영웅 한 명의 키(도트) */
export const TALL = 22;

export function heroFrame(id: string, worn: string | undefined, pose: PoseId): Frame {
  if (sprite(heroCell(id))) {
    const tall = stand * (id === LEADER_ID ? 1.05 : (RARITY_SCALE[RARITIES.indexOf(getHero(id).rarity)] ?? 1) * (ownArt(id)?.scale ?? 1));
    return sheetFrame(`h:${id}:${heroCell(id)}:${worn ?? ''}`, pose, tall, (h) => heroPicture(id, worn, h)!);
  }
  return keep(`h:${id}:${worn ?? ''}:${pose}`, () => ({
    sheet: drawHero(lookOf(id, worn), pose, motionOf(getHero(id).cls)), x: HERO_BOX.x, y: HERO_BOX.y, tall: TALL, wide: 18,
  }));
}

/** 요괴의 생김새와 시트 칸의 짝. 보스는 encounterBuilder가 정한 등급을 따른다. */
const YOKAI_CELL: Record<MonsterShape, CellId> = {
  oneeye: 'oneeye', imp: 'oneeye', shroom: 'oneeye', jar: 'oneeye', mirror: 'oneeye',
  skullgat: 'skullspear', husk: 'skullspear', wraith: 'skullspear', monk: 'skullspear',
  firefox: 'blacktiger', crow: 'blacktiger', tree: 'blacktiger',
  duoksini: 'duoksini', gatekeeper: 'duoksini', imugi: 'duoksini', totem: 'duoksini', brazier: 'duoksini',
};

/** 시트에 제 그림이 없어 두억시니를 빌리는 요괴는 색을 짙게 입혀 구분한다 */
const HUE: Partial<Record<MonsterShape, number>> = { totem: 0.8, imugi: 0.7, gatekeeper: 0.62 };

/** 제 그림이 있는 보스. 격(우두머리·챕터 보스)과 상관없이 이 그림으로 선다 */
const BOSS_CELL: Partial<Record<MonsterShape, CellId>> = { imugi: 'imugi', tree: 'dangsan', monk: 'skullmonk', totem: 'jangseung' };
/** 제 그림이 있는 요괴. 무리로 나올 때 쓰고, 우두머리가 되면 흑호가 대신 선다 */
const OWN_CELL: Partial<Record<MonsterShape, CellId>> = {
  firefox: 'icefox', crow: 'crow', wraith: 'drowned', shroom: 'shroom', imp: 'imp', husk: 'husk', jar: 'jar', mirror: 'mirror',
};

/** 새 그림이 타고난 색과 키(영웅의 기준 키에 대한 비율). 같은 그림을 나눠 쓰는 요괴는 이 색에서 멀수록 짙게 물든다 */
const NATIVE: Partial<Record<CellId, { color: string; tall: number }>> = {
  imugi: { color: '#4a7fb0', tall: 1.5 },
  dangsan: { color: '#7a5634', tall: 1.5 },
  skullmonk: { color: '#7a6a5c', tall: 1.5 },
  jangseung: { color: '#d8a030', tall: 1.5 },
  icefox: { color: '#9cc4e8', tall: 0.8 },
  crow: { color: '#3c3a5c', tall: 0.88 },
  drowned: { color: '#8fa8c8', tall: 1.02 },
  shroom: { color: '#d0453c', tall: 0.8 },
  imp: { color: '#d8442a', tall: 0.84 },
  husk: { color: '#8f8494', tall: 1.06 },
  jar: { color: '#a0582c', tall: 0.9 },
  mirror: { color: '#6a5a8c', tall: 1 },
};

/** 색상환에서의 자리(0~1), 채도, 밝기 */
function hsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return [0, 0, l];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, d / (1 - Math.abs(2 * l - 1)), l];
}

/**
 * 타고난 색의 그림을 color의 요괴로 바꿔 입힌다.
 * 색상이 멀수록 짙게 물들이고, 훨씬 어두운 색이면 그림자를 덧입혀 검은 이무기 같은 변종을 만든다.
 */
function recolor(img: HTMLCanvasElement, native: string, color: string): HTMLCanvasElement {
  const [h0, s0, l0] = hsl(native);
  const [h1, s1, l1] = hsl(color);
  const turn = Math.min(Math.abs(h0 - h1), 1 - Math.abs(h0 - h1)) * 2;
  const far = s1 < 0.12 ? 0 : s0 < 0.12 ? 0.6 : turn;
  const out = hueTint(img, color, Math.min(0.78, 0.14 + far * 1.5));
  const dusk = Math.min(0.6, Math.max(0, l0 - l1 - 0.12) * 1.6);
  if (dusk <= 0) return out;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = dusk;
  ctx.fillStyle = '#080C1A';
  ctx.fillRect(0, 0, out.width, out.height);
  return out;
}

/** 이 요괴가 설 그림. 새 시트를 아직 받지 못했으면 예전 짝으로 선다 */
function yokaiCell(shape: MonsterShape, rank?: YokaiRank): CellId {
  const boss = BOSS_CELL[shape];
  if (boss && sprite(boss)) return boss;
  if (rank === 'chapter') return 'duoksini';
  if (rank === 'elite') return 'blacktiger';
  const own = OWN_CELL[shape];
  return own && sprite(own) ? own : YOKAI_CELL[shape];
}

export function yokaiFrame(shape: MonsterShape, color: string, accent: string, size: number, pose: PoseId, rank?: YokaiRank): Frame {
  const cell = yokaiCell(shape, rank);
  const src = sprite(cell);
  if (src) {
    const own = NATIVE[cell];
    // 두억시니와 보스는 1.5배로 크게(우두머리 격이면 조금 작게), 흑호는 납작한 네발짐승이라 키를 낮춘다.
    const big = cell === 'duoksini' || (own?.tall ?? 0) >= 1.5;
    const tall = stand * (big
      ? 1.5 * Math.max(1, Math.min(size / 1.6, 1.15)) * (own && rank === 'elite' ? 0.86 : 1)
      : (own?.tall ?? (cell === 'blacktiger' ? 0.84 : 0.94)) * Math.min(size, 1.45));
    // 시트의 요괴는 왼쪽을 본다. 렌더러는 오른쪽을 보는 그림을 받아 적 쪽에서 뒤집으므로 먼저 뒤집어 둔다.
    return sheetFrame(`m:${cell}:${shape}:${color}:${tall}`, pose, tall, (h) => mirrored(own ? recolor(fitHeight(src, h), own.color, color) : hueTint(fitHeight(src, h), color, HUE[shape] ?? 0.2)));
  }
  return keep(`m:${shape}:${color}:${accent}:${size}:${pose}`, () => {
    const box = yokaiBox(shape, size);
    return { sheet: drawYokai(shape, color, accent, size, pose), x: box.x, y: box.y, tall: box.tall, wide: box.wide };
  });
}

export function unitFrame(init: UnitInit, pose: PoseId): Frame {
  const sp = init.sprite;
  return sp.type === 'hero' ? heroFrame(sp.id, sp.look, pose) : yokaiFrame(sp.shape, sp.color, sp.accent, init.size ?? 1, pose, sp.rank);
}

function mirrored(img: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = img.width;
  out.height = img.height;
  const ctx = out.getContext('2d');
  ctx?.translate(img.width, 0);
  ctx?.scale(-1, 1);
  ctx?.drawImage(img, 0, 0);
  return out;
}

const tints = new Map<string, HTMLCanvasElement>();

function tinted(key: string, make: () => HTMLCanvasElement): HTMLCanvasElement {
  const hit = tints.get(key);
  if (hit) return hit;
  if (tints.size > 260) tints.clear();
  const canvas = make();
  tints.set(key, canvas);
  return canvas;
}

/** 시트 그림은 촘촘하므로 디더링 무늬도 도트 하나 크기로 묶는다. */
const grain = (f: Frame, v: number) => Math.floor(v * f.k);

/** 돌진이 남기는 바둑판 잔상 */
export function ghost(f: Frame, color: string, amount: number): HTMLCanvasElement {
  // 시트 그림은 촘촘하므로 바둑판으로 솎지 않고 색을 입힌 반투명한 분신을 남긴다.
  if (f.stance) {
    return tinted(`g:${f.key}:${color}:${amount}`, () => {
      const out = document.createElement('canvas');
      out.width = f.img.width;
      out.height = f.img.height;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.globalAlpha = amount;
        ctx.drawImage(hueTint(f.img, color, 0.75), 0, 0);
      }
      return out;
    });
  }
  return tinted(`g:${f.key}:${color}:${amount}`, () => repaint(f.img, (x, y) => dither(grain(f, x), grain(f, y), amount), color));
}

/** 나타나거나 쓰러질 때 다섯 단계로 성글어지는 그림. level 5가 온전한 모습 */
export function dissolve(f: Frame, level: number): HTMLCanvasElement {
  if (level >= 5) return f.img;
  return tinted(`d:${f.key}:${level}`, () => repaint(f.img, (x, y) => dither(grain(f, x), grain(f, y), level / 5)));
}

/** 안광만 남긴 칠흑 실루엣. 등장 장면에서 쓴다. */
export function shade(f: Frame, color: string): HTMLCanvasElement {
  return tinted(`s:${f.key}:${color}`, () => repaint(f.img, all, color));
}

/** 강화 단계가 오를수록 두꺼워지는 무기 빛 */
export function weaponGlow(id: string, worn: string | undefined, pose: PoseId, color: string, tier: number): HTMLCanvasElement {
  const f = heroFrame(id, worn, pose);
  if (f.stance) {
    // 시트 그림에서는 무기만 따로 떼어 낼 수 없으므로 온몸의 윤곽에서 빛이 샌다.
    return tinted(`rim:${f.key}:${color}:${tier}`, () => {
      const flat = repaint(f.img, all, color);
      const out = document.createElement('canvas');
      out.width = flat.width;
      out.height = flat.height;
      const ctx = out.getContext('2d');
      const reach = Math.max(1, Math.round((0.16 + tier * 0.06) / f.k));
      if (ctx) {
        ctx.globalAlpha = 0.34 + tier * 0.05;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) ctx.drawImage(flat, dx * reach, dy * reach);
      }
      return out;
    });
  }
  return tinted(`w:${id}:${worn ?? ''}:${pose}:${color}:${tier}`, () => {
    const src = drawHero(lookOf(id, worn), pose, motionOf(getHero(id).cls), true);
    const reach = tier >= 4 ? 2 : 1;
    const out = src.warp((x, y) => [x, y]).each((c, x, y) => {
      if (c) return '';
      let near = 9;
      for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) if (src.get(x + i, y + j)) near = Math.min(near, Math.abs(i) + Math.abs(j));
      return near <= reach && dither(x, y, near === 1 ? 0.5 + tier * 0.09 : 0.3) ? color : undefined;
    });
    // 외곽선 없이 구우면 여백이 없으므로 같은 자리에 오도록 한 칸 밀어 옮긴다.
    const baked = out.bake(`glow:${id}:${worn ?? ''}:${pose}:${color}:${tier}`, false);
    const canvas = document.createElement('canvas');
    canvas.width = baked.width + 2;
    canvas.height = baked.height + 2;
    canvas.getContext('2d')?.drawImage(baked, 1, 1);
    return canvas;
  });
}

/** 등 뒤를 떠다니는 4×4 도깨비불 두 장 */
export function wispFrames(el: KitElement): HTMLCanvasElement[] {
  const p = ELEMENT_PALETTES[el];
  return WISPS.map((rows, i) => bakePixelSprite(`wisp:${el}:${i}`, [...rows], { L: p.L, M: p.M, W: '#FFFFFF' }, false));
}
