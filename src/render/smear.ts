import { dither } from './pixel';
import { bakePixelSprite, bakeSmearArc, ELEMENT_PALETTES, SMEAR_CRESCENT_SLASH, type Palette } from './pixelArtKit';
import { scale2, type Rows } from './sheet';
import { fitHeight, sprite, type CellId } from './spriteAssets';
import { hueTint, repaint, type KitElement } from './sprites';

/**
 * 스미어 프레임. 참격은 모두 pixelArtKit의 `bakeSmearArc`를 바탕으로 하고,
 * 휘두르는 순서(앞머리 → 온전한 참격 → 바둑판 꼬리)는 구운 그림의 점을 골라 지워 만든다.
 */
export interface Stamp {
  img: HTMLCanvasElement;
  x: number;
  y: number;
}

/** 가로 베기 · 올려 베기 · 90도 돌린 내려찍기 */
export type Cut = 'slash' | 'rise' | 'slam';

const cache = new Map<string, Stamp>();

function keep(key: string, make: () => Stamp): Stamp {
  const hit = cache.get(key);
  if (hit) return hit;
  const made = make();
  cache.set(key, made);
  return made;
}

const ink = (el: KitElement): Palette => {
  const p = ELEMENT_PALETTES[el];
  return { L: p.L, M: p.M, D: p.D, W: '#FFFFFF' };
};

/** 큰 기술의 참격. 같은 매트릭스를 Scale2x로 다시 찍어 도트 크기는 그대로 두고 두 배로 키운다. */
function bigArc(el: KitElement): HTMLCanvasElement {
  // 'd'는 바둑판 자리에만 찍히는 꼬리라 굽기 전에 미리 솎아 낸다.
  const rows = scale2(SMEAR_CRESCENT_SLASH).map((row, y) => [...row].map((ch, x) => (ch !== 'd' ? ch : (x + y) % 2 === 0 ? 'D' : '.')).join(''));
  return bakePixelSprite(`smear2_${el}`, rows, ink(el), false);
}

function rotate(img: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = img.height;
  out.height = img.width;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.translate(out.width, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, 0, 0);
  }
  return out;
}

// ── 시트의 스미어 네 칸 ──────────────────────────────────────────
export type SheetSmear = 'slash' | 'stab' | 'blast';
const OWN: Record<SheetSmear, Partial<Record<KitElement, CellId>>> = {
  slash: { fire: 'smearFire', ice: 'smearIce' }, stab: { thunder: 'smearThunder' }, blast: { abyss: 'smearAbyss' },
};
const STAND_IN: Record<SheetSmear, CellId> = { slash: 'smearIce', stab: 'smearThunder', blast: 'smearAbyss' };

/** 시트에서 오려 낸 참격·연타·폭발. 제 속성 칸이 없으면 모양만 빌려 색조를 옮긴다. h는 기기 픽셀 */
export function sheetSmear(kind: SheetSmear, el: KitElement, h: number): HTMLCanvasElement | null {
  const own = OWN[kind][el];
  const src = sprite(own ?? STAND_IN[kind]);
  if (!src) return null;
  const size = Math.max(1, Math.round(h));
  return keep(`v${kind}|${el}|${size}`, () => {
    const img = fitHeight(src, size);
    return { img: own ? img : hueTint(img, ELEMENT_PALETTES[el].M, 0.9), x: 0, y: 0 };
  }).img;
}

export const ARC_PHASES = 4;

export function arc(el: KitElement, cut: Cut, phase: number, big: boolean): Stamp {
  return keep(`a${el}|${cut}|${phase}|${big}`, () => {
    const src = big ? bigArc(el) : bakeSmearArc(el);
    const { width: w, height: h } = src;
    // 위에서 아래로 훑는다: 앞머리만 → 전부 → 위쪽부터 성글게 → 끝자락만
    const cutUp = cut === 'rise';
    let img = repaint(src, (x, y) => {
      const v = (cutUp ? h - 1 - y : y) / (h - 1);
      if (phase === 0) return v < 0.58;
      if (phase === 1) return true;
      if (phase === 2) return v > 0.3 ? dither(x, y, 0.45 + v * 0.55) : (x + y) % 2 === 0 && v > 0.12;
      return v > 0.55 && x > w * 0.3 && (x + y) % 2 === 0;
    });
    if (cut === 'slam') img = rotate(img);
    return { img, x: Math.round(img.width * (cut === 'slam' ? 0.5 : 0.55)), y: Math.round(img.height * (cut === 'slam' ? 0.62 : 0.5)) };
  });
}

// ── 타격 불꽃 ───────────────────────────────────────────────
const SPARKS: Record<'small' | 'large', readonly Rows[]> = {
  small: [
    ['..W..', '..W..', 'WWWWW', '..W..', '..W..'],
    ['...L...', '...W...', '..WWW..', 'LWWWWWL', '..WWW..', '...W...', '...L...'],
    ['L.....L', '.M...M.', '.......', '.......', '.......', '.M...M.', 'L.....L'],
  ],
  large: [
    ['.....W.....', '.....W.....', '..L.WWW.L..', '...LWWWL...', '..WWWWWWW..', 'WWWWWWWWWWW', '..WWWWWWW..', '...LWWWL...', '..L.WWW.L..', '.....W.....', '.....W.....'],
    ['M.....L.....M', '.L....W....L.', '..L...W...L..', '...LWWWWWL...', '...WWWWWWW...', '...WWWWWWW...', 'LWWWWWWWWWWWL', '...WWWWWWW...', '...WWWWWWW...', '...LWWWWWL...', '..L...W...L..', '.L....W....L.', 'M.....L.....M'],
    ['M.....M.....M', '.M....L....M.', '..L.......L..', '.............', '.............', '......L......', 'ML...L.L...LM', '......L......', '.............', '.............', '..L.......L..', '.M....L....M.', 'M.....M.....M'],
  ],
};
export const SPARK_PHASES = 3;

export function spark(el: KitElement, large: boolean, phase: number): Stamp {
  return keep(`x${el}|${large}|${phase}`, () => {
    const rows = SPARKS[large ? 'large' : 'small'][phase] ?? SPARKS.small[0]!;
    const img = bakePixelSprite(`spark:${el}:${large}:${phase}`, [...rows], ink(el), false);
    return { img, x: img.width >> 1, y: img.height >> 1 };
  });
}

// ── 부적과 불기둥 ───────────────────────────────────────────
/** 부적이 제자리에서 도는 네 장: 정면 → 비스듬히 → 옆면 → 비스듬히 */
const TALISMAN: readonly Rows[] = [
  ['.PPPPPPP.', 'PPRRRRRPP', 'PPPPRPPPP', 'PPRRRRRPP', 'PPRPPPRPP', 'PPRRRRRPP', 'PPPPRPPPP', 'PPRPRPRPP', 'PPPRRRPPP', 'PPPPRPPPP', '.PPPPPPP.'],
  ['..PPPPP..', '..PRRRP..', '..PPRPP..', '..PRRRP..', '..PRPRP..', '..PRRRP..', '..PPRPP..', '..PRRRP..', '..PPRPP..', '..PPPPP..', '...PPP...'],
  ['....P....', '....P....', '....P....', '....P....', '....P....', '....P....', '....P....', '....P....', '....P....', '....P....', '....P....'],
  ['..QQQQQ..', '..QRRRQ..', '..QRQRQ..', '..QRQRQ..', '..QRRRQ..', '..QQRQQ..', '..QRRRQ..', '..QRQRQ..', '..QRRRQ..', '..QQQQQ..', '...QQQ...'],
];

export function talisman(el: KitElement, turn: number): Stamp {
  const n = ((turn % 4) + 4) % 4;
  return keep(`t${el}|${n}`, () => {
    const img = bakePixelSprite(`talisman:${el}:${n}`, [...(TALISMAN[n] ?? TALISMAN[0]!)], { P: '#FFE9A8', Q: '#D9B766', R: ELEMENT_PALETTES[el].M });
    return { img, x: img.width >> 1, y: img.height >> 1 };
  });
}

/** 솟구치는 기둥. 두 장이 번갈아 일렁인다 */
const PILLAR: readonly Rows[] = [
  [
    '......M......', '......M......', '.....MM...M..', '..M..MLM..M..', '..M.MMLM.MM..', '.MM.MLLMMMM..', '.MMMMLLLMLM..', '.MLMLLWLLLMM.', '.MLLLWWLLLLM.', 'MMLLLWWWLLLM.', 'MLLLWWWWLLLMM', 'MLLWWWWWWLLLM',
    'MLLWWWWWWLLLM', 'MLLWWWWWWWLLM', 'MLLLWWWWWWLLM', 'MMLLWWWWWLLLM', '.MLLWWWWWLLMM', '.MLLLWWWLLLM.', '.MMLLWWWLLMM.', 'D.MMLLLLLMM.D', '.D.MMMMMMM.D.',
  ],
  [
    '.............', '....M........', '....M...M....', '...MM..MM..M.', '...MLM.MLM.M.', '.M.MLMMMLMMM.', '.MMMLLMLLLMM.', '.MLMLLLLLLLM.', 'MMLLLLWWLLLM.', 'MLLLWWWWLLLMM', 'MLLLWWWWWLLLM', 'MLLWWWWWWLLLM',
    'MLLWWWWWWWLLM', 'MLLLWWWWWWLLM', 'MMLLWWWWWWLLM', '.MLLWWWWWWLMM', '.MLLLWWWWLLM.', '.MMLLWWWWLLM.', '..MLLLWWLLMM.', '.D.MMLLLMMM.D', 'D.D.MMMMM.D.D',
  ],
];
export const PILLAR_PHASES = 6;

export function pillar(el: KitElement, phase: number, tall: boolean): Stamp {
  return keep(`p${el}|${phase}|${tall}`, () => {
    const base = PILLAR[phase % 2] ?? PILLAR[0]!;
    const rows = tall ? scale2(base) : [...base];
    const src = bakePixelSprite(`pillar:${el}:${phase % 2}:${tall}`, rows, ink(el), false);
    const { height: h } = src;
    // 바닥에서 솟았다가 위쪽부터 바둑판으로 흩어진다.
    const rise = [0.4, 0.8, 1, 1, 1, 1][phase] ?? 1;
    const fade = [0, 0, 0, 0, 0.45, 0.8][phase] ?? 0;
    const shift = Math.round(h * (1 - rise));
    const img = repaint(src, (x, y) => y + shift < h && (fade === 0 || dither(x, y, 1 - fade * (1.35 - y / h))));
    return { img, x: img.width >> 1, y: h - shift };
  });
}

// ── 바닥 균열 ───────────────────────────────────────────────
const CRACK: readonly Rows[] = [
  ['.........W.........', '.......LWWWL.......', '.........W.........'],
  ['.....M..L...M......', '..M...MLWWLM...L...', '.....LLWWWWWLLM....', '...M..MLWWLM..M....', '......M..L...M.....'],
  ['...D....M....D.....', 'D...DM.DLMD..MD..D.', '.DDMMDMMLLMMDMMDD..', '..D.DMMDMLMDMMD.DD.', '.D...D..DMD...D....', '........D..........'],
  ['...D.........D.....', 'D...D..D..D...D..D.', '.D.D.D.D.D.D.D.D...', '..D.D..D.D..D.D..D.', '.....D...D.........'],
];
export const CRACK_PHASES = CRACK.length;

export function crack(el: KitElement, phase: number, big: boolean): Stamp {
  return keep(`k${el}|${phase}|${big}`, () => {
    const base = CRACK[phase] ?? CRACK[0]!;
    const img = bakePixelSprite(`crack:${el}:${phase}:${big}`, big ? scale2(base) : [...base], ink(el), false);
    return { img, x: img.width >> 1, y: img.height >> 1 };
  });
}
