import type { PartId } from '@/data/equipment';

export type CurrencyIcon = 'gold' | 'dia' | 'box' | 'ticket' | 'stone' | 'scroll' | 'memory' | 'key' | 'exp' | 'coin' | 'haste' | 'guildCoin' | 'pickup' | 'relicTicket' | 'duel' | 'essence' | 'mileage' | 'pickSR' | 'pickSSR' | 'pickUR';

const INK = '#1a1018';

/** 재화 아이콘. 같은 굵기의 어두운 윤곽과 두 톤 채색으로 통일한다. */
export function GameIcon({ name, size = 16, className }: { name: CurrencyIcon; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={`shrink-0 ${className ?? ''}`} aria-hidden="true" strokeLinejoin="round" stroke={INK} strokeWidth="1.4">
      {ART[name]}
    </svg>
  );
}

/** 등급 확정 소환권: 등급 색 봉투에 별 하나 */
const pickArt = (fill: string, edge: string) => (
  <>
    <path d="M2.500 6.500h19v11h-19Z" fill={fill} />
    <path d="m2.500 6.500 9.500 7 9.500-7" fill="none" stroke={edge} strokeWidth="1.300" />
    <path d="m12 8.800 1.500 3 3.300.4-2.400 2.300.6 3.300-3-1.600-3 1.600.6-3.300-2.400-2.300 3.300-.4Z" fill="#fff3cf" strokeWidth="1" />
  </>
);

const ART: Record<CurrencyIcon, React.ReactNode> = {
  gold: (
    <>
      <circle cx="12" cy="12" r="9.500" fill="#d8932a" />
      <circle cx="12" cy="11.200" r="7.600" fill="#f7cf6b" stroke="none" />
      <path d="M12 6.500 15.500 12 12 17 8.500 12Z" fill="#c67f1e" stroke="none" />
    </>
  ),
  dia: (
    <>
      <path d="M6.500 4h11L22 10 12 21.500 2 10Z" fill="#e23c5e" />
      <path d="M6.500 4 9 10h6l2.500-6ZM9 10l3 11.500L15 10Z" fill="#ff8ea3" stroke="none" />
      <path d="M2.800 10h18.400" stroke="#8f1533" strokeWidth="1" />
    </>
  ),
  box: (
    <>
      <path d="M3 9.500 12 5l9 4.500V18l-9 4-9-4Z" fill="#8d5a33" />
      <path d="M3 9.500 12 14v8l-9-4Z" fill="#b67a47" stroke="none" />
      <path d="M3 9.500 12 14l9-4.500M12 14v8" fill="none" />
      <path d="m6.500 7.700 9 4.500v4" fill="none" stroke="#f0c05a" strokeWidth="2" />
    </>
  ),
  ticket: (
    <>
      <path d="M2.500 7h19v3.200a2 2 0 0 0 0 3.600V17h-19v-3.200a2 2 0 0 0 0-3.600Z" fill="#7650b8" />
      <path d="m12 8.300 1.200 2.500 2.700.3-2 1.900.5 2.700-2.400-1.400-2.400 1.400.5-2.700-2-1.900 2.700-.3Z" fill="#f4dc8e" stroke="none" />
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
  coin: (
    <>
      <circle cx="12" cy="12" r="9.500" fill="#8f9aa6" />
      <circle cx="12" cy="11.300" r="7.600" fill="#cfd7de" stroke="none" />
      <path d="M9.500 9h5v5h-5Z" fill="#59636e" stroke="none" />
    </>
  ),
  haste: (
    <>
      <path d="M6 2.500h12v3.200c0 3-2.500 4.500-4 6.300 1.500 1.800 4 3.300 4 6.300v3.200H6v-3.200c0-3 2.500-4.500 4-6.300-1.500-1.800-4-3.300-4-6.300Z" fill="#d9e9ef" />
      <path d="M8 5.500h8c-.300 1.800-2.500 3-4 4.700-1.500-1.700-3.700-2.900-4-4.700Zm0 14c0-2.500 2.500-3.500 4-5 1.500 1.500 4 2.500 4 5Z" fill="#ff8a3d" stroke="none" />
    </>
  ),
  pickup: (
    <>
      <path d="M2.500 7h19v3.200a2 2 0 0 0 0 3.600V17h-19v-3.200a2 2 0 0 0 0-3.600Z" fill="#c23b35" />
      <path d="M12 8c2 2 3.200 3 3.200 5.200a3.200 3.200 0 0 1-6.400 0c0-1.200.7-1.800 1.200-2.600.3.800.7 1.100 1.200 1.100.6-1.200-.2-2.400.8-3.700Z" fill="#ffe0a0" stroke="none" />
    </>
  ),
  relicTicket: (
    <>
      <path d="M2.500 7h19v3.200a2 2 0 0 0 0 3.600V17h-19v-3.200a2 2 0 0 0 0-3.600Z" fill="#2f8a7e" />
      <path d="M8 14.800h8L15 10h-1.400l-.6 1.600L12 9l-1 2.600-.6-1.600H9Z" fill="#c9fff0" stroke="none" />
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
      <path d="M12 2.500 20.500 6v6.200c0 4.700-3.500 7.800-8.500 9.500-5-1.700-8.500-4.800-8.500-9.500V6Z" fill="#3f7fb0" stroke="#10263a" strokeWidth="1.4" />
      <path d="M12 5.300 18 7.800v4.500c0 3.300-2.400 5.600-6 7Z" fill="#7cc0ec" />
      <path d="m12 8 1.300 2.700 2.900.4-2.100 2 .5 2.900-2.600-1.400L9.400 16l.5-2.900-2.100-2 2.900-.4Z" fill="#ffe29a" stroke="#5a3a10" strokeWidth=".8" />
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
  helmet: 'M12 2C6.500 2 3.500 6 3.500 11.500V20l4.500 2v-7.500l-1.500-3h11l-1.500 3V22l4.500-2v-8.500C20.500 6 17.500 2 12 2Zm-1 12h2v7h-2Z',
  armor: 'M7.500 2.500 2.500 6l1.500 6 2.500-.500V21h11v-9.500L20 12l1.500-6-5-3.500C15.500 5 14 6 12 6S8.500 5 7.500 2.500Zm3 7.500h3l-.500 7h-2Z',
  gloves: 'M7 3v6.500L5 8 2.800 10.200 7 15.500V21h10v-5.500l2-4V5.500h-2.500V10h-1V3.500H13V10h-1V2.500H9.500V10h-1V3Z',
  boots: 'M7 2.500h8V13l5.500 3.500c1 .700 1 2 1 4.500H5.500V16L7 13Zm-1.500 16h16v1.500h-16Z',
  relic: 'M6 2h2c0 4 1.500 6.500 4 7.500 2.500-1 4-3.500 4-7.500h2c0 4.500-1.500 7.500-4.500 9.200L17 15l-5 7-5-7 3.500-3.800C7.500 9.500 6 6.500 6 2Zm6 11-2 2.300 2 3 2-3Z',
};

export function PartIcon({ part, size = 26, color, dim }: { part: PartId; size?: number | string; color: string; dim?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path d={PART_ART[part]} fill={color} fillRule="evenodd" opacity={dim ? 0.35 : 1} stroke={INK} strokeWidth="0.900" strokeLinejoin="round" />
    </svg>
  );
}
