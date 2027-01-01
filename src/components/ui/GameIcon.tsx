import type { PartId } from '@/data/equipment';
import type { ItemId } from '@/data/items';
import type { CellId } from '@/render/spriteAssets';
import { sheetUrl } from './SheetImage';

export type CurrencyIcon = ItemId;

const INK = '#07090f';

/** 시트의 그림을 쓰는 재화. 시트를 불러오지 못하면 아래의 선 그림이 대신한다. */
const SHEET_ICON: Partial<Record<CurrencyIcon, CellId>> = {
  box: 'bundle', gold: 'coin', dia: 'orb',
  ticket: 'itemTicket', stone: 'itemStone', scroll: 'itemScroll', memory: 'itemMemory', key: 'itemKey', exp: 'itemExp',
  haste: 'itemHaste', guildCoin: 'itemGuildCoin', pickup: 'itemPickup', duel: 'itemDuel', essence: 'itemEssence', mileage: 'itemMileage', crate: 'itemChest',
  pickSR: 'itemPickSR', pickSSR: 'itemPickSSR', pickUR: 'itemPickUR',
};

/** 재화 아이콘. 같은 굵기의 어두운 윤곽과 두 톤 채색으로 통일한다. `data-item`은 `ItemTip`이 설명을 띄울 자리를 찾는 표식이다. */
export function GameIcon({ name, size = 16, className }: { name: CurrencyIcon; size?: number; className?: string }) {
  const cell = SHEET_ICON[name];
  const url = cell ? sheetUrl(cell, size) : null;
  if (url) return <img src={url} width={size} height={size} alt="" data-item={name} draggable={false} className={`shrink-0 object-contain ${className ?? ''}`} />;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} data-item={name} className={`shrink-0 ${className ?? ''}`} aria-hidden="true" strokeLinejoin="round" stroke={INK} strokeWidth="1.4">
      {ART[name]}
    </svg>
  );
}

/** 등급 확정 소환권: 등급 색 봉투에 별 하나 */
const pickArt = (fill: string, edge: string) => (
  <>
    <path d="M2.500 6.500h19v11h-19Z" fill={fill} />
    <path d="m2.500 6.500 9.500 7 9.500-7" fill="none" stroke={edge} strokeWidth="1.300" />
    <path transform="translate(-6.600 -5.400) scale(1.550)" d="m12 6.200 1.500 3.300 3.500.4-2.600 2.300.7 3.500-3.100-1.700-3.100 1.700.7-3.500L7 9.900l3.500-.4Z" fill="#fff3cf" strokeWidth=".8" />
  </>
);

const ART: Record<CurrencyIcon, React.ReactNode> = {
  gold: (
    <>
      <circle cx="12" cy="12" r="9.500" fill="#a67914" />
      <circle cx="12" cy="11.300" r="8" fill="#ffc940" stroke="none" />
      <circle cx="12" cy="11.300" r="6" fill="none" stroke="#a67914" strokeWidth="1" />
      <path d="M9.300 8.600h5.400V14H9.300Z" fill="#3a2506" stroke="#7a5408" strokeWidth="1" />
    </>
  ),
  dia: (
    <>
      <circle cx="12" cy="12" r="9.300" fill="#f42c56" />
      <path d="M4 15.500a9 9 0 0 0 16 0c-3 2.500-13 2.500-16 0Z" fill="#8c0f2e" stroke="none" />
      <path d="M12 7c2.500 1.500 3.500 3.200 2.200 5-1 1.300-3.400 1-3.400 2.600 0 .8.700 1.300 1.400 1.400-2.300.300-3.700-1-3.500-2.900.2-1.700 2.300-2 2.700-3.500.2-.9 0-1.700.6-2.600Z" fill="#ffc940" stroke="none" />
      <circle cx="8.300" cy="7.800" r="1.900" fill="#ffe0e8" stroke="none" />
    </>
  ),
  crate: (
    <>
      <path d="M3 10.500C3 6.500 5 4.500 8 4.500h8c3 0 5 2 5 6v9H3Z" fill="#8a4f2c" />
      <path d="M3 10.500h18v3H3Z" fill="#d4a24c" />
      <path d="M5.500 4.900v14.600M18.500 4.900v14.600" stroke="#d4a24c" strokeWidth="2.200" />
      <path d="M10 10h4v5h-4Z" fill="#ffc940" />
      <path d="M12 11.800v1.600" strokeWidth="1.500" />
    </>
  ),
  box: (
    <>
      <path d="M4 12c2-4 4.500-5 8-5s6 1 8 5c1.500 3 1.500 6.500 0 9H4c-1.500-2.500-1.500-6 0-9Z" fill="#c8402c" />
      <path d="M4 12c2-4 4.500-5 8-5-2 3.500-3 8.500-2.500 14H4c-1.500-2.500-1.500-6 0-9Z" fill="#ff7a4a" stroke="none" />
      <path d="M12 7.500C10 3 6 2 4.500 4s1.500 4 7.500 3.500Zm0 0C14 3 18 2 19.500 4s-1.500 4-7.500 3.500Z" fill="#ffc940" />
      <circle cx="12" cy="8" r="2" fill="#d4a24c" />
    </>
  ),
  ticket: (
    <>
      <path d="M4 3.500h16v17H4Z" fill="#7650b8" />
      <path d="M2.500 2.500h19V6h-19ZM2.500 18h19v3.500h-19Z" fill="#d4a24c" />
      <path d="M12 7.500c2 1.800 3 3.200 3 5a3 3 0 0 1-6 0c0-1.100.6-1.700 1.100-2.500.3.800.6 1 1.100 1 .5-1.100-.1-2.100.8-3.500Z" fill="#e8d4ff" stroke="none" />
    </>
  ),
  stone: (
    <>
      <path d="m8 4 8 .5 5 6.500-3.500 8.500-9.500 1L3 13Z" fill="#5a8fb0" />
      <path d="m8 4 2.500 6.500L3 13Zm2.500 6.500L16 4.500 21 11Z" fill="#a4d6ec" stroke="none" />
      <path d="m10.500 10.500-2.500 10 9.500-1Z" fill="#3f6d8c" stroke="none" />
    </>
  ),
  scroll: (
    <>
      <path d="M6 4h12v15H6Z" fill="#ecdcb6" />
      <path d="M4 3h16v3.500H4ZM4 17.500h16V21H4Z" fill="#a34f36" />
      <path d="M8.500 9.500h7M8.500 12h7M8.500 14.500h4.500" stroke="#7c5a3a" />
    </>
  ),
  memory: (
    <>
      <path d="M12 2.500 20 8v8l-8 5.500L4 16V8Z" fill="#2f8a7e" />
      <path d="M12 6.500 16.500 12 12 17.500 7.500 12Z" fill="#a6f3e0" stroke="none" />
      <circle cx="12" cy="12" r="1.800" fill="#14403c" stroke="none" />
    </>
  ),
  key: (
    <>
      <circle cx="7.500" cy="8" r="5" fill="#e6b34a" />
      <circle cx="7.500" cy="8" r="1.700" fill={INK} stroke="none" />
      <path d="m10.500 11.500 8.500 8.500 2.500-2.500-1.800-1.800-1.500 1-1.200-1.200 1-1.500-5-5Z" fill="#e6b34a" />
    </>
  ),
  exp: (
    <>
      <path d="m12 2.500 2.900 6.300 6.600.8-4.900 4.600 1.300 6.700L12 17.600l-5.900 3.300 1.300-6.700L2.500 9.600l6.600-.8Z" fill="#6fc0ec" />
      <path d="m12 6 1.600 3.900L12 14Z" fill="#dff5ff" stroke="none" />
    </>
  ),
  haste: (
    <>
      <path d="M6 2.500h12v19l-3-1.800-3 1.800-3-1.800-3 1.800Z" fill="#ffe08a" />
      <path d="M9 6h6M12 6v4M9 10h6l-6 4h6M12 14v3" fill="none" stroke="#d93814" strokeWidth="1.700" strokeLinecap="round" />
    </>
  ),
  pickup: (
    <>
      <path d="M4 3.500h16v17H4Z" fill="#d93814" />
      <path d="M2.500 2.500h19V6h-19ZM2.500 18h19v3.500h-19Z" fill="#ffc940" />
      <path d="M12 7.500c2 1.800 3 3.200 3 5a3 3 0 0 1-6 0c0-1.100.6-1.700 1.100-2.500.3.800.6 1 1.100 1 .5-1.100-.1-2.100.8-3.500Z" fill="#fff1a8" stroke="none" />
    </>
  ),
  duel: (
    <>
      <circle cx="12" cy="12" r="9.500" fill="#8a3b2a" />
      <circle cx="12" cy="11.300" r="7.600" fill="#e0925a" stroke="none" />
      <path d="m8 7 8 8.500M16 7l-8 8.500" stroke="#4a1a10" strokeWidth="2.200" strokeLinecap="round" />
    </>
  ),
  guildCoin: (
    <>
      <circle cx="12" cy="12" r="9.500" fill="#0e7c86" />
      <circle cx="12" cy="11.300" r="8" fill="#2ce6d8" stroke="none" />
      <path d="m6.500 6 2.500 3h6l2.500-3v5.500c0 3.500-2 5.500-5.500 5.500s-5.500-2-5.500-5.500Z" fill="#0b3d4a" stroke="none" />
      <path d="M9 11.500h1.500M13.500 11.500H15M9.500 14.300h5" stroke="#fff" strokeWidth="1.200" />
    </>
  ),
  essence: (
    <>
      <path d="M12 2.500c4 5 6.500 8 6.500 12a6.500 6.500 0 0 1-13 0c0-4 2.500-7 6.500-12Z" fill="#7a55c9" />
      <path d="M12 7c2 3 3.500 5 3.500 7.500a3.500 3.500 0 0 1-7 0C8.500 12 10 10 12 7Z" fill="#d9c6ff" stroke="none" />
    </>
  ),
  mileage: (
    <>
      <circle cx="12" cy="12" r="9.500" fill="#4b3a8a" />
      <path d="m12 5 2 4.500 4.800.5-3.600 3.300 1 4.800L12 15.700 7.800 18.100l1-4.800L5.200 10l4.800-.5Z" fill="#c9b6ff" stroke="none" />
    </>
  ),
  pickSR: pickArt('#8a5bc4', '#e2ccff'),
  pickSSR: pickArt('#d49a2e', '#fff0c0'),
  pickUR: pickArt('#d2334a', '#ffd0d4'),
};

const PART_ART: Record<PartId, string> = {
  weapon: 'M20.500 2.500 21.500 3.500 20.300 8.300 11 17.600 13 19.600 11.400 21.200 8.600 18.400 5.300 21.700 2.300 18.700 5.600 15.400 2.800 12.600 4.400 11 6.400 13 15.700 3.700Z',
  helmet: 'M7 3.500C8.500 2.500 10 2 12 2s3.500.500 5 1.500L18 13c3 .600 4.500 1.500 4.500 2.700C22.500 18 18 19.500 12 19.500S1.500 18 1.500 15.700C1.500 14.500 3 13.600 6 13Zm-.400 6.500-.200 2.200c3.500 1 7.700 1 11.200 0L17.400 10c-3.200.900-7.600.900-10.800 0Z',
  armor: 'M8.500 2.500 2 7l1.500 9 3.500-.500V21.500h10v-6l3.500.500L22 7l-6.500-4.500L12 8Zm3 8h1v9h-1Z',
  gloves: 'M7 3v6.500L5 8 2.800 10.200 7 15.500V21h10v-5.500l2-4V5.500h-2.500V10h-1V3.500H13V10h-1V2.500H9.500V10h-1V3Z',
  boots: 'M7 2.500h8V13l5.500 3.500c1 .700 1 2 1 4.500H5.500V16L7 13Zm-1.500 16h16v1.500h-16Z',
  relic: 'M12 7a7.300 7.300 0 1 0 0 14.600A7.300 7.300 0 0 0 12 7Zm-2.500 3.200a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600ZM11 1.500h2v4h-2ZM4.500 4l1.500-1.300 2.500 3L7 7ZM19.500 4 18 2.700l-2.500 3L17 7Z',
};

const PART_CELL: Record<PartId, CellId> = { weapon: 'weapon', helmet: 'helmet', armor: 'armor', gloves: 'gloves', boots: 'boots', relic: 'relic' };

/** 장비 부위 아이콘. 시트의 도트 아이콘을 쓰고, 등급 색은 바탕이 나타낸다. dye를 주면 그림까지 등급 색으로 물들인다. */
export function PartIcon({ part, size = 26, color, dim, dye }: { part: PartId; size?: number | string; color: string; dim?: boolean; dye?: boolean }) {
  const url = sheetUrl(PART_CELL[part], typeof size === 'number' ? size : 40, dye ? color : undefined);
  if (url) return <img src={url} alt="" className={`shrink-0 object-contain ${dim ? 'opacity-40 grayscale' : ''}`} style={{ width: size, height: size }} />;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path d={PART_ART[part]} fill={color} fillRule="evenodd" opacity={dim ? 0.35 : 1} stroke={INK} strokeWidth="0.900" strokeLinejoin="round" />
    </svg>
  );
}
