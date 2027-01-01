import type { FeatureId, TabId } from './features';

/** 단계가 끝나는 조건. tap은 화면을 눌러 넘기고, 나머지는 강조된 버튼을 실제로 눌러야 넘어간다. */
export type TourUntil =
  | { type: 'tap' }
  | { type: 'tab'; tab: TabId }
  | { type: 'heroView'; view: 'party' }
  | { type: 'guide'; index: number }
  | { type: 'growth'; level: number }
  | { type: 'boxOpened' }
  | { type: 'pendingDone' }
  | { type: 'summoned' }
  | { type: 'revealClosed' }
  | { type: 'party'; count: number }
  | { type: 'free' }
  | { type: 'sheet'; sheet: 'quest' | 'benefit' | 'profile' };

export interface TourStep {
  /** 강조할 요소의 data-tour 값. 없으면 화면 전체를 어둡게 하고 말풍선만 띄운다. */
  target?: string;
  text: string;
  until: TourUntil;
}

export interface Tutorial {
  id: string;
  /** 이 기능의 해금 축하 화면을 닫으면 시작한다. 없으면 첫 접속 때 시작한다. */
  after?: FeatureId;
  steps: readonly TourStep[];
}

/** 새 콘텐츠를 만날 때마다 한 번씩 재생되는 안내. 순서대로 확인한다. */
export const TUTORIALS: readonly Tutorial[] = [
  {
    id: 'intro',
    steps: [
      { text: '도깨비불 하나로 눈을 떴습니다. 동료도 장비도 엽전 한 닢도 없습니다.', until: { type: 'tap' } },
      { target: 'battle', text: '싸움은 저절로 이어집니다. 웨이브를 모두 정리하면 보스가 나타납니다.', until: { type: 'tap' } },
      { target: 'guide', text: '무엇을 할지는 길잡이 임무가 알려 줍니다. 요괴 3마리를 처치해 보세요.', until: { type: 'tap' } },
    ],
  },
  {
    id: 'claim',
    steps: [{ target: 'guide', text: '첫 임무를 끝냈습니다. 막대를 눌러 보상을 받으세요.', until: { type: 'guide', index: 1 } }],
  },
  {
    id: 'growth', after: 'growth',
    steps: [
      { target: 'nav-growth', text: '모은 엽전을 쓸 곳이 생겼습니다. 성장 탭을 여세요.', until: { type: 'tab', tab: 'growth' } },
      { target: 'growth-atk', text: '공격력을 올리세요. 길게 누르면 계속 올라갑니다.', until: { type: 'growth', level: 1 } },
      { target: 'growth-hp', text: '생명력도 중요합니다. 보스에게 쓰러진다면 여기부터 올리세요.', until: { type: 'tap' } },
    ],
  },
  {
    id: 'forge', after: 'forge',
    steps: [
      { target: 'nav-forge', text: '낡은 보따리 5개를 받았습니다. 홈을 여세요.', until: { type: 'tab', tab: 'forge' } },
      { target: 'forge-open', text: '방망이를 뚝딱 내리치면 보따리에서 장비가 나옵니다.', until: { type: 'boxOpened' } },
      { target: 'compare-equip', text: '초록 ▲는 강해진다는 뜻입니다. 장비는 영웅이 아니라 출격 슬롯에 남습니다.', until: { type: 'pendingDone' } },
      { target: 'anvil-info', text: '보따리를 열수록 화로 경험치가 찹니다. 가득 차면 엽전과 시간을 들여 화로를 승급할 수 있습니다.', until: { type: 'tap' } },
    ],
  },
  {
    id: 'slot2', after: 'slot2',
    steps: [
      { target: 'nav-party', text: '두 번째 출격 자리가 열렸습니다. 영웅 탭을 여세요.', until: { type: 'tab', tab: 'party' } },
      { target: 'hero-party', text: '자리는 편성에서 정합니다. 영웅 탭을 보는 동안에도 사냥은 계속됩니다.', until: { type: 'heroView', view: 'party' } },
      { target: 'party-grid', text: '자물쇠가 걸린 자리는 스테이지를 깨거나 길잡이 임무를 이어 가면 하나씩 열립니다. 함께 설 동료는 1-7을 깨면 부를 수 있습니다.', until: { type: 'tap' } },
    ],
  },
  {
    id: 'summon', after: 'summon',
    steps: [
      { target: 'nav-summon', text: '소환권 10장으로 첫 동료를 부르세요.', until: { type: 'tab', tab: 'summon' } },
      { target: 'summon-10', text: '10회 소환을 누르세요.', until: { type: 'summoned' } },
      { target: 'reveal', text: '', until: { type: 'revealClosed' } },
      { target: 'nav-party', text: '이제 동료를 자리에 세울 차례입니다. 영웅 탭을 여세요.', until: { type: 'tab', tab: 'party' } },
      { target: 'hero-party', text: '편성을 누르세요.', until: { type: 'heroView', view: 'party' } },
      { target: 'party-auto', text: '자동 편성이 가장 강한 동료를 알맞은 자리에 세웁니다.', until: { type: 'party', count: 2 } },
      { target: 'party-grid', text: '칸을 눌러 자리를 바꿀 수도 있습니다. 전열은 많이 맞고 후열은 세게 때립니다.', until: { type: 'tap' } },
    ],
  },
  {
    id: 'shop', after: 'shop',
    steps: [
      { target: 'nav-shop', text: '암시장 상인이 자리를 폈습니다. 상점 탭을 여세요.', until: { type: 'tab', tab: 'shop' } },
      { target: 'shop-free', text: '무료 보급은 매일 새로 들어옵니다. 지금 받아 두세요.', until: { type: 'free' } },
    ],
  },
  {
    id: 'menu', after: 'menu',
    steps: [
      { target: 'side-quest', text: '매일 할 일이 여기에 모입니다. 빨간 점은 받을 보상이 있다는 뜻입니다.', until: { type: 'tap' } },
      { target: 'side-benefit', text: '출석, 무료 보급, 스테이지 패스는 혜택에 모여 있습니다. 눌러서 열어 보세요.', until: { type: 'sheet', sheet: 'benefit' } },
    ],
  },
  {
    id: 'promotion', after: 'promotion',
    steps: [{ target: 'profile', text: '내 프로필에서 승급전에 도전할 수 있습니다. 시험에서 이기면 내 캐릭터가 크게 강해집니다.', until: { type: 'sheet', sheet: 'profile' } }],
  },
  {
    id: 'tactic', after: 'tactic',
    steps: [{ target: 'nav-growth', text: '성장 탭에 병법 연구가 열렸습니다. 파티 전체가 함께 강해집니다.', until: { type: 'tap' } }],
  },
  {
    id: 'dungeon', after: 'dungeon',
    steps: [{ target: 'nav-field', text: '전장 탭이 열렸습니다. 던전마다 열쇠를 매일 3개씩 줍니다. 한 번 깬 단계는 소탕으로 바로 끝낼 수 있습니다.', until: { type: 'tap' } }],
  },
  {
    id: 'arena', after: 'arena',
    steps: [{ target: 'nav-field', text: '전장 탭에 결투장이 열렸습니다. 결투장덱은 따로 편성합니다.', until: { type: 'tap' } }],
  },
  {
    id: 'tower', after: 'tower',
    steps: [{ target: 'nav-field', text: '전장 탭에 요괴 탑이 열렸습니다. 층마다 약점이 다르니 [추천 편성]으로 조합을 바꿔 가며 오르세요.', until: { type: 'tap' } }],
  },
];

export const TUTORIAL_IDS: readonly string[] = TUTORIALS.map((t) => t.id);
