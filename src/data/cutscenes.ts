/** 고등급 영웅을 처음 만났을 때 한 번 재생하는 등장 장면. 도감에서 다시 볼 수 있다. */
export type SceneryId = 'flame' | 'judgment' | 'tide' | 'void' | 'roots' | 'beams' | 'gate' | 'petals' | 'magma' | 'storm' | 'blizzard';

/** 고유 무기 스미어. at은 첫 타격에서 몇 초 뒤인지 */
export interface SceneSmear {
  /** 가로 베기 · 올려 베기 · 내려찍기 · 찌르기 · 터뜨리기 */
  cut: 'slash' | 'rise' | 'slam' | 'stab' | 'blast';
  at: number;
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
    epithet: '여덟 번째 새벽의 삼족오', line: '재가 되어도 좋다. 나는 거기서 다시 날아오르니.', color: '#FF7A2A', deep: '#5a140a', scenery: 'flame',
    smears: [{ cut: 'slash', at: 0, x: 24 }, { cut: 'rise', at: 0.14, x: 28 }],
  },
  reivine: {
    epithet: '하늘이 내린 판결', line: '변명은 끝났느냐. 이제 하늘이 답할 차례다.', color: '#FFD60A', deep: '#4a3208', scenery: 'judgment',
    smears: [{ cut: 'slash', at: 0, x: 24 }, { cut: 'blast', at: 0.12, x: 38, y: 6 }],
  },
  nasra: {
    epithet: '가라앉은 용궁의 마지막 파도', line: '물러서라. 이 뒤로는 전부 바다다.', color: '#2CE6D8', deep: '#083a54', scenery: 'tide',
    smears: [{ cut: 'stab', at: 0, x: 28, y: -6 }, { cut: 'stab', at: 0.1, x: 32, y: 5 }, { cut: 'stab', at: 0.2, x: 36 }],
  },
  silvar: {
    epithet: '걸어 나온 신단수', line: '천 년을 기다렸다. 이제는 내가 걸어가마.', color: '#5CE66A', deep: '#123c1c', scenery: 'roots',
    smears: [{ cut: 'slam', at: 0, x: 26, y: 4 }, { cut: 'blast', at: 0.1, x: 26, y: 14 }],
  },
  orpheon: {
    epithet: '백 수 앞의 황천', line: '그대가 올 줄도, 고개를 끄덕일 줄도 알고 있었지.', color: '#C05CFF', deep: '#260c4c', scenery: 'void',
    smears: [{ cut: 'blast', at: 0, x: 36 }, { cut: 'blast', at: 0.12, x: -34, y: -10 }, { cut: 'blast', at: 0.22, x: 40, y: 16 }],
  },
  // ── SSR ─────────────────────────────────
  arden: {
    epithet: '벼락을 삼킨 금강', line: '서원은 사람보다 오래 산다. 오늘부터 그대의 것이다.', color: '#FFE27A', deep: '#28346a', scenery: 'beams',
    smears: [{ cut: 'slam', at: 0, x: 26, y: 2 }, { cut: 'slash', at: 0.14, x: 26 }],
  },
  morkan: {
    epithet: '열리지 않는 황천문', line: '열쇠는 오래전에 삼켰다. 아무도 지나가지 못한다.', color: '#B45AEA', deep: '#200e34', scenery: 'gate',
    smears: [{ cut: 'slam', at: 0, x: 26, y: 2 }, { cut: 'rise', at: 0.15, x: 26 }],
  },
  belisa: {
    epithet: '달 아래 지지 않는 흑모란', line: '박수는 마지막에 부탁해요. 손이 남아 있다면.', color: '#FF4C8A', deep: '#440a2a', scenery: 'petals',
    smears: [{ cut: 'slash', at: 0, x: 24, y: -4 }, { cut: 'rise', at: 0.09, x: 28 }, { cut: 'slash', at: 0.19, x: 30, y: 5 }],
  },
  targon: {
    epithet: '분화구의 심장', line: '주먹이 식기 전에 다음 놈을 데려와라!', color: '#FF5722', deep: '#4c0f08', scenery: 'magma',
    smears: [{ cut: 'stab', at: 0, x: 24, y: -8 }, { cut: 'stab', at: 0.08, x: 28, y: 6 }, { cut: 'stab', at: 0.16, x: 26, y: -3 }, { cut: 'stab', at: 0.24, x: 32, y: 2 }],
  },
  torben: {
    epithet: '벼락을 앞지른 북소리', line: '천둥소리가 들렸나? 그럼 이미 늦은 거다.', color: '#FFE04A', deep: '#122c64', scenery: 'storm',
    smears: [{ cut: 'slam', at: 0, x: 26 }, { cut: 'stab', at: 0.13, x: 32, y: 2 }],
  },
  isolde: {
    epithet: '여름을 모르는 백여우', line: '춥다고요? 이상하네요. 아직 시작도 안 했는데.', color: '#8AEFFF', deep: '#0e2c64', scenery: 'blizzard',
    smears: [{ cut: 'blast', at: 0, x: 36 }, { cut: 'blast', at: 0.15, x: -32, y: 6 }],
  },
};
