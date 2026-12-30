import { OFFLINE } from '@/data/stages';
import { formatDuration } from '@/lib/format';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi, type OfflineReward } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon, type CurrencyIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Bar, Num } from '../ui/bits';

export function OfflineSheet() {
  const reward = useUi((s) => s.offline);
  const named = useGame((s) => s.profile.name !== '');
  return reward && named ? <OfflineBody reward={reward} /> : null;
}

function OfflineBody({ reward }: { reward: OfflineReward }) {
  const collect = () => {
    const s = useGame.getState();
    s.collectOffline(reward);
    s.touch();
    useUi.setState({ offline: null });
    play('coin');
  };
  const items: { icon: CurrencyIcon; label: string; value: number }[] = [
    { icon: 'gold', label: '골드', value: reward.gold },
    { icon: 'exp', label: '경험치', value: reward.exp },
    { icon: 'box', label: '단조 상자', value: reward.box },
    { icon: 'ticket', label: '소환권', value: reward.ticket },
    { icon: 'scroll', label: '병법서', value: reward.scroll },
    { icon: 'stone', label: '강화석', value: reward.stone },
  ];
  const max = OFFLINE.maxSeconds;
  return (
    <Sheet title="원정대가 모아 둔 것" onClose={collect} footer={<Button variant="primary" size="lg" className="w-full" sfx={null} onClick={collect}>모두 받기</Button>}>
      <p className="text-sm text-bone-dim">
        자리를 비운 <b className="text-bone">{formatDuration(reward.seconds)}</b> 동안 계속 싸웠습니다.
      </p>
      <Bar className="mt-2 h-2.5" value={reward.seconds / max} color="#ff7a35" label="방치 시간" />
      <p className="mt-1 text-right text-xs text-bone-mute">{reward.seconds >= max ? '보관함이 가득 찼습니다' : `최대 ${max / 3600}시간`}</p>
      <ul className="mt-3 grid grid-cols-3 gap-2">
        {items.filter((i) => i.value > 0).map((i, n) => (
          <li key={i.icon} className="flex animate-pop flex-col items-center gap-1 rounded-xl bg-soot-800 px-1 py-3" style={{ animationDelay: `${n * 50}ms`, animationFillMode: 'backwards' }}>
            <GameIcon name={i.icon} size={32} />
            <span className="text-[15px] font-extrabold"><Num value={i.value} /></span>
            <span className="text-xs text-bone-mute">{i.label}</span>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
