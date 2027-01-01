import { Swords } from 'lucide-react';
import { launchDungeon, launchTower } from '@/engine/launch';
import { adviseTower } from '@/hooks/advise';
import { useGame } from '@/store/gameStore';
import { useUi, type BattleResult } from '@/store/uiStore';
import { ElementName } from '../hero/heroBits';
import { BragButton } from '../ui/BragButton';
import { Button } from '../ui/Button';
import { Confetti } from '../ui/Confetti';
import { Sheet } from '../ui/Sheet';

const LOSE_TIP = { dungeon: '편성에서 기믹에 맞는 직업을 넣고 다시 도전하세요. 열쇠는 그대로입니다.', arena: '결투장덱의 진형과 신물을 바꿔 보세요.', trial: '1번 슬롯 장비와 엽전 단련을 올린 뒤 다시 도전하세요. 도전 횟수 제한은 없습니다.', raid: '', tower: '' } as const;

export function BattleResultSheet() {
  const result = useUi((s) => s.result);
  return result ? <ResultBody result={result} /> : null;
}

function ResultBody({ result }: { result: BattleResult }) {
  const close = () => useUi.setState({ result: null });
  const id = result.dungeon;
  const stage = useGame((s) => (id ? s.dungeons[id] : null));
  const canRetry = stage !== null && stage.keys > 0;
  const floor = useGame((s) => s.tower.best + 1);
  const tower = result.mode === 'tower';
  return (
    <Sheet
      title={result.title}
      onClose={close}
      footer={
        <div className="flex gap-2">
          <Button size="lg" className="flex-1" onClick={close}>확인</Button>
          {tower && (
            <Button size="lg" variant="primary" className="flex-1" onClick={() => { close(); launchTower(); }}>
              <Swords size={17} aria-hidden="true" />{result.won ? `${floor}층 도전` : '다시 도전'}
            </Button>
          )}
          {id && stage && (
            <Button size="lg" variant="primary" className="flex-1" disabled={!canRetry} onClick={() => { close(); launchDungeon(id, stage.best + 1); }}>
              <Swords size={17} aria-hidden="true" />
              {!canRetry ? '열쇠 없음' : result.won ? `${stage.best + 1}단계 도전` : '다시 도전'}
            </Button>
          )}
        </div>
      }
    >
      <p className={`animate-pop py-2 text-center font-display text-4xl font-extrabold ${result.won ? 'text-gold' : 'text-blood'}`}>{result.raid ? `문파 ${result.raid.place}위` : result.won ? '승리' : '패배'}</p>
      {result.raid && result.raid.place < result.raid.before && <p className="-mt-1 text-center text-sm font-bold text-patina">▲ {result.raid.before - result.raid.place}계단 상승</p>}
      {result.raid?.place === 1 && result.raid.before > 1 && <Confetti />}
      {result.lines.length > 0 && (
        <dl className="mt-2 oriental-card px-4">
          {result.lines.map((l) => (
            <div key={l.label} className="flex justify-between border-t border-soot-700 py-2.5 text-[15px] first:border-0">
              <dt className="text-bone-dim">{l.label}</dt>
              <dd className="font-bold">{l.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {result.won && <BragButton line={result.raid ? `토벌전 ${result.raid.place}위 찍었습니다!` : `${result.title} 이겼습니다!`} className="mt-3 w-full" />}
      {!result.won && !tower && <p className="mt-3 text-center text-sm text-bone-dim">{LOSE_TIP[result.mode]}</p>}
      {!result.won && result.weak && (
        <div className="mt-3 text-center">
          <p className="text-sm text-bone-dim">이 층의 약점은 <ElementName id={result.weak} />입니다. 도전 횟수 제한은 없습니다.</p>
          <Button className="mt-2.5 w-full" sfx={null} onClick={adviseTower}>추천 편성 받기</Button>
        </div>
      )}
    </Sheet>
  );
}
