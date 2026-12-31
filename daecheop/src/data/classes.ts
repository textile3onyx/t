import type { Gait } from './terrain';

/** 병종. 창병 ▶ 기병 ▶ 궁병 ▶ 창병으로 물고 물린다. */
export type ClassId = 'spear' | 'sword' | 'archer' | 'cavalry' | 'heavy' | 'horseArcher' | 'siege';

export interface ClassDef {
  name: string;
  /** 한 글자 표지 */
  mark: string;
  hp: number;
  atk: number;
  def: number;
  mov: number;
  rmin: number;
  rmax: number;
  gait: Gait;
  /** 이 병종이 강하게 치는 상대 */
  strong: ClassId[];
  note: string;
}

export const CLASSES: Record<ClassId, ClassDef> = {
  spear: {
    name: '창병', mark: '槍', hp: 24, atk: 10, def: 5, mov: 3, rmin: 1, rmax: 1, gait: 'foot',
    strong: ['cavalry', 'heavy', 'horseArcher'],
    note: '긴 창으로 말을 막는다. 화살에는 약하다.',
  },
  sword: {
    name: '도부수', mark: '刀', hp: 22, atk: 12, def: 4, mov: 4, rmin: 1, rmax: 1, gait: 'ranger',
    strong: [],
    note: '칼과 도끼를 든 보병. 상성이 없고 숲을 평지처럼 지난다.',
  },
  archer: {
    name: '궁병', mark: '弓', hp: 20, atk: 11, def: 2, mov: 3, rmin: 2, rmax: 2, gait: 'foot',
    strong: ['spear'],
    note: '두 칸 밖을 쏜다. 붙으면 반격하지 못한다.',
  },
  cavalry: {
    name: '기병', mark: '騎', hp: 24, atk: 12, def: 3, mov: 5, rmin: 1, rmax: 1, gait: 'horse',
    strong: ['archer', 'horseArcher', 'siege'],
    note: '빠르게 달려 궁병을 짓밟는다. 창 앞에서는 약하다.',
  },
  heavy: {
    name: '중기병', mark: '鎧', hp: 30, atk: 13, def: 6, mov: 4, rmin: 1, rmax: 1, gait: 'horse',
    strong: ['archer', 'horseArcher', 'siege'],
    note: '사람과 말이 모두 갑옷을 둘렀다. 느리지만 단단하다.',
  },
  horseArcher: {
    name: '궁기병', mark: '射', hp: 20, atk: 10, def: 2, mov: 5, rmin: 2, rmax: 2, gait: 'horse',
    strong: [],
    note: '달리며 쏜다. 창병과 기병에게 약하다.',
  },
  siege: {
    name: '포차', mark: '砲', hp: 14, atk: 14, def: 1, mov: 2, rmin: 2, rmax: 3, gait: 'siege',
    strong: [],
    note: '돌을 날린다. 성문·보루·토산 위의 부대에 강하고, 움직인 차례에는 쏘지 못한다.',
  },
};

/** 상성이 맞을 때와 어긋날 때, 포차가 굳은 자리를 칠 때, 잠든 적을 덮칠 때의 배율 */
export const EDGE = { strong: 1.5, weak: 0.75, fortified: 1.5, asleep: 2 } as const;

/** 혹한이 성을 에워싼 쪽에게서 차례마다 깎는 병력 */
export const COLD = 3;

/** 정예 한 단계마다 오르는 능력치 */
export const ELITE = { hp: 0.2, atk: 2, def: 1 } as const;
export const ELITE_NAME = ['', '정예', '최정예'] as const;

/** 공격자가 유리하면 1, 불리하면 -1 */
export function edgeOf(att: ClassId, def: ClassId): 1 | 0 | -1 {
  if (CLASSES[att].strong.includes(def)) return 1;
  if (CLASSES[def].strong.includes(att)) return -1;
  return 0;
}
