import type { BodyBase, HeroLook, WeaponKind } from '../data/heroes';
import { mix } from '../lib/color';
import { BACKS, HEADS, MAILS, MASKS, WEAPONS } from './heroParts';
import { BASE_PALETTE, SPRITE_DOKKAEBI_HERO, SPRITE_GUMIHO_MAGE, SPRITE_REAPER_SWORDSMAN, SPRITE_VAJRA_GUARDIAN, type Palette } from './pixelArtKit';
import { Sheet, tones, turn, type Rows } from './sheet';

export type PoseId =
  | 'idle0' | 'idle1' | 'idle2' | 'idle3' | 'walk0' | 'walk1' | 'walk2' | 'walk3'
  | 'wind0' | 'wind1' | 'smear0' | 'smear1' | 'follow' | 'hit';
/** 내려찍기(금강역사) · 베기(퇴마검객) · 연타 돌진(번개야차) · 주술(음양술사) */
export type Motion = 'slam' | 'slash' | 'rush' | 'cast';

/** 도트판 크기와 발밑 좌표 */
export const HERO_BOX = { w: 64, h: 56, x: 32, y: 49 } as const;
const LEFT = HERO_BOX.x - 9;

/** 베이스 매트릭스에서 얼굴·가슴·다리가 시작하는 줄과 앞손의 자리 */
const BASES: Record<BodyBase, { rows: Rows; face: number; chest: number; legs: number; hand: readonly [number, number]; off: readonly [number, number] }> = {
  dokkaebi: { rows: SPRITE_DOKKAEBI_HERO, face: 5, chest: 10, legs: 15, hand: [15, 13], off: [2, 13] },
  reaper: { rows: SPRITE_REAPER_SWORDSMAN, face: 5, chest: 8, legs: 14, hand: [15, 11], off: [2, 11] },
  gumiho: { rows: SPRITE_GUMIHO_MAGE, face: 5, chest: 8, legs: 13, hand: [15, 10], off: [2, 10] },
  vajra: { rows: SPRITE_VAJRA_GUARDIAN, face: 3, chest: 6, legs: 11, hand: [16, 9], off: [1, 9] },
};

interface PoseSpec {
  /** 숨쉬기: 머리와 몸통이 내려앉는 칸 */
  head?: number;
  torso?: number;
  /** 걷기: 들어 올린 다리 */
  left?: number;
  right?: number;
  /** 앞으로 기운 정도와 눌림·늘어남 */
  lean?: number;
  sx?: number;
  sy?: number;
}

const POSE: Record<PoseId, PoseSpec> = {
  idle0: {},
  idle1: { head: 1 },
  idle2: { head: 1, torso: 1 },
  idle3: { head: 1 },
  walk0: { left: 2, lean: 0.06 },
  walk1: { head: 1, torso: 1, lean: 0.06 },
  walk2: { right: 2, lean: 0.06 },
  walk3: { head: 1, torso: 1, lean: 0.06 },
  // 준비: 납작하게 웅크린다
  wind0: { head: 1, lean: -0.06, sx: 1.08, sy: 0.92 },
  wind1: { head: 1, torso: 1, lean: -0.13, sx: 1.15, sy: 0.85 },
  // 스미어: 앞으로 뻗으며 늘어난다
  smear0: { lean: 0.24, sx: 1.2, sy: 0.9 },
  smear1: { head: 1, lean: 0.16, sx: 1.2, sy: 0.9 },
  follow: { head: 1, torso: 1, lean: 0.1 },
  hit: { head: 1, lean: -0.18, sx: 0.95 },
};

/** 무기를 든 팔. deg는 쉴 때의 기울기에 더하고, x·y는 손이 옮겨 가는 칸이다 */
type Arm = readonly [deg: number, x: number, y: number];
const REST: Arm = [0, 0, 0];
const ARMS: Record<Motion, Partial<Record<PoseId, Arm>>> = {
  slam: { wind0: [-45, -2, -5], wind1: [-75, -3, -8], smear0: [75, 3, -2], smear1: [105, 3, 2], follow: [100, 3, 2], hit: [-20, -1, 0] },
  slash: { wind0: [-70, -3, -3], wind1: [-110, -4, -4], smear0: [55, 3, -2], smear1: [90, 4, 0], follow: [105, 2, 1], hit: [-25, -1, 0] },
  rush: { wind0: [-50, -4, -2], wind1: [-80, -5, -2], smear0: [60, 4, -2], smear1: [95, 5, 1], follow: [70, 2, 0], hit: [-25, -1, 0] },
  cast: { wind0: [-15, -1, -4], wind1: [-25, -1, -6], smear0: [30, 4, -4], smear1: [20, 4, -5], follow: [10, 2, -2], hit: [-15, -1, 0] },
};
/** 창처럼 긴 무기는 휘두르지 않고 앞으로 찌른다 */
const THRUST: Partial<Record<PoseId, Arm>> = { wind0: [70, -5, -1], wind1: [76, -8, -1], smear0: [78, 6, -1], smear1: [78, 4, 1], follow: [70, 3, 0], hit: [-15, -1, 0] };
/** 방패와 주먹은 돌리지 않고 내민다 */
const PUSH: Partial<Record<PoseId, Arm>> = { wind0: [0, -3, -1], wind1: [0, -5, -2], smear0: [0, 6, -2], smear1: [0, 8, 0], follow: [0, 4, 0], hit: [0, -1, 0] };
const POLES: ReadonlySet<WeaponKind> = new Set<WeaponKind>(['spear', 'trident', 'harpoon']);

/** 등급이 오를수록 날에 새겨지는 빛의 세기 */
const steel = (look: HeroLook): Palette => {
  const blade = tones(look.blade ?? '#CFD8E8');
  const wood = tones('#7a4c2a');
  const gold = tones(look.metal ?? '#FFD24C');
  const tassel = look.tassel ?? '#D93829';
  return {
    ...BASE_PALETTE,
    M: blade.M, m: blade.D, W: (look.bladeTier ?? 3) > 0 ? '#FFFDF7' : blade.L, B: blade.M, C: '#6fc8e8', P: '#ffe9a8',
    G: gold.M, g: gold.D, T: wood.M, R: tassel, X: look.glow ?? '#FFF1A8', L: '#6fb84a', Y: '#fff0a0', K: '#1a1620',
  };
};

function facePalette(look: HeroLook): Palette {
  const skin = tones(look.skin);
  return { ...BASE_PALETTE, S: skin.M, s: skin.D, B: skin.M, b: skin.D };
}

/** 베이스마다 글자가 가리키는 부위가 달라 옷 팔레트도 따로 잡는다. */
function clothPalette(look: HeroLook, below: boolean): Palette {
  const cloth = tones(look.cloth);
  const trim = tones(look.trim);
  const gold = tones(look.metal ?? '#FFD24C');
  const skin = tones(look.skin);
  const pal: Palette = {
    ...BASE_PALETTE, N: cloth.M, n: cloth.D, R: trim.M, r: trim.D, G: gold.M, g: gold.D, S: skin.M, s: skin.D, B: skin.M, b: skin.D, C: look.metal ?? '#2CE6D8',
  };
  if (look.base === 'gumiho') {
    // 도포 자락과 소매. 구미호만 흰 여우털을 그대로 둔다.
    return { ...pal, R: below ? trim.D : cloth.M, W: below ? '#F4F1EA' : look.back === 'tails' ? '#FFFDF7' : cloth.L, N: mix(look.cloth, '#0E1428', 0.45), G: gold.M };
  }
  return pal;
}

function headPalette(look: HeroLook): Palette {
  const hat = look.hat ?? look.cloth;
  return {
    ...BASE_PALETTE,
    H: look.hair, A: hat, T: look.headTrim ?? look.trim, G: look.metal ?? '#FFD24C', X: look.glow ?? '#2CE6D8', L: '#5aa83c', S: look.skin, W: '#FFFDF7', K: '#141020', R: '#E0402C',
  };
}

/** 베이스가 타고난 머리(뿔·갓·여우 귀)의 색 */
function bornHead(look: HeroLook): Palette {
  const gold = tones(look.metal ?? '#FFD24C');
  const trim = tones(look.trim);
  const dark = look.base === 'reaper' ? tones(look.hat ?? '#233052') : tones(look.cloth);
  return { ...BASE_PALETTE, G: gold.M, g: gold.D, R: trim.M, r: trim.D, N: dark.M, n: dark.D, W: look.hair, B: look.skin };
}

const cut = (rows: Rows, from: number, to: number): string[] => rows.slice(from, to);
const half = (rows: Rows, right: boolean): string[] => rows.map((r) => (right ? `.........${r.slice(9)}` : r.slice(0, 9)));

/**
 * 영웅 한 명의 한 자세. 등 뒤 → 다리 → 몸통 → 얼굴 → 머리 → 무기 순서로 겹치고,
 * 마지막에 판을 통째로 기울이고 늘인다. only가 켜지면 무기만 남긴다(무기 빛의 틀).
 */
export function drawHero(look: HeroLook, pose: PoseId, motion: Motion, only = false): Sheet {
  const base = BASES[look.base];
  const spec = POSE[pose];
  const { w, h, x: cx, y: foot } = HERO_BOX;
  const sheet = new Sheet(w, h);
  const top = foot - base.rows.length;
  const torso = spec.torso ?? 0;
  const head = Math.max(torso, spec.head ?? 0);
  const weapon = WEAPONS[look.weapon];
  const iron = steel(look);
  const bob = pose.startsWith('walk') || pose.startsWith('idle') ? torso : 0;

  const arm = (weapon.brace || look.weapon === 'fists' ? PUSH : POLES.has(look.weapon) ? THRUST : ARMS[motion])[pose] ?? REST;
  // 타격마다 두 손이 번갈아 나간다.
  const second = weapon.twin && (pose === 'smear1' || pose === 'wind0');
  const hold = (at: readonly [number, number], a: Arm, edge: boolean) => {
    const deg = Math.round((weapon.brace || look.weapon === 'fists' ? 0 : weapon.rest) + a[0]);
    const piece = turn(look.weapon, weapon.rows, weapon.gx, weapon.gy, deg);
    const x = LEFT + at[0] + a[1];
    const y = top + at[1] + a[2] + bob;
    sheet.stamp(piece.rows, iron, x - piece.x, y - piece.y, { edge });
    if (only || weapon.brace || look.weapon === 'fists') return;
    // 자루를 쥔 손
    const skin = tones(look.skin);
    sheet.set(x, y, skin.M).set(x + 1, y, skin.M).set(x, y + 1, skin.D).set(x + 1, y + 1, skin.D);
  };

  const still: Arm = [-10, 0, 0];
  if (weapon.twin) hold(base.off, second ? arm : still, false);
  if (!only) {
    if (look.back) {
      const b = BACKS[look.back];
      const color = look.backColor ?? look.trim;
      const pal: Palette = { ...BASE_PALETTE, B: look.back === 'tails' ? mix(color, '#8fc4e8', 0.55) : color, W: look.back === 'tails' ? color : look.back === 'wings' ? '#fff3c8' : '#FFFDF7', T: '#7a4c2a', G: look.metal ?? '#FFD24C', X: look.metal ?? '#FFD24C', R: '#D93829' };
      sheet.stamp(b.rows, pal, LEFT + b.x, top + base.chest - 10 + b.y + torso, { cel: look.back === 'halo' ? '' : 'B' });
    }
    const legs = cut(base.rows, base.legs, base.rows.length);
    const low = clothPalette(look, true);
    sheet.stamp(half(legs, false), low, LEFT + (spec.left ? 1 : 0), foot - legs.length - (spec.left ?? 0));
    sheet.stamp(half(legs, true), low, LEFT + (spec.right ? 1 : 0), foot - legs.length - (spec.right ?? 0));
    const chestY = top + base.chest + torso;
    sheet.stamp(cut(base.rows, base.chest, base.legs), clothPalette(look, false), LEFT, chestY);
    if (look.mail) {
      const color = look.mailColor ?? look.metal ?? '#CFD8E8';
      sheet.stamp(MAILS[look.mail], { ...BASE_PALETTE, A: color, G: look.metal ?? '#FFD24C', X: look.glow ?? '#2CE6D8', R: look.trim }, LEFT, chestY, { cel: look.mail === 'plate' || look.mail === 'mantle' ? 'A' : '' });
    }
    const faceY = top + base.face + head;
    sheet.stamp(cut(base.rows, base.face, base.chest), facePalette(look), LEFT, faceY);
    if (look.mask) sheet.stamp(MASKS[look.mask], { ...headPalette(look), T: mix(look.trim, look.cloth, 0.4), A: look.mask === 'hahoe' ? '#d8944a' : (look.hat ?? '#d8944a'), G: '#FFD24C' }, LEFT, faceY, { cel: 'HA' });
    if (look.head === 'base') sheet.stamp(cut(base.rows, 0, base.face), bornHead(look), LEFT, top + head);
    else {
      const art = HEADS[look.head];
      sheet.stamp(art.rows, headPalette(look), LEFT, faceY + art.drop - art.rows.length, { cel: 'HATGLRS' });
    }
  }
  hold(base.hand, second ? still : arm, true);

  const { lean = 0, sx = 1, sy = 1 } = spec;
  if (lean === 0 && sx === 1 && sy === 1) return sheet;
  return sheet.warp((x, y) => {
    const up = foot - 1 - y;
    return [cx + (x - cx - up * lean) / sx, foot - 1 - up / sy];
  });
}
