# 잿불 원정대: 작업 기준서

세로형 방치 RPG 웹 게임. 5인 오토배틀과 도감 보유 효과, 3×3 진형과 슬롯 귀속 장비·상자 단조, Day 진행형 텍스트 로그라이트를 한 루프로 묶는다.

이 문서가 설계의 기준이다. 수식이나 스키마를 바꾸면 이 문서도 같은 커밋에서 고친다.

## 명령

- `npm install` / `npm run dev`
- `npm run typecheck`: TypeScript strict 검사
- `npm run build`: 타입 검사 후 `dist/` 생성. 커밋 전 반드시 통과해야 한다.
- `npm run preview`: 빌드 결과 확인

배포: `main` 또는 `claude/**` 푸시 → `.github/workflows/deploy.yml` → GitHub Pages. 저장소 Settings → Pages → Source를 **GitHub Actions**로 한 번 지정해야 한다. 기본 브랜치가 아닌 곳에서 배포하려면 Settings → Environments → `github-pages`의 배포 브랜치 제한에 그 브랜치를 추가한다. `vite.config.ts`의 `base`는 `'./'`를 유지한다.

## 기술 스택

Vite, React 19, TypeScript strict(`noUncheckedIndexedAccess` 포함), Tailwind CSS 4, Zustand persist, lucide-react. 외부 이미지는 쓰지 않는다. 캐릭터와 몬스터는 Canvas 도형, 재화와 장비는 인라인 SVG로 그린다. 글꼴은 npm 패키지(Pretendard, Hahmlet)로 함께 빌드한다.

## 아키텍처

```
data ──▶ engine/stats ──▶ engine/battle ──▶ BattleController ──▶ BattleRenderer(Canvas)
              ▲                                    │ 처치·클리어·HUD
              └──────── store/gameStore ◀──────────┘
                              ▲
                         components(React)
```

지켜야 할 경계:

1. **`data/`는 숫자와 문구만** 가진다. 밸런스 조정은 여기서 끝난다.
2. **`engine/battle.ts`는 순수 시뮬레이션**이다. DOM, 스토어, 타이머를 모른다. `stepBattle`이 0.1초를 진행하고 `events` 배열에 일어난 일을 남긴다. `runToEnd`는 같은 규칙으로 끝까지 계산한다(건너뛰기).
3. **`engine/battleController.ts`만** 전투와 스토어·화면을 잇는다. `requestAnimationFrame`으로 그리고, 누적 시간을 100ms 틱으로 잘라 논리를 돌린다. 2배속은 누적 속도만 바꾼다. 전투 화면은 하나라서 던전·결투장·모험은 `engine/launch.ts`를 거쳐 `startSpecial`로 스테이지 사냥 자리를 잠시 빌린다.
4. **`render/`는 이벤트를 받아 그리기만** 한다. 전투 결과를 바꾸지 않는다.
5. **전투력과 파티 능력치는 `partyOf(state, preset)`으로만** 읽는다. 관련 상태의 참조가 같으면 캐시를 돌려주므로 셀렉터에서 바로 써도 된다.

경로: 컴포넌트와 훅은 `@/`(=`src/`), 나머지는 상대 경로를 쓴다. 상대 경로 덕분에 `data`·`engine`·`store`는 Node에서 그대로 불러 시뮬레이션할 수 있다.

## 폴더 구조

```
src/
  main.tsx  App.tsx  index.css     글꼴·디자인 토큰·키프레임은 index.css의 @theme
  data/       heroes monsters stages equipment growth tactics summon relics
              advSkills encounters dungeons arena classes elements mods
  engine/     stats battle battleController encounterBuilder launch
              formation(열 버프·어그로) presetOps(편성 조작) adventure(모험 규칙)
  render/     battleRenderer backdrop heroSprite monsterSprite sprites
  store/      types(저장 스키마) initial(초깃값·복구) storage(지연 저장)
              gameStore(모든 액션) uiStore(저장하지 않는 화면 상태)
  hooks/      useGameClock(접속·날짜·방치) useAutoForge useBusy
  components/ TopBar BottomNav Toasts, battle/ tabs/ modals/ ui/
              forge/ hero/ relic/ summon/ adventure/ dungeon/
  lib/        math(NaN 방지·지수 합) format(숫자 표기) sound time color
```

## 저장 스키마 (`store/types.ts`의 `SaveState`)

LocalStorage 키 `ashen-expedition-save`, 버전 1. 처치마다 상태가 바뀌므로 1.2초 단위로 모아 쓰고, 탭을 숨기거나 닫을 때 즉시 쓴다.

| 필드 | 내용 |
|---|---|
| `userLevel` `userExp` | 유저 레벨 |
| `gold` `dia` `ticket` `box` `stone` `scroll` `memory` | 골드, 레드 다이아, 소환권, 단조 상자, 강화석, 병법서, 고대의 기억 |
| `stage` `waves` `autoBoss` `speed` | 스테이지 번호(1부터), 정리한 웨이브(최대 5) |
| `heroes[id]` | `{ star: 1~5, shards }` |
| `presets.stage/boss/arena` | `{ heroes: 5칸, cells: 5칸(0~8), relics: 3칸 }` |
| `gear[slot]` | `{ items: 부위별 장비, enhance: 부위별 강화 레벨 }`. **영웅이 아니라 슬롯 1~5에 귀속** |
| `selectedSlot` `anvilLevel` `anvilExp` `boxesOpened` `pending` `autoForge` | 단조. `pending`은 장착·분해를 고르지 않은 장비 |
| `growth` `tactics` `summonCount` `relics` | 골드 단련, 병법, 누적 소환, 유물 레벨 |
| `adventure` | `{ chapter, bestDay, run }`. `run`은 진행 중인 원정 전체 |
| `dungeons[id]` | `{ best, keys }` |
| `arena` | `{ score, tries, wins, losses, seed, listScore, beaten, dailyClaimed, tierClaimed }` |
| `day` `lastSeen` `settings` | 일일 초기화 기준일, 마지막 접속, 사운드·표기 |

새 필드를 넣을 때는 `types.ts`, `initialState()`, `restoreSave()`, `gameStore`의 `partialize` 네 곳을 함께 고친다. `restoreSave`가 필드별로 검사해 없는 값은 초깃값으로, 깨진 값(NaN은 JSON에서 null이 된다)은 버린다.

## Mods: 모든 보너스의 공통 언어

장비 부 옵션, 병법, 도감 보유 효과, 유물, 속성 시너지, 열 버프, 모험 스킬은 전부 `Mods = { 키: 수치 }`로 환산해 **더한다**. 키 목록은 `data/mods.ts`. 해석은 `engine/stats.ts`(능력치)와 `engine/battle.ts`(발동 효과)에서만 한다. 새 효과를 넣을 때는 키를 추가하고 이 두 파일 중 한 곳에서 해석한다.

상한(`CAPS`): 받는 피해 감소 60%, 쿨타임 감소 60%, 상태이상 저항 80%, 받아치기 75%, 흡혈 40%, 공격 속도 +200%.

## 밸런스 수식

### 수치 안전

- `safe(n)`: NaN → 0, ±Infinity → ±1e300. `powSafe`도 1e300에서 막는다. 지수식은 반드시 `powSafe`를 쓴다.
- 1e300 이상으로 커지는 비용은 살 수 없게 되고, 화면 표기도 깨지지 않는다.
- 표기: `1,000 → 1.00A`, `1e6 → 1.00B`, …, `Z` 다음은 `AA`. 한글은 만·억·조·경·해….

### 영웅 능력치

```
기본값   = (공 18, 생 210, 방 9) × (1 + 0.05 × (유저 레벨 - 1))
고정 합  = 기본값 + 골드 단련 + 슬롯 장비(강화 배율 1 + 0.05 × 강화)
최종     = 고정 합 × 직업 성향 × 영웅 개인차 × 등급 배율 × 승급 배율 × (1 + Mods %합)
```

등급 배율 R 1 · SR 1.22 · SSR 1.52 · UR 1.9, 승급 배율 ★1~5 = 1 · 1.15 · 1.32 · 1.52 · 1.75. R★5(1.75)는 UR★1(1.9)을 넘지 않는다.

전투력 `= 공격 × 치명 기대값 × 공격 효과 × 8 + (생명 × 0.7 + 방어 × 9) × 방어 효과`. 상단 표시는 스테이지덱 기준이다.

### 피해

```
피해 = 공격 × 계수 × (1 + 피해 종류 보너스) × 속성 상성 × 공격 / (공격 + 방어) × (1 - 받는 피해 감소)
```

공격과 방어가 같은 비율로 커지면 결과 비율이 같으므로 후반에도 식이 무너지지 않는다. 상성은 강할 때 1.25, 약할 때 0.85(불→숲→물→불, 빛↔어둠). 결투장은 피해를 0.2배로 낮춰 전투 길이를 확보한다.

### 진형 (`engine/formation.ts`)

칸 번호 = 행 × 3 + 열. 화면 왼쪽이 후열(0), 오른쪽이 전열(2)이다.

| 열 | 버프 | 어그로 가중치 |
|---|---|---|
| 후열 | 공격 +15% | 1.0 |
| 중열 | 공격·방어 +7% | 1.5 |
| 전열 | 방어 +15% | 3.0 |

예상 피격 비율 = 자기 가중치 / 살아 있는 아군 가중치 합.

### 직업 패시브 (`data/classes.ts`)

- 수호자: 시작과 7초마다 아군 전체 보호막(자기 최대 생명력 14%), 받는 피해 -15%. 보호막 총량 상한은 최대 생명력의 60%.
- 검사: 피격 시 30%로 받아치기(공격력 120%).
- 투사: 일반 공격 3연타(각 42%), 연타마다 35%로 출혈(4초, 5중첩).
- 책사: 일반 공격이 전체 공격(50%), 대상마다 침묵 9%·기절 5%.

### 스테이지

한 지역 10스테이지, 스테이지마다 웨이브 5번과 보스 1번(45초).

```
적 능력치 = 기준값 × 성장률^(s-1) × s^램프    s: 스테이지 번호
  생명 95 · 1.10 · 1      공격 30 · 1.064 · 0.9      방어 4 · 1.07 · 0.8
보스: 생명 ×14, 공격 ×1.9, 방어 ×1.3    지역 보스: 생명 ×1.4, 공격 ×1.15 추가
처치 골드 = 14 × 1.10^(s-1)    처치 경험치 = 4 × 1.06^(s-1)
다음 레벨 = 40 × 1.09^(Lv-1) + 20 × Lv
```

던전·모험·결투장도 '스테이지 환산 난이도'로 같은 곡선을 쓴다.

처치 드랍: 상자 14%, 강화석 12%, 병법서 5%, 소환권 1.2%. 방치 보상은 60초부터 최대 12시간, 초당 처치 0.3회, 분당 상자 1개, 시간당 소환권 1.5장·병법서 8권·강화석 20개.

### 성장 비용

`비용(Lv) = 기준 × 비율^Lv`, k레벨 묶음은 등비수열 합 `bulkCost`, MAX는 로그 역산 `maxAffordable`.

| 항목 | 기준 비용 | 비용 비율 | 증가량 | 증가 비율 |
|---|---|---|---|---|
| 공격력 | 20 | 1.07 | 2 | 1.042 |
| 생명력 | 18 | 1.07 | 15 | 1.042 |
| 방어력 | 16 | 1.07 | 1.1 | 1.042 |
| 치명타 확률 | 120 | 1.045 | 0.1%p | 선형, 500레벨 |
| 치명타 피해 | 150 | 1.05 | 0.6%p | 선형 |

병법은 공격·방어 각 6개(`data/tactics.ts`). 선행 병법 레벨을 채우면 다음 단이 열리고, 모든 전투에 합산된다.

### 단조

- 등급 배율: 일반 1 · 고급 1.4 · 희귀 1.95 · 영웅 2.75 · 전설 3.9 · 신화 5.6 · 고대 8.2.
- 장비 주 능력치 = 부위 기준값 × 등급 배율 × `1.062^(스테이지-1)` × (0.92~1.08).
- 모루 Lv.1~15의 확률은 `ANVIL_TABLE`(행 합 100). 전설은 Lv.7, 신화는 Lv.10, 고대는 Lv.13부터 나온다.
- 모루 경험치: 상자 1개당 1, 분해 시 1 + 등급. 분해 골드 = 처치 골드 × (2 + 2.5 × 등급).
- 강화 비용: 강화석 3 × 1.07^Lv, 골드 150 × 1.13^Lv.
- 자동 단조는 접속할 때 항상 꺼진 채로 시작한다. 정지 조건에 걸린 장비는 `pending`에 남아 반드시 선택을 받는다.

### 소환

- 1회 레드 다이아 100개. 소환권을 먼저 쓴다. 누적 횟수로 소환 레벨 1~10(`SUMMON_THRESHOLDS`), SSR은 Lv.2, UR은 Lv.4부터 열린다.
- 중복 1장 = 조각 10개. 승급 비용 20 · 50 · 100 · 200. ★5의 중복은 병법서로 바뀐다.
- 보유 효과 = 등급 기준값(R 1.2% · SR 2.2% · SSR 4% · UR 7%) × 별 배율(1 · 1.8 · 2.8 · 4.2 · 6.5). 출격 여부와 무관하게 파티 전체에 더한다.

### 모험 (`engine/adventure.ts`)

- Day 1~60, 문지기 15·30·45·60일. 난이도 = `max(1, (장-1) × 8 - 2 + 0.4 × 일차)`.
- 스테이지덱에 이번 원정의 기술과 축복을 더해 싸운다. 체력은 파티 공용 비율로 이어진다. 사건만으로는 쓰러지지 않고 전투에서만 진다.
- 상태는 불변으로 다룬다. `advanceDay`·`choose`·`pickSkill`·`finishBattle`이 새 `run`을 돌려준다. `run.pending`이 있으면 다음 날로 갈 수 없다.
- 보상: 도달 일차 × (0.6 + 0.2 × 장)만큼 고대의 기억, 문지기 1명당 유물 1개. 60일을 넘기면 다음 장이 열린다.
- 유물은 어처구니 1칸 + 고대의 유물 2칸을 덱마다 장착한다. 최대 Lv.50, 강화 비용 `5 + 4L + 0.6L²`.

### 던전 (`data/dungeons.ts`)

매일 열쇠 3개. 이겼을 때와 소탕할 때만 쓴다. 보스·던전덱이 자동으로 출격한다. 난이도 = 2 + 3.5 × (단계 - 1).

| 던전 | 규칙 | 해법 | 보상 |
|---|---|---|---|
| 황금 골렘의 성벽 | 성벽이 있는 동안 모든 타격이 1. 타수(36 + 5 × 단계, 최대 240)를 깎으면 6초간 180% 피해 | 투사·검사 | 골드 |
| 꺼지지 않는 화로 | 9초마다 전체 화상(최대 생명력 45% 이상). 광역 40%, 단일 150% | 수호자 + 단일 폭딜 | 병법서 |
| 고대 유적 방어전 | 60초에 여덟 무리. 광역 160%, 단일 60% | 책사 | 강화석·상자 |

### 결투장 (`data/arena.ts`)

시작 1000점, 하루 5회. 상대 3명은 `seed`와 `listScore`로 정해지고 새로 고치기 전까지 바뀌지 않는다. 승점은 상대가 높을수록 많이 얻는다(+12~40 / -5~20). 등급은 브론즈 0 · 실버 1100 · 골드 1300 · 플래티넘 1550 · 다이아몬드 1850 · 마스터 2200 · 챌린저 2600.

## 콘텐츠 추가 방법

- **영웅**: `data/heroes.ts`에 항목을 추가한다. 스킬 설명은 `describeSkill`이 수치에서 만들므로 따로 쓰지 않는다. 외형은 `look`의 조합으로 정한다.
- **모험 사건**: `data/encounters.ts`. 자동 결과는 `auto`, 선택지는 `choices`, 전투는 `battle` 중 하나를 쓴다. 새 아이콘은 `AdvIconId`와 `components/ui/iconMaps.ts`에 함께 넣는다.
- **모험 기술**: `data/advSkills.ts`. 효과는 기존 `Mods` 키로 쓰고, 없는 효과만 키를 새로 만든다.
- **확률표**: 행의 합이 100이어야 한다.

## 화면 규칙

- 틀은 `max-width: 430px`, `height: 100dvh`. 위에서부터 상단 바, 전투, 탭 본문, 하단 메뉴이고 **탭 본문 안쪽만 스크롤**된다. 탭의 스크롤 영역에는 `min-h-0`과 `scroll-y`를 함께 쓴다.
- 팝업은 `components/ui/Sheet.tsx`를 쓴다. 휴대폰 틀 안의 `#overlay-root`에 뜨고, 닫기 버튼·바깥 누르기·Esc로 닫힌다. 반드시 골라야 하는 화면(장비 비교, 기술 선택)만 `dismissible={false}`로 막는다.
- 색은 `index.css`의 토큰(`soot`, `bone`, `ember`, `patina`, `blood`)을 쓴다. 증감은 색과 함께 ▲▼를 붙인다.
- 숫자는 `useFormat()` 또는 `<Num>`으로 찍어 표기 단위 설정을 따른다.
- 움직임은 `prefers-reduced-motion`을 따른다. Canvas도 흔들림과 파티클을 줄인다.

## 커밋 전 확인

1. `npm run build`가 오류 없이 끝난다.
2. 360×640, 390×844, 430×932, 데스크톱에서 여섯 탭을 오가며 가로 넘침과 잘림이 없는지 본다.
3. 설정(톱니바퀴)의 **개발자 테스트 치트**로 재화를 채워 단조, 성장, 소환, 모험, 던전, 결투장을 한 바퀴 돈다. '방치 2시간 보상'으로 방치 팝업도 확인한다.
