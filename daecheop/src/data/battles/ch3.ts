import type { BattleDef, Placement } from '../types';

/** 제3장. 강감찬과 거란의 세 번째 침입 (1018~1019년) */

const asleep = (kind: string, x: number, y: number, more: Partial<Placement> = {}): Placement => ({
  kind, x, y, asleep: true, ...more,
});

export const CH3: BattleDef[] = [
  {
    id: 'heunghwa',
    chapter: 3,
    title: '흥화진의 물막이',
    date: '1018년 12월',
    place: '흥화진 삼교천',
    theme: 'winter',
    map: [
      '...==...',
      '.......f',
      'llllllll',
      '~~,,,,~~',
      '~~,,,,~~',
      'llllllll',
      'ff.==.ff',
      'f..==..f',
      '..h==h..',
      '.F.==.F.',
    ],
    allies: [
      { kind: 'gang', x: 4, y: 8, vital: true },
      { kind: 'minch', x: 2, y: 7 },
      { kind: 'goryeo.cavalry', x: 5, y: 7 },
      { kind: 'goryeo.cavalry', x: 6, y: 7 },
      { kind: 'goryeo.spear', x: 3, y: 6 },
      { kind: 'goryeo.spear', x: 4, y: 6 },
      { kind: 'goryeo.archer', x: 2, y: 8 },
      { kind: 'goryeo.archer', x: 5, y: 8 },
    ],
    enemies: [
      { kind: 'khitan.cavalry', x: 2, y: 1 },
      { kind: 'khitan.cavalry', x: 5, y: 1 },
      { kind: 'khitan.horseArcher', x: 3, y: 0 },
      { kind: 'khitan.horseArcher', x: 4, y: 0 },
    ],
    objective: { kind: 'kills', need: 9, maxEscape: 99 },
    goalText: '적 9부대를 물리친다',
    loseText: '강감찬이 쓰러지거나 열두 차례가 지난다',
    turnLimit: 12,
    stratagem: {
      kind: 'flood', name: '물막이 터뜨리기', from: 2, ford: 14, low: 8, turns: 2,
      text: '여울(14)과 냇가(8)에 선 모든 부대가 피해를 입고, 두 차례 동안 여울이 끊긴다. 아군도 다친다.',
    },
    script: [
      {
        when: { at: 'start' },
        steps: [
          { say: '쇠가죽을 밧줄에 꿰어 냇물을 막아 두었소. 저들은 얕은 물인 줄 알고 건널 것이오.', who: 'gang' },
          { say: '적은 세 차례에 걸쳐 옵니다. 어느 무리가 물에 들었을 때 터뜨릴지, 상원수께서 정하십시오.', who: 'minch' },
        ],
      },
      {
        when: { at: 'turn', turn: 2 },
        steps: [{
          spawn: [
            { kind: 'khitan.cavalry', x: 2, y: 0 }, { kind: 'khitan.heavy', x: 3, y: 0 },
            { kind: 'khitan.cavalry', x: 4, y: 0 }, { kind: 'khitan.horseArcher', x: 5, y: 0 },
          ],
          side: 'enemy',
        }],
      },
      {
        when: { at: 'turn', turn: 3 },
        steps: [
          {
            spawn: [
              { kind: 'vanguard', x: 3, y: 0, boss: true }, { kind: 'khitan.heavy', x: 4, y: 0 },
              { kind: 'khitan.cavalry', x: 2, y: 0 }, { kind: 'khitan.cavalry', x: 5, y: 0 },
            ],
            side: 'enemy',
          },
          { say: '거란의 본대가 냇가에 닿았다.', who: 'narrator' },
        ],
      },
      {
        when: { at: 'stratagem' },
        steps: [{ say: '지금이오! 기병은 숲에서 나와 치시오!', who: 'gang' }],
      },
    ],
    briefing: [
      '993년에는 서희가 말로 물리쳤고, 1010년에는 양규가 목숨으로 막았다. 거란은 강동 6주를 내놓으라며 세 번째로 왔다.',
      '1018년 겨울, 소배압의 10만 군사가 압록강을 건넜다. 고려는 일흔이 넘은 문신 강감찬을 상원수로 세웠다.',
      '강감찬은 흥화진 동쪽 냇물을 쇠가죽으로 막고 기병 1만 2천을 산골짜기에 숨겼다. 적이 내를 건널 때를 기다려라.',
    ],
    epilogue: [
      '선봉이 꺾였지만 소배압은 돌아서지 않았다. 남은 군사를 몰아 개경으로 곧장 내달렸다.',
      '강감찬은 강민첨에게 뒤를 쫓게 하고, 김종현에게 기병 1만을 주어 개경으로 보냈다.',
    ],
    note: '굵은 밧줄에 쇠가죽을 꿰어 냇물을 막았다가 터뜨리고 매복한 기병으로 친 일은 《고려사》 강감찬 열전에 전한다. 적이 세 무리로 나뉘어 온 것은 게임의 설정이다.',
    par: 8,
    maxLoss: 3,
  },
  {
    id: 'geumgyo',
    chapter: 3,
    title: '금교역의 밤',
    date: '1019년 정월',
    place: '금교역',
    theme: 'night',
    map: [
      'f..c..f.',
      '..c..c..',
      '.f..=..f',
      '...==.c.',
      'f.c=....',
      '...=.f..',
      '.h.==..f',
      '....=...',
      'f...=.f.',
    ],
    allies: [
      { kind: 'raider', x: 4, y: 8, vital: true },
      { kind: 'goryeo.sword', x: 3, y: 8, elite: 1 },
      { kind: 'goryeo.sword', x: 5, y: 7, elite: 1 },
      { kind: 'goryeo.archer', x: 3, y: 7 },
      { kind: 'goryeo.archer', x: 5, y: 8 },
      { kind: 'goryeo.spear', x: 4, y: 7, elite: 1 },
    ],
    enemies: [
      asleep('scoutchief', 3, 0, { boss: true }),
      asleep('khitan.cavalry', 2, 1),
      asleep('khitan.cavalry', 5, 1),
      asleep('khitan.cavalry', 6, 3),
      asleep('khitan.cavalry', 2, 4),
      asleep('khitan.horseArcher', 3, 1),
      asleep('khitan.horseArcher', 6, 2),
      asleep('khitan.horseArcher', 5, 3),
      asleep('khitan.horseArcher', 1, 4),
      asleep('khitan.horseArcher', 4, 1),
    ],
    objective: { kind: 'rout' },
    goalText: '날이 밝기 전에 척후를 모두 물리친다',
    loseText: '별동대장이 쓰러지거나 아홉 차례가 지난다',
    turnLimit: 9,
    script: [
      {
        when: { at: 'start' },
        steps: [
          { say: '모두 자고 있다. 잠든 적은 되받아치지 못하고 두 배로 다친다.', who: 'raider' },
          { say: '한 번에 쓰러뜨리지 못하면 소리가 난다. 그러면 두 칸 안의 적이 모두 깬다. 상성을 맞춰 한 칼에 끝내라.', who: 'raider' },
        ],
      },
      {
        when: { at: 'wake' },
        steps: [{ say: '적이다! 고려군이다! 일어나라!', who: 'scoutchief' }],
      },
      {
        when: { at: 'turn', turn: 5 },
        steps: [
          { wake: true },
          { banner: '적이 모두 깨어났다', sub: '', tone: 'bad' },
        ],
      },
    ],
    briefing: [
      '강민첨이 자주 내구산에서, 조원이 마탄에서 거란군의 뒤를 쳤다. 그래도 소배압은 멈추지 않았다.',
      '1019년 정월, 거란군이 개경 백 리 밖 신은현에 닿았다. 현종은 성 밖 백성을 모두 성 안으로 들이고 들판을 비웠다. 먹을 것도 빼앗을 것도 없다.',
      '소배압은 물러가겠다고 알리고는 몰래 척후 기병 300기를 금교역으로 보냈다. 개경에서 군사 백 명이 밤길을 나선다. 날이 밝기 전에 끝내라.',
    ],
    epilogue: [
      '척후를 잃은 소배압은 개경을 엿볼 눈을 잃었다. 빈 들판에서 군사와 말이 굶주렸다. 거란군은 북쪽으로 말머리를 돌렸다.',
      '돌아가는 길목, 귀주에서 강감찬이 기다리고 있었다.',
    ],
    note: '거란의 척후 기병 300여 기가 금교역에 왔다가 고려 군사 100명의 야습에 죽은 일은 《고려사》에 전한다. 군사를 이끈 이의 이름은 기록에 없다.',
    par: 4,
    maxLoss: 1,
  },
  {
    id: 'gwiju',
    chapter: 3,
    title: '귀주대첩',
    date: '1019년 2월',
    place: '귀주 벌판',
    theme: 'thaw',
    map: [
      '...cc...',
      '........',
      'f......h',
      '........',
      '..h.....',
      '.....f..',
      '........',
      'h......f',
      '...FF...',
      '...==...',
      '...==...',
    ],
    allies: [
      { kind: 'gang', x: 3, y: 9, vital: true },
      { kind: 'minch', x: 1, y: 8 },
      { kind: 'goryeo.spear', x: 2, y: 7 },
      { kind: 'goryeo.spear', x: 4, y: 7 },
      { kind: 'goryeo.spear', x: 5, y: 7 },
      { kind: 'goryeo.archer', x: 3, y: 8 },
      { kind: 'goryeo.archer', x: 4, y: 8 },
      { kind: 'goryeo.sword', x: 6, y: 8 },
      { kind: 'goryeo.cavalry', x: 0, y: 8 },
    ],
    enemies: [
      { kind: 'sobaeap', x: 3, y: 0, ai: 'hold', boss: true, tag: 'sobaeap' },
      { kind: 'khitan.heavy', x: 4, y: 0, ai: 'hold' },
      { kind: 'soheoyeol', x: 2, y: 1 },
      { kind: 'yayulpalga', x: 5, y: 1 },
      { kind: 'khitan.heavy', x: 3, y: 1 },
      { kind: 'khitan.cavalry', x: 1, y: 2 },
      { kind: 'khitan.cavalry', x: 6, y: 2 },
      { kind: 'khitan.cavalry', x: 2, y: 3 },
      { kind: 'khitan.cavalry', x: 5, y: 3 },
      { kind: 'khitan.horseArcher', x: 0, y: 1 },
      { kind: 'khitan.horseArcher', x: 7, y: 1 },
      { kind: 'khitan.horseArcher', x: 4, y: 2 },
      { kind: 'khitan.spear', x: 3, y: 2 },
    ],
    objective: { kind: 'boss', tag: 'sobaeap' },
    goalText: '소배압을 물리친다',
    loseText: '강감찬이 쓰러지거나 열여섯 차례가 지난다',
    turnLimit: 16,
    script: [
      {
        when: { at: 'start' },
        steps: [
          { say: '저들은 돌아갈 길이 급하오. 먼저 덤비는 쪽은 저쪽이오. 창으로 말을 받아 내시오.', who: 'gang' },
          { say: '길을 열어라! 고려군을 짓밟고 압록강을 건넌다!', who: 'sobaeap' },
        ],
      },
      {
        when: { at: 'turn', turn: 4 },
        steps: [
          {
            spawn: [
              { kind: 'jonghyeon', x: 4, y: 10 },
              { kind: 'goryeo.cavalry', x: 3, y: 10 },
              { kind: 'goryeo.cavalry', x: 5, y: 10 },
            ],
            side: 'ally',
          },
          { banner: '김종현의 기병이 닿았다', sub: '', tone: 'good' },
          { say: '상원수! 개경에서 김종현이 돌아왔습니다!', who: 'jonghyeon' },
        ],
      },
      {
        when: { at: 'turn', turn: 5 },
        steps: [
          { weather: 'southwind' },
          { banner: '남풍이 분다', sub: '아군의 화살은 한 칸 더 날고, 적의 화살은 무뎌진다', tone: 'good' },
          { say: '갑자기 비바람이 남쪽에서 몰아쳐 깃발이 북쪽을 가리켰다.', who: 'narrator' },
          { say: '하늘이 돕는구려. 온 군사는 나아가시오!', who: 'gang' },
        ],
      },
    ],
    briefing: [
      '1019년 2월, 굶주리고 지친 거란군이 귀주 벌판을 지난다. 강감찬의 고려군이 길을 막아섰다.',
      '지쳤어도 거란의 기병은 강하다. 두 군대가 팽팽히 맞서 쉽게 승부가 나지 않는다.',
      '버텨라. 개경을 지키러 갔던 김종현의 기병이 달려오고 있다.',
    ],
    epilogue: [
      '거란군은 갑옷과 무기를 버리고 달아났다. 고려군은 석천을 건너 반령까지 쫓았다. 10만 가운데 살아 돌아간 이는 수천이었다.',
      '돌아오는 강감찬을 현종이 몸소 영파역까지 나와 맞았고, 금으로 만든 꽃 여덟 가지를 그의 머리에 꽂아 주었다.',
      '거란은 다시 고려를 넘보지 못했다.',
    ],
    note: '두 군대가 맞서 승부가 나지 않다가 김종현의 군사가 닿고 비바람이 남쪽에서 불어와 승패가 갈린 일, 살아 돌아간 거란군이 수천뿐이었다는 것은 《고려사》에 전한다. 소배압은 이 싸움에서 죽지 않고 달아났다. 이 게임에서 그를 물리친다는 것은 패주시킨다는 뜻이다.',
    par: 11,
    maxLoss: 3,
  },
];
