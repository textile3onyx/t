import type { FactionId } from '../data/types';
import { FACTIONS } from '../data/units';

/*
 * 부대 그림. 16×16 격자에 글자 하나가 도트 하나다. 모두 오른쪽을 보고 서 있고, 적은 좌우를 뒤집어 쓴다.
 * 테두리는 그리지 않는다. 구울 때 그림 둘레에 어두운 한 줄을 두른다.
 */

/** 세력과 상관없는 색 */
const FIXED: Record<string, string> = {
  K: '#17121c', s: '#f2c79c', S: '#cf9569', h: '#2b2030', g: '#e6e2d8',
  m: '#e3e8f0', M: '#9aa4b5', N: '#565e70',
  w: '#a2713f', W: '#63401f', l: '#3f2c20',
  r: '#d8452f', y: '#f0c75e', Y: '#b98a2e', b: '#f7f4ec', x: '#cfd3da',
  f: '#a8804f', F: '#6e4d2b', n: '#241812',
};

/** 말의 털빛: 밝은 면, 몸, 그늘 */
const HORSE: Record<FactionId | 'white' | 'black' | 'grey', [string, string, string]> = {
  goguryeo: ['#a9744a', '#84552f', '#5b3a20'],
  goryeo: ['#b98455', '#92603a', '#643f24'],
  sui: ['#c9a676', '#a5814f', '#735733'],
  tang: ['#7d6a5c', '#57483e', '#392e28'],
  khitan: ['#b39a6c', '#8c744a', '#5f4d30'],
  white: ['#f4f1ea', '#d5d0c4', '#a09a8d'],
  black: ['#5a5560', '#36323b', '#1f1c23'],
  grey: ['#c2c6cc', '#959aa3', '#666b75'],
};

const SPRITES: Record<string, string[]> = {
  spear: [
    '................',
    '...........m....',
    '....MMMMM..m....',
    '...MmmmmmM.w....',
    '...MsssssM.w....',
    '...sssKsKs.w....',
    '....sssss.sw....',
    '..cCCCCCCcsw....',
    '..cCCCCCCc.w....',
    '..tttttttt.w....',
    '..cCCCCCCc.w....',
    '..cdcccdcc.w....',
    '...ll..ll..w....',
    '...ll..ll..w....',
    '..lll.lll..w....',
    '................',
  ],
  sword: [
    '................',
    '.....hh......m..',
    '....hhhh....mm..',
    '...hhhhhh..mm...',
    '...ttttttt.mm...',
    '...sssKsKs.m....',
    '....sssss.mm....',
    '..cCCCCCCcsW....',
    '.McCCCCCCc......',
    'MmMttttttt......',
    'MmMCCCCCCc......',
    '.MMdcccdcc......',
    '...ll..ll.......',
    '...ll..ll.......',
    '..lll.lll.......',
    '................',
  ],
  archer: [
    '................',
    '.......b........',
    '....ddddd.......',
    '...ddddddd..w...',
    '...sssssss.x.w..',
    '...sssKsKs.x..w.',
    '.b..sssss..x..w.',
    '.wcCCCCCCssx..w.',
    '.wcCCCCCCc.x..w.',
    '.wtttttttt.x.w..',
    '..cCCCCCCc..w...',
    '..cdcccdcc......',
    '...ll..ll.......',
    '...ll..ll.......',
    '..lll.lll.......',
    '................',
  ],
  cavalry: [
    '................',
    '.....MMMM.......',
    '....MmmmmM...m..',
    '....MssssM..m...',
    '....sKsKss.w....',
    '.....ssss.w..n..',
    '....cCCCcsw.qee.',
    '....cCCCc..nqeKe',
    '.nEetttttennqeee',
    '.nEeeelleeeeqe..',
    '..EeeeeeeeeeE...',
    '..EEeeeeeeeEE...',
    '..E.E.....E.E...',
    '..E.E.....E.E...',
    '..n.n.....n.n...',
    '................',
  ],
  heavy: [
    '......r.........',
    '.....MMMM.......',
    '....MmmmmM...m..',
    '....MmmmmM..m...',
    '....MsKsKM.w....',
    '.....MMMM.w..n..',
    '....MmmmMsw.mMM.',
    '....McmcM..NmMKM',
    '.nNMtttttMNNmMMM',
    '.nNMmMllMmMMmM..',
    '..NMmMmMmMmMN...',
    '..NtttttttttN...',
    '..E.E.....E.E...',
    '..E.E.....E.E...',
    '..n.n.....n.n...',
    '................',
  ],
  horseArcher: [
    '................',
    '.....FFFF..w....',
    '....FffffFx.w...',
    '....FssssFx.w...',
    '....sKsKssx.w...',
    '.....ssss.xw.n..',
    '....cCCCcs..qee.',
    '....cCCCc..nqeKe',
    '.nEetttttennqeee',
    '.nEeeelleeeeqe..',
    '..EeeeeeeeeeE...',
    '..EEeeeeeeeEE...',
    '..E.E.....E.E...',
    '..E.E.....E.E...',
    '..n.n.....n.n...',
    '................',
  ],
  siege: [
    '................',
    '............WN..',
    '...........Ww...',
    '..........Ww....',
    '.........Ww.....',
    '....W...Ww......',
    '....WW.Ww.......',
    '....WwWw........',
    '...NWwWW........',
    '..NN.wW.W.......',
    '..N.wW...W......',
    '...wW.....W.....',
    '..wWwwwwwwwW....',
    '.tWWWWWWWWWWt...',
    '..NN......NN....',
    '................',
  ],
  // ── 장수 ──
  eulji: [
    '....b...b.......',
    '....b...b.......',
    '....yhhhy.......',
    '...hhhhhhh......',
    '...sssssss......',
    '...sssKsKs...m..',
    '...hsssshh..m...',
    '..yCCCCCCys.m...',
    '..cCCyCCCc.Ym...',
    '..cCCyCCCc......',
    '..ttttyttt......',
    '..cCCyCCCc......',
    '..cCCyCCCc......',
    '..cdcccdcc......',
    '..ll....ll......',
    '................',
  ],
  yeon: [
    '.W...r....W.....',
    '..m.rrr..m......',
    '..m.NNNN.m......',
    '...mNmmmNm......',
    '...NsssssN......',
    '...sssKsKs....m.',
    '...hhssshh...m..',
    '.cyNNNNNNys.m...',
    '.cNNyNNyNN.Ym...',
    '.cNNNyyNNN......',
    '.ctttttttt......',
    '.cNNNNNNNN......',
    '.c.NN..NN.......',
    '...ll..ll.......',
    '..lll.lll.......',
    '................',
  ],
  ansi: [
    '......r.........',
    '.....rr.........',
    '....MMMMM.......',
    '...MmmmmmM..w...',
    '...MsssssM.x.w..',
    '...sssKsKs.x..w.',
    '.b..sssss..x..w.',
    '.wyCCCCCCssx..w.',
    '.wcCCyCCCc.x..w.',
    '.wtttttttt.x.w..',
    '..cCCyCCCc..w...',
    '..cdcccdcc......',
    '...ll..ll.......',
    '...ll..ll.......',
    '..lll.lll.......',
    '................',
  ],
  gang: [
    '................',
    '....KKKKK.......',
    '...KKKKKKK..ttt.',
    '..KKhhhhhKK.ttt.',
    '...sssssss..w...',
    '...sssKsKs..w...',
    '...gsssssg..w...',
    '..cCgggggCcsw...',
    '..cCCgggCCc.w...',
    '..cCCCgCCCc.w...',
    '..tttttttttt....',
    '..cCCCCCCCc.....',
    '..cCCCCCCCc.....',
    '..cdccccdcc.....',
    '...ll...ll......',
    '................',
  ],
  minch: [
    '......r.........',
    '.....MMMM.....m.',
    '....MmmmmM...m..',
    '....MssssM..m...',
    '....sKsKss.m....',
    '.....ssss.Y..n..',
    '..ccyCCCys..qee.',
    '.cccyCyCy..nqeKe',
    '.nEeyyyyyennqeee',
    '.nEeeelleeeeqe..',
    '..EeeeeeeeeeE...',
    '..EEeeeeeeeEE...',
    '..E.E.....E.E...',
    '..E.E.....E.E...',
    '..n.n.....n.n...',
    '................',
  ],
  captain: [
    '......r.........',
    '.....rr......m..',
    '....MMMMM...mm..',
    '...MmmmmmM.mm...',
    '...MsssssM.mm...',
    '...sssKsKs.m....',
    '....sssss.mm....',
    '..yCCCCCCysW....',
    '..cCCCCCCc......',
    '..tttttttt......',
    '..cCCCCCCc......',
    '..cdcccdcc......',
    '...ll..ll.......',
    '...ll..ll.......',
    '..lll.lll.......',
    '................',
  ],
  general: [
    '.....rr....mm...',
    '....rrr....mm...',
    '....MMMMM...m...',
    '...MmmmmmM..w...',
    '...MsssssM..w...',
    '...sssKsKs..w...',
    '...hhssshh..w...',
    '.ryCCCCCCys.w...',
    '.ryCCyyCCyy.w...',
    '.rcCCyyCCc..w...',
    '.rtttttttt..w...',
    '.rcCCCCCCc......',
    '.r.cdccdc.......',
    '...ll..ll.......',
    '..lll.lll.......',
    '................',
  ],
  rider: [
    '.....rr.........',
    '.....MMMM.....m.',
    '....MmmmmM...m..',
    '....MssssM..m...',
    '....sKsKss.m....',
    '.....hssh.Y..n..',
    '..rryCCCys..qee.',
    '.rrryCyCy..nqeKe',
    '.nEeyyyyyennqeee',
    '.nEeeelleeeeqe..',
    '..EeeeeeeeeeE...',
    '..EEeeeeeeeEE...',
    '..E.E.....E.E...',
    '..E.E.....E.E...',
    '..n.n.....n.n...',
    '................',
  ],
};

/** 그림이 같은 장수는 말과 깃의 색으로 가른다. */
const ALIAS: Record<string, { art: string; horse?: 'white' | 'black' | 'grey'; plume?: string }> = {
  minch: { art: 'minch', horse: 'white' },
  jonghyeon: { art: 'minch', horse: 'grey', plume: '#f0c75e' },
  rider: { art: 'rider', horse: 'black' },
};

export const SPRITE_SIZE = 16;

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * amount)));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

function paletteFor(id: string, faction: FactionId): Record<string, string> {
  const f = FACTIONS[faction];
  const alias = ALIAS[id];
  const [light, body, dark] = HORSE[alias?.horse ?? faction];
  const out: Record<string, string> = {
    ...FIXED, c: f.cloth, C: f.light, d: shade(f.cloth, 0.68), t: f.trim, q: light, e: body, E: dark,
  };
  if (alias?.plume) out.r = alias.plume;
  // 거란은 투구 대신 털모자를 쓴다.
  if (faction === 'khitan' && !alias) {
    out.M = FIXED.F!;
    out.m = FIXED.f!;
  }
  return out;
}

export type SpriteTone = 'normal' | 'done' | 'white';

const cache = new Map<string, HTMLCanvasElement>();

/**
 * 부대 그림 한 장을 굽는다. 18×18(그림 16에 테두리 한 줄씩)이고, 화면에는 정수배로만 키워 붙인다.
 * `done`은 행동을 마친 부대의 잿빛, `white`는 맞는 순간의 섬광이다.
 */
export function bakeSprite(id: string, faction: FactionId, flip: boolean, tone: SpriteTone = 'normal'): HTMLCanvasElement {
  const key = `${id}|${faction}|${flip ? 1 : 0}|${tone}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const rows = SPRITES[ALIAS[id]?.art ?? id] ?? SPRITES.spear!;
  const pal = paletteFor(id, faction);
  const size = SPRITE_SIZE + 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const solid = (x: number, y: number): boolean => {
    const ch = rows[y]?.[flip ? SPRITE_SIZE - 1 - x : x];
    return !!ch && ch !== '.';
  };
  // 테두리: 그림에 닿은 빈 칸을 어둡게 칠한다.
  ctx.fillStyle = tone === 'white' ? '#ffffff' : '#120e17';
  for (let y = -1; y <= SPRITE_SIZE; y++) {
    for (let x = -1; x <= SPRITE_SIZE; x++) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  for (let y = 0; y < SPRITE_SIZE; y++) {
    for (let x = 0; x < SPRITE_SIZE; x++) {
      const ch = rows[y]?.[flip ? SPRITE_SIZE - 1 - x : x];
      if (!ch || ch === '.') continue;
      let color = pal[ch] ?? '#ff00ff';
      if (tone === 'white') color = '#ffffff';
      else if (tone === 'done') color = grey(color);
      ctx.fillStyle = color;
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  cache.set(key, canvas);
  return canvas;
}

function grey(color: string): string {
  let r: number;
  let g: number;
  let b: number;
  if (color.startsWith('#')) {
    const n = parseInt(color.slice(1), 16);
    r = n >> 16;
    g = (n >> 8) & 255;
    b = n & 255;
  } else {
    const m = color.match(/\d+/g)!.map(Number);
    r = m[0]!;
    g = m[1]!;
    b = m[2]!;
  }
  const l = 0.3 * r + 0.59 * g + 0.11 * b;
  const mix = (c: number) => Math.round((c * 0.35 + l * 0.65) * 0.62);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export function spriteIds(): string[] {
  return [...Object.keys(SPRITES), ...Object.keys(ALIAS).filter((id) => !(id in SPRITES))];
}

/** 개발 중 확인: 줄 길이가 어긋난 그림을 찾는다. */
export function checkSprites(): string[] {
  const out: string[] = [];
  for (const [id, rows] of Object.entries(SPRITES)) {
    if (rows.length !== SPRITE_SIZE) out.push(`${id}: ${rows.length}줄`);
    rows.forEach((row, y) => {
      if (row.length !== SPRITE_SIZE) out.push(`${id} ${y}번째 줄: ${row.length}칸`);
    });
  }
  return out;
}
