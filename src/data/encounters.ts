import type { AdvBattleKind, AdvContext, AdventureRun, AdvIconId, AdvTone } from '../engine/adventure';
import type { ModKey } from './mods';
import { killGold } from './stages';

export interface EncounterResult {
  text: string;
  tone: AdvTone;
}

export interface EncounterChoice {
  label: string;
  detail: string;
  /** 모험 주화 비용 */
  cost?: number;
  tone?: 'risk' | 'safe';
  run: (r: AdventureRun, ctx: AdvContext) => EncounterResult;
}

export interface EncounterDef {
  id: string;
  name: string;
  icon: AdvIconId;
  weight: number;
  minDay?: number;
  texts: string[];
  auto?: (r: AdventureRun, ctx: AdvContext) => EncounterResult;
  choices?: EncounterChoice[];
  battle?: AdvBattleKind;
}

const boon = (r: AdventureRun, key: ModKey, value: number) => {
  r.boons[key] = (r.boons[key] ?? 0) + value;
};
const hp = (r: AdventureRun, delta: number) => {
  r.hp = Math.min(1, Math.max(0.01, r.hp + delta));
};
const exp = (r: AdventureRun, amount: number) => {
  r.exp += amount;
};
const good = (text: string): EncounterResult => ({ text, tone: 'good' });
const bad = (text: string): EncounterResult => ({ text, tone: 'bad' });
const plain = (text: string): EncounterResult => ({ text, tone: 'plain' });
const gold = (text: string): EncounterResult => ({ text, tone: 'gold' });

export const ENCOUNTERS: readonly EncounterDef[] = [
  {
    id: 'battle', name: '조우 전투', icon: 'swords', weight: 30, battle: 'normal',
    texts: ['수풀이 흔들리더니 이빨이 먼저 나왔다.', '길을 막은 것들이 비켜 줄 생각이 없다.', '재 속에서 눈이 하나씩 켜졌다.'],
  },
  {
    id: 'battle2', name: '매복', icon: 'swords', weight: 18, battle: 'normal',
    texts: ['무너진 다리 밑에서 무언가 기어 올라왔다.', '앞서간 발자국이 갑자기 끊겨 있다. 함정이다.'],
  },
  {
    id: 'elite', name: '엘리트 기습', icon: 'ambush', weight: 10, minDay: 5, battle: 'elite',
    texts: ['뿔나팔이 울렸다. 이번 무리에는 우두머리가 있다.', '그림자가 유난히 크다. 정예 개체다.'],
  },
  {
    id: 'campfire', name: '꺼져 가는 모닥불', icon: 'campfire', weight: 10,
    texts: ['누군가 떠난 지 얼마 되지 않은 불자리를 찾았다.'],
    auto: (r) => {
      hp(r, 0.3);
      return good('불씨를 살려 몸을 녹였다. 체력 30%를 회복했다.');
    },
  },
  {
    id: 'altar', name: '피의 제단', icon: 'altar', weight: 9, minDay: 3,
    texts: ['돌그릇이 비어 있다. 채워 달라는 목소리가 들린다.'],
    choices: [
      { label: '피를 바친다', detail: '체력 -30%, 공격력 +30%', tone: 'risk', run: (r) => { hp(r, -0.3); boon(r, 'atkPct', 0.3); return good('그릇이 넘치자 칼날이 붉게 달아올랐다. 공격력 +30%.'); } },
      { label: '몇 방울만 바친다', detail: '체력 -12%, 치명타 피해 +20%', tone: 'risk', run: (r) => { hp(r, -0.12); boon(r, 'critDmg', 0.2); return good('제단이 못마땅한 듯 웅웅거린다. 치명타 피해 +20%.'); } },
      { label: '지나친다', detail: '아무 일도 일어나지 않는다', tone: 'safe', run: () => plain('등 뒤에서 빈 그릇이 구르는 소리가 났다.') },
    ],
  },
  {
    id: 'merchant', name: '수상한 상인', icon: 'merchant', weight: 10,
    texts: ['얼굴을 가린 상인이 좌판을 편다. 물건값은 모험 주화로만 받는다.'],
    choices: [
      { label: '회복약을 산다', detail: '체력 +45%', cost: 25, run: (r) => { hp(r, 0.45); return good('쓴맛이 났지만 효과는 진짜다. 체력 45%를 회복했다.'); } },
      { label: '비급을 산다', detail: '스킬 카드 선택 1회', cost: 60, run: (r) => { r.picks.push('gift'); return good('책장 사이에 다른 손님의 이름이 적혀 있다.'); } },
      { label: '정체 모를 병을 산다', detail: '절반은 약, 절반은 독', cost: 10, tone: 'risk', run: (r, { rng }) => { if (rng() < 0.5) { hp(r, 0.5); boon(r, 'hpPct', 0.08); return good('약이었다. 체력 50% 회복, 생명력 +8%.'); } hp(r, -0.18); return bad('독이었다. 상인은 이미 없다. 체력 -18%.'); } },
      { label: '그냥 간다', detail: '주화를 아낀다', tone: 'safe', run: () => plain('상인이 등 뒤에서 값을 세 번 깎아 불렀다.') },
    ],
  },
  {
    id: 'chest', name: '보물 상자', icon: 'chest', weight: 9,
    texts: ['뿌리에 반쯤 먹힌 상자가 있다. 자물쇠는 이미 부서져 있다.'],
    auto: (r, { stage }) => {
      r.loot.box += 3;
      r.loot.gold += killGold(stage) * 20;
      r.coins += 20;
      return gold('단조 상자 3개와 주화 20닢, 골드 주머니를 챙겼다.');
    },
  },
  {
    id: 'spring', name: '달빛 샘', icon: 'spring', weight: 7,
    texts: ['물 위에 달이 두 개 떠 있다. 하나는 하늘의 것이 아니다.'],
    choices: [
      { label: '물을 마신다', detail: '체력 +50%', tone: 'safe', run: (r) => { hp(r, 0.5); return good('이가 시릴 만큼 맑다. 체력 50%를 회복했다.'); } },
      { label: '무기를 담근다', detail: '공격력 +12%', run: (r) => { boon(r, 'atkPct', 0.12); return good('날에 달빛이 맺혔다. 공격력 +12%.'); } },
      { label: '몸을 담근다', detail: '생명력 +15%', run: (r) => { boon(r, 'hpPct', 0.15); return good('흉터가 옅어졌다. 생명력 +15%.'); } },
    ],
  },
  {
    id: 'trap', name: '낡은 덫', icon: 'trap', weight: 7,
    texts: ['발밑에서 쇠가 맞물리는 소리가 났다.'],
    auto: (r, { classes }) => {
      if (classes.has('guardian')) {
        hp(r, -0.05);
        return plain('수호자가 방패로 덫을 막아냈다. 체력 -5%.');
      }
      hp(r, -0.14);
      return bad('피할 틈이 없었다. 체력 -14%.');
    },
  },
  {
    id: 'teacher', name: '떠돌이 검객', icon: 'teacher', weight: 7,
    texts: ['낮잠 자던 노인이 눈도 뜨지 않고 말을 건다. "한 수 배우겠나?"'],
    choices: [
      { label: '베는 법을 묻는다', detail: '치명타 확률 +8%', run: (r) => { boon(r, 'critRate', 0.08); return good('나뭇잎이 소리 없이 둘로 갈라졌다. 치명타 확률 +8%.'); } },
      { label: '막는 법을 묻는다', detail: '받아치기 확률 +8%, 받아치기 피해 +20%', run: (r) => { boon(r, 'counterRate', 0.08); boon(r, 'counterDmg', 0.2); return good('맞는 순간이 치는 순간이라고 했다. 받아치기가 날카로워졌다.'); } },
      { label: '낮잠을 청한다', detail: '체력 +20%', tone: 'safe', run: (r) => { hp(r, 0.2); return good('노인 옆에서 오래 잤다. 체력 20%를 회복했다.'); } },
    ],
  },
  {
    id: 'library', name: '잊힌 서고', icon: 'book', weight: 6,
    texts: ['지붕이 사라진 서고에 책만 멀쩡하다.'],
    choices: [
      { label: '밤새 읽는다', detail: '경험치 +35, 체력 -6%', run: (r) => { exp(r, 35); hp(r, -0.06); return good('눈이 따갑지만 머리는 맑다. 모험 경험치 +35.'); } },
      { label: '한 권만 챙긴다', detail: '스킬 피해 +15%', run: (r) => { boon(r, 'skillDmg', 0.15); return good('여백의 낙서가 본문보다 쓸모 있다. 스킬 피해 +15%.'); } },
    ],
  },
  {
    id: 'mimic', name: '반짝이는 상자', icon: 'mimic', weight: 6, minDay: 6,
    texts: ['상자가 너무 깨끗하다. 숨을 쉬는 것 같기도 하다.'],
    choices: [
      { label: '연다', detail: '절반은 보물, 절반은 미믹', tone: 'risk', run: (r, { rng, stage }) => { if (rng() < 0.5) { r.loot.box += 6; r.loot.gold += killGold(stage) * 40; r.coins += 30; return gold('괜한 걱정이었다. 상자 6개와 주화 30닢.'); } r.pending = { type: 'battle', kind: 'mimic' }; return bad('뚜껑 안쪽에 이빨이 돋아 있다!'); } },
      { label: '돌을 던져 본다', detail: '주화 8닢', tone: 'safe', run: (r) => { r.coins += 8; return plain('상자가 벌떡 일어나 도망쳤다. 흘린 주화 8닢을 주웠다.'); } },
    ],
  },
  {
    id: 'fairy', name: '길 잃은 등불', icon: 'fairy', weight: 6,
    texts: ['손바닥만 한 빛이 길을 묻는다.'],
    auto: (r, { rng }) => {
      const roll = rng();
      if (roll < 0.34) { boon(r, 'atkPct', 0.1); return good('등불이 칼끝에 입을 맞추고 떠났다. 공격력 +10%.'); }
      if (roll < 0.67) { boon(r, 'defPct', 0.2); return good('등불이 방패에 무늬를 남겼다. 방어력 +20%.'); }
      hp(r, 0.25);
      return good('등불이 상처를 비추자 피가 멎었다. 체력 25%를 회복했다.');
    },
  },
  {
    id: 'dice', name: '도깨비 내기', icon: 'dice', weight: 6,
    texts: ['도깨비가 주사위를 굴리며 옆자리를 두드린다.'],
    choices: [
      { label: '주화 20닢을 건다', detail: '이기면 55닢', cost: 20, tone: 'risk', run: (r, { rng }) => { if (rng() < 0.5) { r.coins += 55; return gold('도깨비가 뿔을 긁으며 55닢을 내놓았다.'); } return bad('주사위가 모서리로 섰다. 도깨비의 승리다.'); } },
      { label: '피를 건다', detail: '이기면 전설 이상 스킬, 지면 체력 -25%', tone: 'risk', run: (r, { rng }) => { if (rng() < 0.5) { r.picks.push('boss'); return good('도깨비가 웃음을 멈추고 두루마리를 내밀었다.'); } hp(r, -0.25); return bad('손목이 서늘하다. 체력 -25%.'); } },
      { label: '거절한다', detail: '도깨비가 삐친다', tone: 'safe', run: () => plain('도깨비가 혼자 던지고 혼자 졌다.') },
    ],
  },
  {
    id: 'grave', name: '이름 없는 무덤', icon: 'grave', weight: 6,
    texts: ['비석에는 이름 대신 날짜만 적혀 있다. 오늘 날짜다.'],
    choices: [
      { label: '흙을 덮어 준다', detail: '생명력 +10%, 방어력 +10%', tone: 'safe', run: (r) => { boon(r, 'hpPct', 0.1); boon(r, 'defPct', 0.1); return good('어깨가 가벼워졌다. 생명력과 방어력 +10%.'); } },
      { label: '파헤친다', detail: '고대의 기억 +5, 체력 -15%', tone: 'risk', run: (r) => { r.loot.memory += 5; hp(r, -0.15); return bad('관 속에는 거울뿐이었다. 고대의 기억 5개를 얻고 체력 15%를 잃었다.'); } },
    ],
  },
  {
    id: 'storm', name: '재폭풍', icon: 'storm', weight: 6,
    texts: ['하늘이 회색으로 무너져 내린다.'],
    auto: (r) => {
      hp(r, -0.08);
      exp(r, 14);
      return plain('천을 뒤집어쓰고 밤새 걸었다. 체력 -8%, 모험 경험치 +14.');
    },
  },
  {
    id: 'smith', name: '유랑 대장장이', icon: 'anvil', weight: 7,
    texts: ['수레 위에 화로가 통째로 실려 있다. "하나만 봐주지."'],
    choices: [
      { label: '날을 세운다', detail: '공격력 +15%', run: (r) => { boon(r, 'atkPct', 0.15); return good('숫돌 소리가 그치자 날이 울었다. 공격력 +15%.'); } },
      { label: '갑옷을 덧댄다', detail: '방어력 +25%', run: (r) => { boon(r, 'defPct', 0.25); return good('무겁지만 든든하다. 방어력 +25%.'); } },
      { label: '상자를 맡긴다', detail: '단조 상자 +4', run: (r) => { r.loot.box += 4; return gold('"이건 자네가 두드리게." 단조 상자 4개를 받았다.'); } },
    ],
  },
  {
    id: 'mushroom', name: '붉은 버섯 군락', icon: 'mushroom', weight: 6,
    texts: ['먹음직스럽다. 그래서 더 의심스럽다.'],
    choices: [
      { label: '먹는다', detail: '60%로 체력 +35%, 40%로 -15%', tone: 'risk', run: (r, { rng }) => { if (rng() < 0.6) { hp(r, 0.35); return good('고기 맛이 난다. 체력 35%를 회복했다.'); } hp(r, -0.15); return bad('세상이 보라색이 되었다. 체력 -15%.'); } },
      { label: '포자를 무기에 바른다', detail: '지속 피해 +25%', run: (r) => { boon(r, 'dotDmg', 0.25); return good('칼집에서 김이 난다. 지속 피해 +25%.'); } },
    ],
  },
  {
    id: 'caravan', name: '습격당한 마차', icon: 'wagon', weight: 6, minDay: 8,
    texts: ['바퀴 빠진 마차 주위로 도적처럼 움직이는 짐승들이 있다.'],
    choices: [
      { label: '구한다', detail: '전투 후 소환권과 주화', tone: 'risk', run: (r) => { r.pending = { type: 'battle', kind: 'caravan' }; return { text: '무기를 뽑아 들고 달려갔다.', tone: 'battle' }; } },
      { label: '틈을 타 짐을 챙긴다', detail: '주화 15닢', run: (r) => { r.coins += 15; return plain('비명은 못 들은 것으로 했다. 주화 15닢.'); } },
    ],
  },
  {
    id: 'statue', name: '기울어진 석상', icon: 'statue', weight: 5,
    texts: ['여신상이 넘어지기 직전의 각도로 백 년을 버텼다.'],
    choices: [
      { label: '힘을 합쳐 세운다', detail: '체력 -10%, 스킬 카드 선택 1회', run: (r) => { hp(r, -0.1); r.picks.push('gift'); return good('석상이 바로 서자 손에서 두루마리가 떨어졌다.'); } },
      { label: '기도만 한다', detail: '보호막 강도 +15%', tone: 'safe', run: (r) => { boon(r, 'shieldPower', 0.15); return good('기울어진 채로도 축복은 똑바로 내려온다. 보호막 강도 +15%.'); } },
    ],
  },
  {
    id: 'star', name: '별똥별', icon: 'star', weight: 4,
    texts: ['꼬리가 긴 별이 바로 옆 언덕에 떨어졌다.'],
    auto: (r) => {
      r.picks.push('gift');
      r.loot.dia += 30;
      return gold('식지 않은 별 조각에서 레드 다이아 30개를 캐고, 새로운 기술을 떠올렸다.');
    },
  },
  {
    id: 'mirror', name: '그림자 거울', icon: 'mirror', weight: 4, minDay: 12,
    texts: ['거울 속 원정대가 한 박자 늦게 움직인다.'],
    choices: [
      { label: '거울을 깬다', detail: '강적과 전투, 전설 이상 스킬', tone: 'risk', run: (r) => { r.pending = { type: 'battle', kind: 'mirror' }; return { text: '거울 속의 내가 먼저 칼을 뽑았다.', tone: 'battle' }; } },
      { label: '천으로 덮는다', detail: '상태이상 저항 +10%', tone: 'safe', run: (r) => { boon(r, 'statusResist', 0.1); return good('천 너머에서 한숨 소리가 났다. 상태이상 저항 +10%.'); } },
    ],
  },
  {
    id: 'quiet', name: '아무 일 없는 날', icon: 'sun', weight: 5,
    texts: ['오늘은 정말로 아무 일도 일어나지 않았다.'],
    auto: (r) => {
      hp(r, 0.08);
      exp(r, 6);
      return plain('발바닥의 물집을 터뜨리고 신발 끈을 고쳐 맸다. 체력 8%를 회복했다.');
    },
  },
];

export const ENCOUNTER_MAP: ReadonlyMap<string, EncounterDef> = new Map(ENCOUNTERS.map((e) => [e.id, e]));
