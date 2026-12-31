/**
 * 2등신 베이스(pixelArtKit) 위에 갈아 끼우는 ASCII 파츠.
 *
 * 머리 파츠는 모두 18칸 폭이고 얼굴은 3~14열이다. `drop`은 얼굴 위로 겹쳐 내려오는 줄 수다.
 * 글자: H 머리카락 · A 모자 · T 띠 · G 금장식 · R 붉은 장식 · L 잎 · X 보석 · W 흰색 · K 검정 · S 살
 */
import type { BackGear, HeadPart, MaskPart, WeaponKind } from '../data/heroes';
import { WEAPON_BLADE, WEAPON_CLUB } from './pixelArtKit';
import { mirror, type Rows } from './sheet';

export interface HeadArt {
  rows: Rows;
  drop: number;
}

export const HEADS: Record<Exclude<HeadPart, 'base'>, HeadArt> = {
  // 외뿔
  horn1: {
    drop: 1,
    rows: [
      '.........G........',
      '........GG........',
      '........GGG.......',
      '.......GGGG.......',
      '.....HHHGGHHH.....',
      '....HHHHHHHHHH....',
      '...HHHHHHHHHHHH...',
      '...HHHHHHHHHHHH...',
      '...HH.HHH.HH.HH...',
    ],
  },
  // 쌍뿔
  horn2: {
    drop: 1,
    rows: [
      '..G............G..',
      '..GG..........GG..',
      '..GGG.HHHHHH.GGG..',
      '...GGHHHHHHHHGG...',
      '....HHHHHHHHHH....',
      '...HHHHHHHHHHHH...',
      '...HHHHHHHHHHHH...',
      '...H.HH.HH.HH.H...',
    ],
  },
  // 굽은 큰 뿔. 이무기와 싸운 자의 투구
  horn3: {
    drop: 2,
    rows: [
      'G................G',
      'GG..............GG',
      'GGG....AAAA....GGG',
      '.GGG.AAAAAAAA.GGG.',
      '..GGAAAAAAAAAAGG..',
      '...GAAAAAAAAAAG...',
      '...AAAAAAAAAAAA...',
      '...TTTTTXXTTTTT...',
      '..AA..........AA..',
      '..A............A..',
    ],
  },
  // 삼족오 관모: 날개를 편 세 발 까마귀가 해를 이고 있다
  samjoko: {
    drop: 1,
    rows: [
      '........RR........',
      '.......RGGR.......',
      '.K....KRGGRK....K.',
      '.KKK..KKRRKK..KKK.',
      '..KKKKKKKKKKKKKK..',
      '....KKAKKKKAKK....',
      '....AAAAAAAAAA....',
      '...AAAAAAAAAAAA...',
      '...TTTTTGGTTTTT...',
      '...HH........HH...',
    ],
  },
  // 삿갓
  satgat: {
    drop: 1,
    rows: [
      '........AA........',
      '......AAAAAA......',
      '....AAAATAAAAA....',
      '...AATAAAAAATAA...',
      '..AAAAAATAAAAAAA..',
      '.AATAAAAAAAAATAAA.',
      'AAAAAAATAAAAAAAAAA',
      '.TTTTTTTTTTTTTTTT.',
    ],
  },
  // 해태 투구: 외뿔과 방울눈, 곱슬 갈기
  haetae: {
    drop: 1,
    rows: [
      '........GG........',
      '........GG........',
      '..TT..AAGGAA..TT..',
      '.TTTTAAAAAAAATTTT.',
      '.TTTAAAAAAAAAATTT.',
      'TTTAAWKAAAAKWAATTT',
      'TTTAAKKAAAAKKAATTT',
      '.TTAAAAAGGAAAAATT.',
      '.TTAWAWAWAWAWAATT.',
      '..T.W.W....W.W.T..',
    ],
  },
  // 여우 귀
  fox: {
    drop: 1,
    rows: [
      '..A............A..',
      '.AA............AA.',
      '.AWA..........AWA.',
      '.AWWA.HHHHHH.AWWA.',
      '..AWHHHHHHHHHHWA..',
      '...HHHHHHHHHHHH...',
      '..HHHHHHHHHHHHHH..',
      '..HHHHHHHHHHHHHH..',
      '..HH.HH.HH.HH.HH..',
    ],
  },
  // 흑립(갓)
  gat: {
    drop: 0,
    rows: [
      '......AAAAAA......',
      '.....AAAAAAAA.....',
      '.....AAAAAAAA.....',
      '.....TTTTTTTT.....',
      '.AAAAAAAAAAAAAAAA.',
      'AAAAAAAAAAAAAAAAAA',
    ],
  },
  // 사모: 양옆에 날개가 달린 관리의 관
  samo: {
    drop: 0,
    rows: [
      '......AAAAAA......',
      '.....AAAAAAAA.....',
      '.....AAAAAAAA.....',
      'AAA.AAAAAAAAAA.AAA',
      'AAAAAAAAAAAAAAAAAA',
      '...AAAAAAAAAAAA...',
      '...TTTTTTTTTTTT...',
    ],
  },
  // 전립: 붉은 상모를 늘어뜨린 군졸 모자
  jeonrip: {
    drop: 0,
    rows: [
      '..........RR......',
      '........GRRRR.....',
      '......AAAARRRR....',
      '.....AAAAAA.RR....',
      '....AAAAAAAAR.....',
      '....TTTTTTTTTT....',
      '.AAAAAAAAAAAAAAAA.',
      'AAAAAAAAAAAAAAAAAA',
    ],
  },
  // 상투와 망건
  sangtu: {
    drop: 1,
    rows: [
      '........HH........',
      '.......HHHH.......',
      '.......HHHH.......',
      '........TT........',
      '.....HHHHHHHH.....',
      '....HHHHHHHHHH....',
      '...HHHHHHHHHHHH...',
      '...TTTTTTTTTTTT...',
      '...H..........H...',
    ],
  },
  // 댕기머리
  daenggi: {
    drop: 3,
    rows: [
      '......HHHHHH......',
      '....HHHHHHHHHH....',
      '...HHHHHHHHHHHH...',
      '...HHHHHHHHHHHH...',
      '..HHHHHHHHHHHHHH..',
      '..HHHH.HH.HHHHHH..',
      '..HH..........HH..',
      '..HH..........HH..',
    ],
  },
  // 양 갈래. 붉은 댕기를 묶었다
  twin: {
    drop: 3,
    rows: [
      '......HHHHHH......',
      '....HHHHHHHHHH....',
      '...HHHHHHHHHHHH...',
      '.RRHHHHHHHHHHHHRR.',
      'HHRHHHHHHHHHHHHRHH',
      'HHH.HH.HH.HH.HHHHH',
      'HHH............HHH',
      '.HH............HH.',
    ],
  },
  // 족두리
  jokduri: {
    drop: 2,
    rows: [
      '........XX........',
      '......GGRRGG......',
      '.....AAAGGAAA.....',
      '....HAAAAAAAAH....',
      '...HHHHHHHHHHHH...',
      '..HHHHHHHHHHHHHH..',
      '..HHHHHHHHHHHHHH..',
      '..HHH.HH.HH.HHHH..',
      '..HH..........HH..',
    ],
  },
  // 면류관: 평평한 판과 구슬 드리개
  myeonryu: {
    drop: 2,
    rows: [
      '.AAAAAAAAAAAAAAAA.',
      '.GGGGGGGGGGGGGGGG.',
      '.X..AAAAAAAAAA..X.',
      '.W..AAAAAAAAAA..W.',
      '.X..GGGGXXGGGG..X.',
      '.W.HHHHHHHHHHHH.W.',
      '.X.HHHHHHHHHHHH.X.',
      '...HH.HH..HH.HH...',
      '...H..........H...',
    ],
  },
  // 두건
  dugeon: {
    drop: 1,
    rows: [
      '......AAAAAA......',
      '....AAAAAAAAAA....',
      '...AAAAAAAAAAAA...',
      '...AAAAAAAAAAAAAA.',
      '...TTTTTTTTTTTTAAA',
      '...HH.HH.HH.HH..AA',
    ],
  },
  // 앞에서 매듭지은 수건
  knot: {
    drop: 1,
    rows: [
      '......HHHHHH......',
      '....HHHHHHHHHH....',
      '...HHHHHHHHHHHH...',
      '...AAAAAAAAAAAA...',
      '...AAAAATTAAAAA...',
      '...H...T..T...H...',
    ],
  },
  // 첨주: 뾰족한 투구와 드림
  helm: {
    drop: 2,
    rows: [
      '........RR........',
      '.......RRRR.......',
      '........RR........',
      '........GG........',
      '.......AAAA.......',
      '.....AAAAAAAA.....',
      '....AAAAAAAAAA....',
      '...GGGGGXXGGGGG...',
      '..AAAAAAAAAAAAAA..',
      '..AA..........AA..',
      '..AA..........AA..',
    ],
  },
  // 범 가죽
  tiger: {
    drop: 2,
    rows: [
      '...AA........AA...',
      '..AWWA.AAAA.AWWA..',
      '..AAAAAAKKAAAAAA..',
      '...AAKAAKKAAKAA...',
      '..AAAKKAAAAKKAAA..',
      '..AAAAAAAAAAAAAA..',
      '..KAAKAAAAAAKAAK..',
      '..AAW..W..W..WAA..',
      '..AA..........AA..',
    ],
  },
  // 산삼 잎과 붉은 열매
  ginseng: {
    drop: 1,
    rows: [
      '.......RRRR.......',
      '.LL....RRRR....LL.',
      '.LLLL...RR...LLLL.',
      '..LLLLL.LL.LLLLL..',
      '....LLLLLLLLLL....',
      '..LLLLLLLLLLLLLL..',
      '.LLL..HHHHHH..LLL.',
      '....HHHHHHHHHH....',
      '...HHHHHHHHHHHH...',
      '...H.HH.HH.HH.H...',
    ],
  },
  // 신단수 가지
  antler: {
    drop: 1,
    rows: [
      '.L...A......A...L.',
      '.LL.AA......AA.LL.',
      '..AAA..LLLL..AAA..',
      '.L.AAALLLLLLAAA.L.',
      '.LLLAAALLLLAAALLL.',
      '....LLLLLLLLLL....',
      '...LLLLLLLLLLLL...',
      '..LLLLLLLLLLLLLL..',
      '..LL.LL.LL.LL.LL..',
    ],
  },
  // 산호 뿔
  coral: {
    drop: 3,
    rows: [
      '.R..R........R..R.',
      '.RR.R........R.RR.',
      '..RRR........RRR..',
      '...RRHHHHHHHHRR...',
      '....HHHHHHHHHH....',
      '...HHHHHHHHHHHH...',
      '...GGGGGXXGGGGG...',
      '..HHHHHHHHHHHHHH..',
      '..HHH.HH.HH.HHHH..',
      '..HH..........HH..',
      '..HH..........HH..',
    ],
  },
  // 불길처럼 솟은 머리
  flame: {
    drop: 1,
    rows: [
      '.......H....H.....',
      '...H..HH...HH..H..',
      '...HH.HHH.HHH.HH..',
      '..HHHHHHHHHHHHHH..',
      '..HHHHHHHHHHHHHH..',
      '..HHHHHHHHHHHHHH..',
      '...HHHHHHHHHHHH...',
      '...TTTTTTTTTTTT...',
      '...H.H......H.H...',
    ],
  },
  // 풀어 헤친 산발. 한쪽 눈을 가린다
  wild: {
    drop: 3,
    rows: [
      '.....HHHHHHH......',
      '...HHHHHHHHHHH....',
      '..HHHHHHHHHHHHHH..',
      '..HHHHHHHHHHHHHH..',
      '.HHHHHHHHHHHHHHHH.',
      '.HHHHHHHH.HH.HHHH.',
      '.HHHHHHH......HHH.',
      '..HHHHH.......HH..',
    ],
  },
  // 고깔
  gokkal: {
    drop: 1,
    rows: [
      '........AA........',
      '.......AAAA.......',
      '.......AAAA.......',
      '......AAAAAA......',
      '.....AAAAAAAA.....',
      '....AAAAAAAAAA....',
      '...AAAAAAAAAAAA...',
      '..AAAAAAAAAAAAAA..',
      '..TT..........TT..',
    ],
  },
  // 민머리와 머리띠
  bald: {
    drop: 0,
    rows: [
      '......SSSSSS......',
      '....SSWWSSSSSS....',
      '...SSWSSSSSSSSS...',
      '...AAAAAAAAAAAA...',
    ],
  },
  // 들쥐 귀
  mouse: {
    drop: 1,
    rows: [
      '.AAA..........AAA.',
      'ATTTA........ATTTA',
      'ATTTAAAAAAAAAATTTA',
      '.AAAAAAAAAAAAAAAA.',
      '...AAAAAAAAAAAA...',
      '...AAAAAAAAAAAA...',
      '...A.AA.AA.AA.A...',
    ],
  },
  // 금관: 나뭇가지 세움장식과 곡옥
  crown: {
    drop: 1,
    rows: [
      '........GG........',
      '..G..G..GG..G..G..',
      '..GG.GG.GG.GG.GG..',
      '...G.G.GXXG.G.G...',
      '...GGG.GGGG.GGG...',
      '....GXGGGGGGXG....',
      '...GGGGGGGGGGGG...',
      '...GXGGXGGXGGXG...',
      '..XH..........HX..',
    ],
  },
};

/** 얼굴에 덧쓰는 것. 얼굴 첫 줄부터 찍는다 */
export const MASKS: Record<MaskPart, Rows> = {
  // 하회탈: 웃는 눈, 광대, 벌어진 입
  hahoe: [
    '...AAAAAAAAAAAA...',
    '...AKKKAAAAKKKA...',
    '...KAAAKAAKAAAK...',
    '...RAAAAKKAAAAR...',
    '...AAKRRRRRRKAA...',
    '....AAKKKKKKAA....',
  ],
  // 방상시: 네 눈의 금빛 가면
  foureyes: [
    '...AAAAAAAAAAAA...',
    '...AWKAWKKWAKWA...',
    '...AAAAAAAAAAAA...',
    '...RAWKAAAAKWAR...',
    '...AAAKRRRRKAAA...',
  ],
  veil: [
    '..................',
    '..................',
    '...TTTTTTTTTTTT...',
    '...TTTTTTTTTTTT...',
    '....TTTTTTTTTT....',
  ],
  beard: [
    '..................',
    '..................',
    '...H.HHHHHHHH.H...',
    '...HHHHHKKHHHHH...',
    '....HHHHHHHHHH....',
    '.....HHHHHHHH.....',
    '......HHHHHH......',
  ],
  mustache: [
    '..................',
    '..................',
    '.....HHH..HHH.....',
    '....HH.HHHH.HH....',
    '.......HHHH.......',
    '........HH........',
  ],
};

/** 도포 위에 덧입는 갑옷 무늬. 가슴 첫 줄부터 찍는다 */
export const MAILS: Record<'plate' | 'chain' | 'scale' | 'mantle', Rows> = {
  // 두정갑: 금못이 박힌 어깨와 가슴
  plate: [
    '..AAAA......AAAA..',
    '.AAGAA.G..G.AAGAA.',
    '.AAAA.G.GG.G.AAAA.',
    '.....G.G..G.G.....',
  ],
  // 쇄자갑: 엇갈린 고리
  chain: [
    '...AAA......AAA...',
    '....A.A.AA.A.A....',
    '....A.A.A.A.A.....',
    '.....A.A.A.A.A....',
  ],
  // 어린갑: 물고기 비늘
  scale: [
    '..AAAA.AAAA.AAAA..',
    '..AAA.AA.AA.AAAA..',
    '....AA.AA.AA.AA...',
    '....A.AA.AA.AA....',
  ],
  // 용포: 가슴 보와 넓은 깃
  mantle: [
    '..GGAAAAAAAAAAGG..',
    '...GGAAGGGGAAGG...',
    '....AAGXRRXGAA....',
    '....AAAGGGGAAA....',
  ],
};

/** 등 뒤. x·y는 베이스 왼쪽 위에서 얼마나 옮겨 찍는지 */
export const BACKS: Record<BackGear, { rows: Rows; x: number; y: number }> = {
  cape: {
    x: -2, y: 9,
    rows: [
      '....BBBBBBBBBBBB....',
      '...BBBBBBBBBBBBBB...',
      '..BBBBBBBBBBBBBBB...',
      '.BBBBBBBBBBBBBBBB...',
      '.BBBBBBBBBBBBBBBB...',
      'BBBBBBBBBBBBBBBB....',
      'BBBBBBBBBBBBBBB.....',
      'BB.BBB.BBB.BBB......',
    ],
  },
  // 아홉 꼬리
  tails: {
    x: -8, y: -1,
    rows: [
      '....WW..........................WW....',
      '...WWWW........................WWWW...',
      '...BWWWW......................WWWWB...',
      '.WW.BBWWW....................WWWBB.WW.',
      'WWWW..BBWWW................WWWBB..WWWW',
      'BWWWWW..BWWW..............WWWB..WWWWWB',
      '.BBWWWWW.BWWW............WWWB.WWWWWBB.',
      '...BBWWWWWWWWW..........WWWWWWWWWBB...',
      '.WWW..BBWWWWWWW........WWWWWWWBB..WWW.',
      'WWWWWWWWWWWWWWWW......WWWWWWWWWWWWWWWW',
      'BBWWWWWWWWWWWWWWW....WWWWWWWWWWWWWWWBB',
      '..BBBBWWWWWWWWWWWW..WWWWWWWWWWWWBBBB..',
      '......BBBWWWWWWWWWWWWWWWWWWWWBBB......',
    ],
  },
  // 불새 날개
  wings: {
    x: -9, y: 1,
    rows: mirror([
      'B...................',
      'BB..B...............',
      'BBB.BB..............',
      'BWBBBBB.............',
      '.BWWBBBBB...........',
      '.BBWWWBBBB..........',
      '..BBWWWWBBBB........',
      '...BBBWWWWBBBB......',
      '....BBBBWWWWBBBB....',
      '......BBBBWWWBBBB...',
      '.........BBBBBBBB...',
      '...........BBBB.....',
    ]),
  },
  // 등짐
  bundle: {
    x: -4, y: 8,
    rows: [
      '..GG..',
      '.BBBB.',
      'BBBBBB',
      'BBTBBB',
      'BTTTBB',
      'BBTBBB',
      '.BBBB.',
    ],
  },
  // 장군기 두 폭
  flags: {
    x: -6, y: -7,
    rows: [
      '......G.................G.....',
      '.BBBBBT.................TBBBBB',
      'BBBBBBT.................TBBBBB',
      'BBXBBBT.................TBBXBB',
      '.BBBBBT.................TBBBBB',
      '..BBBBT.................TBBBB.',
      '......TT...............TT.....',
      '.......T...............T......',
      '.......TT.............TT......',
      '........T.............T.......',
      '........TT...........TT.......',
      '.........T...........T........',
      '.........TT.........TT........',
      '..........T.........T.........',
      '..........TT.......TT.........',
    ],
  },
  // 천둥 북 여럿을 두른 고리
  drums: {
    x: -6, y: -5,
    rows: mirror([
      '.........BBBB..',
      '......G.BWWWWB.',
      '....BBBBBWGGWB.',
      '...BWWWWBWWWWB.',
      '...BWGGWB.BBBB.',
      '...BWWWWB......',
      '.G..BBBB.......',
      'BBBB...........',
      'BWWWB..........',
      'BWGWB..........',
      'BWWWB..........',
      '.BBB...........',
      '..G............',
      '...G...........',
    ]),
  },
  // 표주박
  gourd: {
    x: -3, y: 6,
    rows: [
      '..T..',
      '..T..',
      '.BBB.',
      '.BBB.',
      '..B..',
      '.RRR.',
      'BBBBB',
      'BWBBB',
      'BBBBB',
      '.BBB.',
    ],
  },
  // 광배: 머리 뒤에 뜬 둥근 고리
  halo: {
    x: -3, y: -3,
    rows: mirror([
      '........GGGG',
      '.....GGGGBBB',
      '...GGGBBB...',
      '..GGBB......',
      '..GB........',
      '.GGB........',
      '.GB.........',
      'GGB.........',
      'GB..........',
      'GB..........',
      'GB..........',
      'GGB.........',
      '.GB.........',
      '.GGB........',
      '..GB........',
      '..GGBB......',
      '...GGGBBB...',
      '.....GGGGBBB',
    ]),
  },
};

export interface WeaponArt {
  rows: Rows;
  /** 손이 쥐는 자리 */
  gx: number;
  gy: number;
  /** 쉴 때의 기울기(도). 0이면 곧게 선다 */
  rest: number;
  /** 양손에 하나씩 */
  twin?: boolean;
  /** 방패처럼 휘두르지 않고 앞으로 내미는 것 */
  brace?: boolean;
}

const pole = (head: Rows, length: number, foot = '...G...'): string[] => [...head, ...Array.from({ length }, () => '...T...'), foot];

/** 무기. 위를 보고 세워 적는다. 글자: M·m 쇠 · W 날의 빛 · G·g 금 · T 자루 · R 장식 · X 빛 · B 바탕 */
export const WEAPONS: Record<WeaponKind, WeaponArt> = {
  club: { rows: WEAPON_CLUB, gx: 3, gy: 7, rest: 18 },
  // 등급이 오른 금강방망이: 더 길고 가시가 촘촘하다
  greatclub: {
    gx: 4, gy: 12, rest: 18,
    rows: [
      '...GG...',
      '..GRRG..',
      'G.RRRR.G',
      '.GRRGRG.',
      'GRRRRRRG',
      '.GRGRRG.',
      'GRRRRRRG',
      '.GRRGRG.',
      '..GRRG..',
      '..GGGG..',
      '...TT...',
      '...TT...',
      '...TT...',
      '..GGGG..',
    ],
  },
  blade: { rows: WEAPON_BLADE, gx: 1, gy: 6, rest: 8 },
  // 환도
  hwando: {
    gx: 2, gy: 12, rest: 28,
    rows: ['..WM.', '.WMm.', '.WMm.', '.WMm.', '.WMm.', '.WMm.', '.WMm.', '.WMm.', '.WMm.', '.WMm.', 'GGGGG', '..R..', '..T..', '..R..', '..G..'],
  },
  // 은장도
  dagger: { gx: 1, gy: 6, rest: 30, rows: ['.W.', 'WMm', 'WMm', 'WMm', 'GGG', '.R.', '.T.', '.G.'] },
  daggers: { gx: 1, gy: 6, rest: 30, twin: true, rows: ['.W.', 'WMm', 'WMm', 'WMm', 'WMm', 'GGG', '.R.', '.G.'] },
  // 언월도
  wolgeom: {
    gx: 3, gy: 15, rest: 14,
    rows: pole(['...WM..', '..WMMm.', '.WMMMm.', '.WMMMm.', '.WMMMm.', '..WMMm.', '..WMMm.', '...MMm.', '..GGGG.', '...RR..'], 10),
  },
  // 사인검: 별자리를 새긴 곧은 검
  sainsword: {
    gx: 3, gy: 14, rest: 24,
    rows: ['...W...', '..WMm..', '.WMXMm.', '.WMMMm.', '.WXMMm.', '.WMMMm.', '.WMMXm.', '.WMMMm.', '.WMXMm.', '.WMMMm.', '.WXMMm.', 'GGGGGGG', 'G..R..G', '...T...', '...T...', '..GGG..'],
  },
  // 장창과 당파
  spear: { gx: 3, gy: 13, rest: 12, rows: pole(['...W...', '..WMm..', '..WMm..', '..WMm..', '...G...', '..RRR..', '..RRR..', '...R...'], 10) },
  trident: {
    gx: 3, gy: 13, rest: 12,
    rows: pole(['W..W..W', 'M..M..M', 'M..M..M', 'MM.M.MM', '.MMMMM.', '..GGG..', '...X...'], 11),
  },
  // 작살
  harpoon: { gx: 3, gy: 13, rest: 14, rows: pole(['...W...', '..WMm..', '.MWMmM.', 'M.WMm.M', '..WMm..', '...M...', '...R...'], 10) },
  // 도끼와 쌍날도끼
  axe: {
    gx: 2, gy: 11, rest: 20,
    rows: ['..TMM...', '..TMMMm.', '..TMMMMW', '..TMMMMW', '..TMMMMW', '..TMMMm.', '..TMM...', '..T.....', '..T.....', '..T.....', '..T.....', '..T.....', '..G.....'],
  },
  axes: {
    gx: 2, gy: 8, rest: 24, twin: true,
    rows: ['..TMM..', '..TMMMW', '..TMMMW', '..TMMMW', '..TMM..', '..T....', '..T....', '..T....', '..T....', '..G....'],
  },
  bigaxe: {
    gx: 5, gy: 12, rest: 18,
    rows: ['.....G.....', '.MMM.T.MMM.', 'WMMMMTMMMMW', 'WMMMMGMMMMW', 'WMMMMXMMMMW', 'WMMMMGMMMMW', '.MMM.T.MMM.', '.....T.....', '.....T.....', '.....T.....', '.....T.....', '.....T.....', '.....T.....', '.....G.....'],
  },
  // 쇠주먹
  fists: { gx: 2, gy: 3, rest: 0, twin: true, rows: ['.MMM.', 'WMMMm', 'WMGMm', 'MMMMm', '.GGG.'] },
  // 뇌공의 북채
  mallet: {
    gx: 3, gy: 11, rest: 22,
    rows: ['.RRRRRR.', 'RWRRRRRR', 'RRRGGRRR', 'RRRGGRRR', 'RRRRRRRR', '.RRRRRR.', '...TT...', '...TT...', '...TT...', '...TT...', '...TT...', '...TT...', '...GG...'],
  },
  // 석장
  staff: {
    gx: 3, gy: 13, rest: 6,
    rows: pole(['..GGG..', '.G.X.G.', 'G.XWX.G', '.G.X.G.', '..GGG..', '.G.G.G.'], 12),
  },
  // 무당 방울
  bells: { gx: 3, gy: 8, rest: 16, rows: ['.GG.GG.', 'GWGGWGG', 'GGGGGGG', '.GG.GG.', '..GGG..', '...G...', '..RRR..', '...T...', '...T...', '..RXR..', '..R.R..'] },
  // 큰 붓
  brush: { gx: 3, gy: 11, rest: 20, rows: ['...K...', '..KKK..', '..KKK..', '.KKKKK.', '.WWKWW.', '.WWWWW.', '..GGG..', '...T...', '...T...', '...T...', '...T...', '...T...', '...T...', '...R...'] },
  // 부채
  fan: { gx: 5, gy: 8, rest: 12, rows: ['..BBTBBTBB.', '.BTBBTBBTBB', 'BBTBBTBBTBB', 'BBBTBTBTBBB', '.BBTBTBTBB.', '..BBTTTBB..', '...BTTTB...', '....TTT....', '.....G.....', '.....R.....'] },
  // 부적 두루마리
  scroll: { gx: 3, gy: 9, rest: 8, rows: ['GGGGGGGG', '.PPPPPP.', '.PRRRRP.', '.PPRPPP.', '.PRRRRP.', '.PPPRPP.', '.PRRRRP.', '.PRPPRP.', '.PRRRRP.', '.PPPPPP.', 'GGGGGGGG'] },
  // 막대에 매단 초롱
  lantern: { gx: 0, gy: 10, rest: 4, rows: ['TTTTTT..', 'T....G..', 'T...GGG.', 'T..RRRRR', 'T..RYWYR', 'T..RYWYR', 'T..RYYYR', 'T...RRR.', 'T....G..', 'T....R..', 'T.......', 'T.......', 'T.......'] },
  // 물동이
  jar: { gx: 4, gy: 5, rest: 0, brace: true, rows: ['..BBBB..', '.BCCCCB.', '..BBBB..', '.BBBBBB.', 'BBWBBBBB', 'BWBBBBBB', 'BBBBBBBB', '.BBBBBB.', '..BBBB..'] },
  // 부지깽이
  poker: { gx: 1, gy: 11, rest: 24, rows: ['.X.', 'XWX', 'XXX', '.X.', '.M.', '.M.', '.M.', '.M.', '.M.', '.M.', '.M.', '.M.', '.G.'] },
  // 주걱
  ladle: { gx: 2, gy: 9, rest: 16, rows: ['.BBB.', 'BWBBB', 'BBBBB', 'BBBBB', '.BBB.', '..B..', '..B..', '..B..', '..B..', '..B..', '..B..'] },
  // 비격진천뢰
  bomb: { gx: 3, gy: 5, rest: 0, rows: ['....X..', '...T...', '..MMM..', '.MWMMm.', 'MWMMMMm', 'MMMGMMm', 'MMMMMMm', '.MMMMm.', '..mmm..'] },
  // 여의주
  orb: { gx: 3, gy: 9, rest: 0, rows: ['...X...', '.X.X.X.', '..WWX..', '.WWXXX.', '.WXXXX.', '.XXXXX.', '..XXX..', '.......', '.G...G.', '..GGG..'] },
  // 큰 낫
  scythe: { gx: 6, gy: 14, rest: 10, rows: ['..WWWWWT.', '.WMMMMMT.', 'WMM...TT.', 'WM....TT.', 'W.....T..', '......T..', '......T..', '......T..', '......T..', '......T..', '......T..', '......T..', '......T..', '......T..', '......T..', '......T..', '......G..'] },
  // 쇠도리깨
  flail: { gx: 1, gy: 10, rest: 10, rows: ['.GG.....', '.TMm....', '.T.Mm...', '.T..Mm..', '.T.MMMM.', '.TMWMMMM', '.TMMMMMm', '.T.MMMm.', '.T......', '.T......', '.T......', '.T......', '.G......'] },
  // 삽
  shovel: { gx: 3, gy: 12, rest: 14, rows: ['..WMm..', '.WMMMm.', '.WMMMm.', '.WMMMm.', '..MMm..', '...T...', '...T...', '...T...', '...T...', '...T...', '...T...', '...T...', '...T...', '..TTT..'] },
  // 도깨비 얼굴 방패
  shield: {
    gx: 5, gy: 7, rest: 0, brace: true,
    rows: ['..GGGGGG..', '.GBBBBBBG.', 'GBGBBBBGBG', 'GBBGBBGBBG', 'GBWKBBKWBG', 'GBWKBBKWBG', 'GBBBGGBBBG', 'GBBBBBBBBG', 'GBWBWWBWBG', 'GBBRRRRBBG', 'GBWBBBBWBG', '.GBBBBBBG.', '..GGGGGG..'],
  },
  // 해태 방패
  haetaeshield: {
    gx: 5, gy: 7, rest: 0, brace: true,
    rows: ['BBGBBBBGBB', 'BGGGGGGGGB', 'BGBBBBBBGB', 'BBWKBBKWBB', 'BBBBGGBBBB', 'BGBBBBBBGB', 'BGWBWWBWGB', 'BBBBRRBBBB', 'BGBBBBBBGB', '.BGBBBBGB.', '.BBGBBGBB.', '..BBGGBB..', '...BBBB...'],
  },
  // 나무 방패. 신단수의 나이테가 돈다
  treeshield: {
    gx: 5, gy: 7, rest: 0, brace: true,
    rows: ['.L.TTTT.L.', 'LTTBBBBTTL', '.TBTTTTBT.', 'TBTBBBBTBT', 'TBTBTTBTBT', 'TBTBTTBTBT', 'TBTBBBBTBT', 'TBTTTTTTBT', '.TBBBBBBTL', '.LTTBBTTL.', '..LTTTT.L.', '...L.L....'],
  },
  // 솥뚜껑
  lid: { gx: 5, gy: 5, rest: 0, brace: true, rows: ['....MM....', '..MMMMMM..', '.MWMMMMMm.', 'MWMMMMMMMm', 'MMMMGGMMMm', 'MMMMGGMMMm', 'MMMMMMMMmm', '.MMMMMMmm.', '..mmmmmm..'] },
  // 장승: 통나무째 든다
  totem: {
    gx: 3, gy: 13, rest: 8,
    rows: ['..KKK..', '.KKKKK.', 'KKKKKKK', '.BBBBB.', '.WKBKW.', '.BBRBB.', '.BWWWB.', '.BBBBB.', '.BKKKB.', '.BKBKB.', '.BKKKB.', '.BBKBB.', '.BKKKB.', '.BBBBB.', '.BBBBB.'],
  },
};

/** 등 뒤를 떠다니는 4×4 도깨비불. 두 장이 번갈아 타오른다 */
export const WISPS: readonly Rows[] = [
  ['.M..', '.LM.', 'MWLM', '.MM.'],
  ['..M.', '.ML.', 'MLWM', '.MM.'],
];
