/** 고등급 영웅을 처음 만났을 때 한 번 재생하는 등장 장면. 도감에서 다시 볼 수 있다. */
export type SceneryId = 'flame' | 'judgment' | 'tide' | 'void' | 'roots' | 'beams' | 'gate' | 'petals' | 'magma' | 'storm' | 'blizzard';

/** 고유 무기 스미어. at은 첫 타격에서 몇 초 뒤인지, tilt는 기울기(도) */
export interface SceneSmear {
  kind: 'crescent' | 'wedge' | 'sigil';
  at: number;
  r: number;
  tilt?: number;
  up?: boolean;
  /** 가슴 높이 기준 위치(도트) */
  x?: number;
  y?: number;
}

export interface Cutscene {
  /** 이명. 도감의 칭호보다 거창하게 부른다 */
  epithet: string;
  /** 등장 대사 한 줄 */
  line: string;
  color: string;
  deep: string;
  scenery: SceneryId;
  smears: readonly SceneSmear[];
}

export const CUTSCENES: Readonly<Record<string, Cutscene>> = {
  // ── UR ──────────────────────────────────
  elkarion: {
    epithet: '여덟 번째 새벽의 검', line: '재가 되어도 좋다. 나는 거기서 다시 시작하니까.', color: '#ff8a2a', deep: '#5a120c', scenery: 'flame',
    smears: [{ kind: 'crescent', at: 0, r: 46, tilt: -24, x: 8 }, { kind: 'crescent', at: 0.12, r: 40, tilt: 28, up: true, x: 12 }],
  },
  reivine: {
    epithet: '하늘이 내린 판결', line: '변론은 끝났다. 하늘이 답할 차례다.', color: '#ffd84a', deep: '#4a3410', scenery: 'judgment',
    smears: [{ kind: 'crescent', at: 0, r: 48, tilt: 8, x: 8 }, { kind: 'sigil', at: 0.1, r: 20, x: 22, y: -4 }],
  },
  nasra: {
    epithet: '가라앉은 왕국의 마지막 파도', line: '물러서라. 이 뒤로는 전부 바다다.', color: '#3fd0e8', deep: '#0a3450', scenery: 'tide',
    smears: [{ kind: 'wedge', at: 0, r: 62, y: -7 }, { kind: 'wedge', at: 0.09, r: 68, y: 5 }, { kind: 'wedge', at: 0.18, r: 74, y: -1 }],
  },
  silvar: {
    epithet: '걸어 나온 세계수', line: '천 년을 기다렸다. 이제는 내가 걸어가마.', color: '#a8e05a', deep: '#1e3a14', scenery: 'roots',
    smears: [{ kind: 'crescent', at: 0, r: 42, tilt: 40, x: 10, y: 6 }, { kind: 'sigil', at: 0.08, r: 24, x: 4, y: 14 }],
  },
  orpheon: {
    epithet: '백 수 앞의 심연', line: '그대가 올 줄도, 고개를 끄덕일 줄도 알고 있었지.', color: '#c07aff', deep: '#24104a', scenery: 'void',
    smears: [{ kind: 'sigil', at: 0, r: 24, x: 24, y: -6 }, { kind: 'sigil', at: 0.12, r: 14, x: -22, y: -20 }, { kind: 'sigil', at: 0.2, r: 14, x: 30, y: 16 }],
  },
  // ── SSR ─────────────────────────────────
  arden: {
    epithet: '왕 없는 기사단의 서약', line: '맹세는 사람보다 오래 산다. 오늘부터 그대의 것이다.', color: '#ffe9a0', deep: '#2c3560', scenery: 'beams',
    smears: [{ kind: 'wedge', at: 0, r: 76, y: 0 }, { kind: 'crescent', at: 0.12, r: 36, tilt: -10, x: 10 }],
  },
  morkan: {
    epithet: '닫힌 성문', line: '열쇠는 오래전에 삼켰다. 아무도 지나가지 못한다.', color: '#b45aea', deep: '#20102e', scenery: 'gate',
    smears: [{ kind: 'crescent', at: 0, r: 44, tilt: 52, x: 8 }, { kind: 'crescent', at: 0.14, r: 44, tilt: -48, up: true, x: 8 }],
  },
  belisa: {
    epithet: '막이 내리지 않는 무대', line: '박수는 마지막에 부탁해요. 손이 남아 있다면.', color: '#ff5a86', deep: '#3e0a22', scenery: 'petals',
    smears: [{ kind: 'crescent', at: 0, r: 34, tilt: -36, x: 12 }, { kind: 'crescent', at: 0.08, r: 38, tilt: 14, up: true, x: 12 }, { kind: 'wedge', at: 0.18, r: 72, y: -2 }],
  },
  targon: {
    epithet: '분화구의 심장', line: '주먹이 식기 전에 다음 놈을 데려와라!', color: '#ff6a2a', deep: '#48100a', scenery: 'magma',
    smears: [{ kind: 'wedge', at: 0, r: 46, y: -9 }, { kind: 'wedge', at: 0.07, r: 52, y: 6 }, { kind: 'wedge', at: 0.14, r: 48, y: -3 }, { kind: 'wedge', at: 0.21, r: 58, y: 1 }],
  },
  torben: {
    epithet: '벼락을 앞지른 자', line: '천둥소리가 들렸나? 그럼 이미 늦은 거다.', color: '#ffe04a', deep: '#122a5a', scenery: 'storm',
    smears: [{ kind: 'crescent', at: 0, r: 48, tilt: 62, x: 10 }, { kind: 'wedge', at: 0.12, r: 70, y: 2 }],
  },
  isolde: {
    epithet: '여름을 모르는 마녀', line: '춥다고요? 이상하네요. 아직 시작도 안 했는데.', color: '#9ae4ff', deep: '#12265c', scenery: 'blizzard',
    smears: [{ kind: 'sigil', at: 0, r: 26, x: 22, y: -8 }, { kind: 'sigil', at: 0.14, r: 16, x: -20, y: 4 }],
  },
};
