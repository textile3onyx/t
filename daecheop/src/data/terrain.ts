/** 지형. 이동 비용은 걸음새(Gait)마다 다르고, 방어 보정은 그 칸에 선 부대가 받는다. */
export type TerrainId =
  | 'plain' | 'road' | 'low' | 'forest' | 'hill' | 'mound' | 'mountain'
  | 'river' | 'ford' | 'bridge' | 'wall' | 'breach' | 'gate' | 'fort' | 'camp';

/** 보병, 숲길에 밝은 도부수, 말 탄 부대, 수레 */
export type Gait = 'foot' | 'ranger' | 'horse' | 'siege';

export interface TerrainDef {
  name: string;
  def: number;
  cost: Record<Gait, number>;
  /** 차례가 시작될 때 이 칸에 선 부대가 회복하는 병력 */
  heal: number;
  /** 포차가 노리는 굳은 자리 */
  fortified: boolean;
  note: string;
}

/** 지나갈 수 없음 */
export const BLOCK = 99;

const all = (n: number): Record<Gait, number> => ({ foot: n, ranger: n, horse: n, siege: n });

export const TERRAIN: Record<TerrainId, TerrainDef> = {
  plain: { name: '평지', def: 0, cost: all(1), heal: 0, fortified: false, note: '막힘 없는 땅.' },
  road: { name: '길', def: 0, cost: all(1), heal: 0, fortified: false, note: '다져진 길.' },
  low: { name: '강기슭', def: 0, cost: all(1), heal: 0, fortified: false, note: '물이 불면 잠기는 낮은 땅.' },
  forest: {
    name: '숲', def: 2, cost: { foot: 2, ranger: 1, horse: 3, siege: BLOCK }, heal: 0, fortified: false,
    note: '몸을 숨기기 좋다. 말은 느려지고 수레는 못 들어간다.',
  },
  hill: {
    name: '언덕', def: 2, cost: { foot: 2, ranger: 2, horse: 3, siege: BLOCK }, heal: 0, fortified: false,
    note: '높은 자리. 오르기 힘들다.',
  },
  mound: {
    name: '토산', def: 3, cost: { foot: 2, ranger: 2, horse: 3, siege: BLOCK }, heal: 0, fortified: true,
    note: '성벽보다 높이 쌓아 올린 흙산.',
  },
  mountain: { name: '산', def: 0, cost: all(BLOCK), heal: 0, fortified: false, note: '넘을 수 없다.' },
  river: { name: '강', def: 0, cost: all(BLOCK), heal: 0, fortified: false, note: '깊어서 건널 수 없다.' },
  ford: {
    name: '여울', def: -2, cost: { foot: 2, ranger: 2, horse: 2, siege: BLOCK }, heal: 0, fortified: false,
    note: '걸어서 건너는 얕은 물. 물속에서는 방어가 무너진다.',
  },
  bridge: { name: '다리', def: 0, cost: all(1), heal: 0, fortified: false, note: '강을 건너는 좁은 길목.' },
  wall: { name: '성벽', def: 0, cost: all(BLOCK), heal: 0, fortified: false, note: '넘을 수 없다. 화살과 돌은 넘어간다.' },
  breach: {
    name: '무너진 성벽', def: 1, cost: { foot: 2, ranger: 2, horse: 3, siege: BLOCK }, heal: 0, fortified: false,
    note: '돌무더기를 밟고 드나들 수 있다.',
  },
  gate: {
    name: '성문', def: 3, cost: { foot: 1, ranger: 1, horse: 1, siege: BLOCK }, heal: 0, fortified: true,
    note: '성으로 들어가는 길목. 지키는 쪽이 유리하다.',
  },
  fort: { name: '보루', def: 3, cost: all(1), heal: 5, fortified: true, note: '차례마다 병력 5를 회복한다.' },
  camp: { name: '군영', def: 1, cost: all(1), heal: 0, fortified: false, note: '군막을 친 자리.' },
};

/** 지도 한 글자가 가리키는 지형 */
export const GLYPH: Record<string, TerrainId> = {
  '.': 'plain', '=': 'road', l: 'low', f: 'forest', h: 'hill', m: 'mound', M: 'mountain',
  '~': 'river', ',': 'ford', B: 'bridge', '#': 'wall', G: 'gate', F: 'fort', c: 'camp',
};
