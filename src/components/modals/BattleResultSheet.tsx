import { Swords } from 'lucide-react';
import { launchDungeon } from '@/engine/launch';
import { useGame } from '@/store/gameStore';
import { useUi, type BattleResult } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';

const LOSE_TIP = { dungeon: '기믹에 맞는 직업을 보스·던전덱에 넣고 다시 도전하세요. 열쇠는 그대로입니다.', arena: '결투장덱의 진형과 유물을 바꿔 보세요.', adventure: '', trial: '1번 슬롯 장비와 골드 단련을 올린 뒤 다시 도전하세요. 도전 횟수 제한은 없습니다.' } as const;

export function BattleResultSheet() {
  const result = useUi((s) => s.result);
  return result ? <ResultBody result={result} /> : null;
}

function ResultBody({ result }: { result: BattleResult }) {
  const close = () => useUi.setState({ result: null });
  const id = result.dungeon;
  const stage = useGame((s) => (id ? s.dungeons[id] : null));
  const canRetry = stage !== null && stage.keys > 0;
  return (
    <Sheet
      title={result.title}
      onClose={close}
      footer={
        <div className="flex gap-2">
          <Button size="lg" className="flex-1" onClick={close}>확인</Button>
          {id && stage && (
            <Button size="lg" variant="primary" className="flex-1" disabled={!canRetry} onClick={() => { close(); launchDungeon(id, stage.best + 1); }}>
              <Swords size={17} aria-hidden="true" />
              {!canRetry ? '열쇠 없음' : result.won ? `${stage.best + 1}단계 도전` : '다시 도전'}
            </Button>
          )}
        </div>
      }
    >
      <p className={`animate-pop py-2 text-center font-display text-4xl font-extrabold ${result.won ? 'text-gold' : 'text-blood'}`}>{result.won ? '승리' : '패배'}</p>
      {result.lines.length > 0 && (
        <dl className="mt-2 rounded-xl bg-soot-800 px-4">
          {result.lines.map((l) => (
            <div key={l.label} className="flex justify-between border-t border-soot-700 py-2.5 text-[15px] first:border-0">
              <dt className="text-bone-dim">{l.label}</dt>
              <dd className="font-bold">{l.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {!result.won && <p className="mt-3 text-center text-sm text-bone-dim">{LOSE_TIP[result.mode]}</p>}
    </Sheet>
  );
}
