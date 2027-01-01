/** 전투 밖 화면에 놓이는 도트 소품. 도깨비 화로와 금강방망이, 던전 삽화 */
import { getBoss, getMonster } from '../data/monsters';
import type { DungeonId } from '../store/types';
import { OUTLINE, mirror, scale2, Sheet, tones, turn } from './sheet';
import { WEAPON_CLUB, type Palette } from './pixelArtKit';
import { fitHeight, sprite } from './spriteAssets';
import { drawFrame, yokaiFrame, type Frame } from './sprites';

type Ctx = CanvasRenderingContext2D;

// ── 도깨비 화로 ─────────────────────────────────────────────────
/** 도깨비 얼굴을 한 화로의 왼쪽 절반. 벌린 입이 불구덩이다 */
const FURNACE = mirror([
  '..G.............',
  '..GG............',
  '..GgG...BBBBBBBB',
  '...GgGBBBBBBBBBB',
  '....GBBBBBBBBBBB',
  '...BBBBBBBBBBBBB',
  '..BBKKKKBBBBBBBB',
  '..BBBWWKKBBBBBBB',
  '..BBBWCWWKBBBBBG',
  '.BBBBBWWWBBBBBGG',
  '.BBBBBBBBBBBBBGG',
  '.BBBrrrrrrrrrrrr',
  '.BBrWooooWoooooo',
  '.BBrWWoooWWooooo',
  '.BBroWooooyyyyyy',
  '.BBrooooyyyyyyyy',
  '.BBroooyyyywwwww',
  '.BBrooyyyywwwwww',
  '.BBBrrrrrrrrrrrr',
  'GGGGGGGGGGGGGGGG',
  'gggggggggggggggg',
  '.BBBBBBBBBBBBBBB',
  '.BBBB.......BBBB',
  '.GGGG.......GGGG',
]);
const ANVIL = [
  '..HHHHHHHHHHHH..........',
  '..hhhhhhhhhhhh..........',
  'AAAAAAAAAAAAAAAAAAAAAAAA',
  'AAAAAAAAAAAAAAAAAAAAAAA.',
  '.AAAAAAAAAAAAAAAAAAAA...',
  '....AAAAAAAAAAAAAA......',
  '......AAAAAAAAAA........',
  '......AAAAAAAAAA........',
  '....AAAAAAAAAAAAAA......',
  '...AAAAAAAAAAAAAAAA.....',
];
const W = 50;
const H = 42;
/** 방망이를 쥔 자리와 프레임마다의 각도. 0이 똑바로 선 자세이고 음수가 화로 쪽이다 */
const GRIP = { x: 43, y: 25 };
const SWING = [24, 40, 58, -76, -70, -20] as const;
/** 시트 망치의 각도. 그림이 이미 비스듬히 들려 있어 0이 들어 올린 자세다 */
const STROKE = [4, 16, 30, -54, -48, -18] as const;
export const FORGE_FRAMES = SWING.length;
const STRIKE = 3;
const SPARKS = [[-9, -6], [-6, -12], [-2, -8], [3, -13], [7, -7], [11, -10], [-13, -3], [13, -3], [-4, -16], [8, -15]] as const;
const CLUB = scale2(WEAPON_CLUB);

const baked = new Map<string, HTMLCanvasElement>();

/** 0은 쉬는 자세, 3이 내려친 순간이다. heat는 달군 쇠의 등급 색, flame은 불길의 흔들림(0·1) */
function forgeArt(frame: number, heat: string, flame: number): HTMLCanvasElement {
  const key = `forge:${frame}:${heat}:${flame}`;
  const hit = baked.get(key);
  if (hit) return hit;
  const s = new Sheet(W, H);
  const hot = tones(heat);
  const pal: Palette = {
    B: '#33457a', G: '#D4A24C', g: '#7d5718', K: OUTLINE, W: '#F4F1EA', C: '#2CE6D8', r: '#5e1408',
    o: flame ? '#FF5722' : '#FF6E3A', y: flame ? '#FFA02E' : '#FFC940', w: '#FFF1A8',
    A: '#8494b8', H: hot.L, h: heat,
  };
  s.stamp(FURNACE, pal, 1, 8, { cel: 'B' });
  // 머리 위로 새어 나오는 불길
  for (let x = 0; x < 16; x++) {
    const tall = 2 + Math.round(2.4 + Math.sin(x * 1.5 + flame * 2.4) * 2.4 + Math.sin(x * 0.7) * 1.4);
    for (let y = 0; y < tall; y++) s.set(9 + x, 9 - y, y < tall * 0.4 ? '#FFF1A8' : y < tall * 0.75 ? '#FFC940' : '#FF5722');
  }
  const dent = frame === STRIKE ? 1 : 0;
  s.stamp(ANVIL, pal, 14, H - 11 + dent, { cel: 'A', edge: true });
  const club = turn('forge-club', CLUB, 6, 17, SWING[frame] ?? 0);
  s.stamp(club.rows, { G: '#FFD24C', R: '#D93829', T: '#7a4a26' }, GRIP.x - club.x, GRIP.y - club.y, { cel: 'GT', edge: true });
  if (frame >= STRIKE) {
    const k = (frame - 2) / 3;
    const colors = ['#FFFFFF', '#FFC940', '#FF6E3A'];
    SPARKS.forEach(([x, y], i) => {
      const [px, py] = [Math.round(24 + x * (0.5 + k)), Math.round(H - 12 + y * (0.4 + k) + k * k * 6)];
      const c = colors[(i + frame) % 3] ?? '#FFFFFF';
      const size = frame === STRIKE ? 2 : 1;
      for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) s.set(px + a, py + b, c);
    });
  }
  const made = s.bake(key);
  baked.set(key, made);
  return made;
}

/** 화로와 화로, 내려치는 방망이를 창 아래에 맞춰 그린다. w·h는 기기 픽셀 */
export function paintForge(ctx: Ctx, w: number, h: number, frame: number, heat: string, flame: number): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  const furnace = sprite('furnace');
  const hammer = sprite('hammer');
  if (!furnace) {
    const art = forgeArt(frame, heat, flame);
    const k = Math.max(1, Math.floor(Math.min(w / art.width, h / art.height)));
    ctx.drawImage(art, Math.round((w - art.width * k) / 2), h - art.height * k, art.width * k, art.height * k);
    return;
  }
  // 오른쪽 아래에 화로와 모루를 두고 망치가 휘둘러질 자리를 비워 둔다. 왼쪽 뒤에는 슬롯의 주인이 선다.
  const size = Math.min(h * 0.62, (w * 0.8 * furnace.height) / furnace.width);
  const body = fitHeight(furnace, size);
  const x = Math.round(w - body.width - size * 0.1);
  const y = h - body.height;
  const dent = frame === STRIKE ? Math.round(size * 0.012) : 0;
  ctx.drawImage(body, x, y + dent);
  // 모루의 달아오른 자리
  const [ax, ay] = [x + body.width * 0.66, y + size * 0.6];
  if (hammer) {
    const club = fitHeight(hammer, size * 0.52);
    ctx.save();
    ctx.translate(ax + club.height * 0.7, ay - club.height * 0.2);
    ctx.rotate(((STROKE[frame] ?? 0) * Math.PI) / 180);
    // 자루 끝을 쥐고 휘두른다.
    ctx.drawImage(club, -Math.round(club.width * 0.92), -Math.round(club.height * 0.86));
    ctx.restore();
  }
  if (frame >= STRIKE) {
    const k = (frame - 2) / 3;
    const unit = Math.max(2, Math.round(size / 44));
    SPARKS.forEach(([sx, sy], i) => {
      ctx.fillStyle = ['#FFFFFF', '#FFC940', '#FF6E3A'][(i + frame) % 3] ?? '#FFFFFF';
      const r = frame === STRIKE ? Math.round(unit * 1.5) : unit;
      ctx.fillRect(Math.round(ax + sx * (0.4 + k) * unit * 0.8), Math.round(ay + sy * (0.4 + k) * unit * 0.8), r, r);
    });
  }
}

// ── 던전 삽화 ───────────────────────────────────────────────────
/** 던전마다 그 안에 버티고 선 요괴 */
const KEEPER: Record<DungeonId, () => { shape: Parameters<typeof yokaiFrame>[0]; color: string; accent: string }> = {
  golem: () => getBoss('goldGolem'),
  brazier: () => getBoss('brazier'),
  ruins: () => getMonster('boneguard'),
};

export function paintDungeon(ctx: Ctx, w: number, h: number, id: DungeonId): void {
  const { shape, color, accent } = KEEPER[id]();
  paintYokai(ctx, w, h, yokaiFrame(shape, color, accent, 1, 'idle0'));
}

/** 요괴 하나를 칸에 가득 차게 세운다. 왼쪽을 본다. */
export function paintYokai(ctx: Ctx, w: number, h: number, f: Frame): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  if (f.stance) {
    const img = fitHeight({ canvas: f.img, width: f.img.width, height: f.img.height }, Math.min(h * 0.84, (w * 0.96 * f.img.height) / f.img.width));
    drawFrame(ctx, img, { ...f, img, x: img.width / 2, y: img.height, k: 1 }, Math.round(w / 2), Math.round(h * 0.94), -1);
    return;
  }
  const k = Math.max(1, Math.floor(Math.min((h * 0.9) / f.tall, (w * 0.95) / f.wide)));
  drawFrame(ctx, f.img, { ...f, k }, Math.round(w / 2), Math.round(h * 0.94), -1);
}
