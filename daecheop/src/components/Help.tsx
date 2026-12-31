import { CLASSES, EDGE, type ClassId } from '../data/classes';
import { BLOCK, TERRAIN, type TerrainId } from '../data/terrain';
import type { Theme } from '../data/types';
import { Sheet } from './Sheet';
import { Sprite, TileIcon } from './Sprite';

const ORDER: ClassId[] = ['spear', 'cavalry', 'archer', 'sword', 'heavy', 'horseArcher', 'siege'];
const LAND: TerrainId[] = ['forest', 'hill', 'ford', 'low', 'gate', 'fort', 'mound', 'breach', 'camp'];

const HOW: [string, string][] = [
  ['고르기', '아군을 누르면 갈 수 있는 칸이 푸르게, 칠 수 있는 칸이 붉게 보입니다.'],
  ['움직이기', '푸른 칸을 누르면 그리로 갑니다. 행동하기 전이라면 [물리기]로 되돌릴 수 있습니다.'],
  ['공격', '붉은 칸의 적을 누르면 알맞은 자리로 다가가 결과를 미리 보여 줍니다. 한 번 더 누르면 공격합니다.'],
  ['반격', '맞은 부대가 살아남고 사거리가 닿으면 되받아칩니다. 궁병은 붙은 적에게 반격하지 못합니다.'],
  ['살피기', '적을 누르면 그 부대가 다음 차례에 닿는 칸이 보입니다. 위의 눈 버튼은 모든 적의 범위를 함께 보여 줍니다.'],
  ['차례', '아군이 모두 움직이면 적의 차례가 됩니다. 숫자는 예측한 그대로 나옵니다. 운은 없습니다.'],
];

function Head({ children }: { children: string }) {
  return (
    <h3 className="mt-4 mb-1.5 flex items-center gap-2 font-serif text-[15px] font-black text-[#231d15] first:mt-0">
      <span className="h-3.5 w-1 bg-seal" aria-hidden />
      {children}
    </h3>
  );
}

/** 조작과 상성, 지형을 한 장에 적은 병서 */
export function Help({ theme, onClose }: { theme: Theme; onClose: () => void }) {
  return (
    <Sheet title="병서: 싸우는 법" onClose={onClose}>
      <Head>조작</Head>
      <dl className="space-y-1.5 text-[13px] leading-snug text-[#3a3023]">
        {HOW.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="w-14 shrink-0 font-bold text-[#231d15]">{k}</dt>
            <dd className="min-w-0 flex-1">{v}</dd>
          </div>
        ))}
      </dl>

      <Head>상성</Head>
      <div className="flex items-center justify-between rounded-md border border-[#b9a882] bg-[#f6eedb] px-2 py-2">
        {(['spear', 'cavalry', 'archer', 'spear'] as ClassId[]).map((cls, i) => (
          <div key={i} className="flex items-center">
            {i > 0 && <span className="px-1 text-[15px] font-black text-seal" aria-label="이(가) 이기는 상대">▶</span>}
            <div className="flex flex-col items-center">
              <Sprite id={cls} faction="goguryeo" scale={2} />
              <span className="text-[12px] font-bold text-[#231d15]">{CLASSES[cls].name}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-1.5 text-[12.5px] leading-snug text-[#3a3023]">
        유리한 상대를 치면 공격이 {EDGE.strong}배, 불리한 상대를 치면 {EDGE.weak}배가 됩니다. 중기병과 궁기병도 말 탄 부대라 창병에게 약합니다.
      </p>

      <Head>병종</Head>
      <ul className="space-y-1.5">
        {ORDER.map((cls) => {
          const c = CLASSES[cls];
          return (
            <li key={cls} className="flex items-start gap-2">
              <Sprite id={cls} faction="goguryeo" scale={2} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-[#231d15]">
                  {c.name}
                  <span className="ml-2 text-[11.5px] font-semibold text-[#6b5b43]">
                    병력 {c.hp} · 공 {c.atk} · 방 {c.def} · 이동 {c.mov} · 사거리 {c.rmin === c.rmax ? c.rmax : `${c.rmin}~${c.rmax}`}
                  </span>
                </p>
                <p className="text-[12.5px] leading-snug text-[#3a3023]">{c.note}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <Head>지형</Head>
      <ul className="space-y-1.5">
        {LAND.map((t) => {
          const d = TERRAIN[t];
          return (
            <li key={t} className="flex items-start gap-2">
              <TileIcon terrain={t} theme={theme === 'night' ? 'summer' : theme} scale={2} className="mt-0.5 rounded-sm" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-[#231d15]">
                  {d.name}
                  <span className={`ml-2 text-[11.5px] font-semibold ${d.def < 0 ? 'text-seal' : 'text-[#6b5b43]'}`}>
                    방어 {d.def >= 0 ? `+${d.def}` : d.def}
                    {d.cost.horse >= BLOCK ? '' : d.cost.horse > 1 ? ` · 이동 보병 ${d.cost.foot} / 말 ${d.cost.horse}` : ''}
                  </span>
                </p>
                <p className="text-[12.5px] leading-snug text-[#3a3023]">{d.note}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <Head>전공</Head>
      <p className="text-[12.5px] leading-snug text-[#3a3023]">
        이기면 별 하나, 아군 손실을 한도 안으로 막으면 둘, 거기에 정해진 차례 안에 끝내면 셋입니다.
      </p>
    </Sheet>
  );
}
