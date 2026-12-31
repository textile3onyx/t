import type { HeroLook } from '../data/heroes';
import type { TrimmedSprite } from './spriteAssets';

/**
 * 시트의 주인공에게 장비 색을 입힌다. 원본 그림의 점을 하나도 새로 찍지 않고
 * 방망이·머리띠와 뿔·도포의 색 영역만 골라 밝기를 지킨 채 물들인다.
 * 등급은 큰 면의 색으로, 종류는 자루·뿔·허리띠의 색으로 구분한다.
 */
type Rgb = readonly [number, number, number];

const HAFT: Partial<Record<HeroLook['weapon'], string>> = {
  dagger: '#c8a078', hwando: '#c03028', axe: '#6a4a30', bigaxe: '#6a4a30', spear: '#2f8a68', trident: '#2f8a68',
  club: '#d8a838', greatclub: '#d8a838', wolgeom: '#4668c8', sainsword: '#8a3ad0',
};
const HORN: Partial<Record<HeroLook['head'], string>> = {
  dugeon: '#b8a48a', jeonrip: '#b8a48a', helm: '#8fa6c8', haetae: '#8fa6c8', sangtu: '#e07048', wild: '#e07048', horn2: '#FFD24C', horn3: '#FFD24C', crown: '#fff0c0',
};
const SASH: Record<NonNullable<HeroLook['mail']>, string> = { plate: '#c8963c', chain: '#a8b4c8', scale: '#22b8ac', mantle: '#D93829' };

const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const luma = ([r, g, b]: Rgb) => 0.3 * r + 0.59 * g + 0.11 * b;

/** 밝기를 지키고 색만 옮긴다. ref는 그 영역의 평소 밝기로, 밝은 색을 입히면 조금 밝아진다. */
function stain(from: Rgb, to: Rgb, ref: number): Rgb {
  const lift = Math.min(1.5, Math.max(0.72, 1 + 0.5 * (luma(to) / ref - 1)));
  const shift = luma(from) * lift - luma(to) * Math.min(1, (luma(from) * lift) / Math.max(1, luma(to)));
  const k = Math.min(1, (luma(from) * lift) / Math.max(1, luma(to)));
  return [0, 1, 2].map((i) => Math.min(255, Math.max(0, (to[i] ?? 0) * k + shift))) as unknown as Rgb;
}

/** 방망이의 중심선. 고리에서 머리 끝까지(386×400 그림 기준) */
const CLUB = { x0: 62, y0: 305, x1: 382, y1: 186 } as const;

const dyed = new Map<string, TrimmedSprite>();

/** key는 `무기|투구|갑옷` 외형 열쇠. 비어 있는 부위는 원본 색을 그대로 둔다. */
export function dyeLeader(src: TrimmedSprite, key: string, look: HeroLook): TrimmedSprite {
  const hit = dyed.get(key);
  if (hit) return hit;
  const [w, h, a] = key.split('|');
  const canvas = document.createElement('canvas');
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return src;
  ctx.drawImage(src.canvas, 0, 0);
  const img = ctx.getImageData(0, 0, src.width, src.height);
  const d = img.data;
  const blade = w ? rgb(look.blade ?? '#8d93a6') : null;
  const haft = w ? rgb(HAFT[look.weapon] ?? '#d8a838') : null;
  const band = h ? rgb(look.hat ?? '#D93829') : null;
  const horn = h ? rgb(HORN[look.head] ?? '#FFD24C') : null;
  const cloth = a ? rgb(look.cloth) : null;
  const sash = a ? rgb(SASH[look.mail ?? 'plate']) : null;
  const metal = a ? rgb(look.metal ?? '#FFD24C') : null;
  const len = Math.hypot(CLUB.x1 - CLUB.x0, CLUB.y1 - CLUB.y0);
  for (let py = 0; py < src.height; py++) {
    const y = (py / src.height) * 400;
    for (let px = 0; px < src.width; px++) {
      const i = (py * src.width + px) * 4;
      if ((d[i + 3] ?? 0) < 8) continue;
      const c: Rgb = [d[i] ?? 0, d[i + 1] ?? 0, d[i + 2] ?? 0];
      const max = Math.max(...c);
      const min = Math.min(...c);
      const sat = max > 0 ? (max - min) / max : 0;
      if (sat < 0.2 || max < 26) continue;
      const span = max - min;
      const hue = 60 * (max === c[0] ? ((c[1] - c[2]) / span + 6) % 6 : max === c[1] ? (c[2] - c[0]) / span + 2 : (c[0] - c[1]) / span + 4);
      const x = (px / src.width) * 386;
      const gold = hue >= 29 && hue <= 64 && sat > 0.3;
      let to: Rgb | null = null;
      let ref = 120;
      const away = Math.abs((CLUB.x1 - CLUB.x0) * (CLUB.y0 - y) - (CLUB.x0 - x) * (CLUB.y1 - CLUB.y0)) / len;
      const head = x > 252 && y > 160 && y < 256;
      if ((head && (gold || (hue < 29 && max < 150))) || (gold && x < 252 && y > 200 && away < (x < 95 ? 24 : 13))) {
        to = head ? blade : haft;
      } else if (gold && y < 78) {
        to = horn;
        ref = 150;
      } else if (hue >= 190 && hue <= 255 && y > 190) {
        to = cloth;
        ref = 62;
      } else if ((hue < 13 || hue > 342) && sat > 0.5) {
        if (y < 200 && (y < 122 || x < 84)) {
          to = band;
          ref = 84;
        } else if (y > 196) {
          to = sash;
          ref = 84;
        }
      } else if (gold && y > 236) {
        to = metal;
        ref = 130;
      }
      if (!to) continue;
      const out = stain(c, to, ref);
      d[i] = out[0];
      d[i + 1] = out[1];
      d[i + 2] = out[2];
    }
  }
  ctx.putImageData(img, 0, 0);
  if (dyed.size > 40) dyed.clear();
  const made = { canvas, width: src.width, height: src.height };
  dyed.set(key, made);
  return made;
}
