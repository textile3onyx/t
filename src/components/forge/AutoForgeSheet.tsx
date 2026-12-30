import { GRADES } from '@/data/equipment';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';
import { Segmented, Toggle } from '../ui/bits';

export function AutoForgeSheet({ onClose }: { onClose: () => void }) {
  const auto = useGame((s) => s.autoForge);
  const box = useGame((s) => s.box);
  const set = useGame((s) => s.setAutoForge);
  return (
    <Sheet
      title="자동 단조 설정"
      onClose={onClose}
      footer={
        <Button
          size="lg"
          variant="primary"
          className="w-full"
          disabled={!auto.on && box < 1}
          onClick={() => {
            set({ on: !auto.on });
            onClose();
          }}
        >
          {auto.on ? '자동 단조 멈추기' : box < 1 ? '단조 상자가 없습니다' : '이 조건으로 시작'}
        </Button>
      }
    >
      <p className="text-[13px] text-bone-dim">조건에 걸린 장비가 나오면 멈추고, 나머지는 바로 분해합니다.</p>

      <div className="mt-3 rounded-xl bg-soot-800 p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold">전투력이 오르면 멈춤</p>
            <p className="text-[13px] text-bone-mute">비교할 슬롯을 고릅니다</p>
          </div>
          <Toggle on={auto.cpOn} onChange={(cpOn) => set({ cpOn })} label="전투력이 오르면 멈춤" />
        </div>
        {auto.cpOn && (
          <Segmented
            className="mt-2"
            label="비교 범위"
            value={auto.scope}
            onChange={(scope) => set({ scope })}
            options={[
              { value: 'slot', label: '선택한 슬롯만' },
              { value: 'all', label: '5개 슬롯 전체' },
            ]}
          />
        )}
      </div>

      <div className="mt-2 rounded-xl bg-soot-800 p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold">목표 등급 이상이면 멈춤</p>
            <p className="text-[13px] text-bone-mute">전투력과 상관없이 확인합니다</p>
          </div>
          <Toggle on={auto.gradeOn} onChange={(gradeOn) => set({ gradeOn })} label="목표 등급 이상이면 멈춤" />
        </div>
        {auto.gradeOn && (
          <div className="mt-2 grid grid-cols-6 gap-1" role="group" aria-label="목표 등급">
            {GRADES.slice(1).map((g, i) => (
              <button
                key={g.name}
                type="button"
                aria-pressed={auto.grade === i + 1}
                onClick={() => set({ grade: i + 1 })}
                className="min-h-10 rounded-lg text-[13px] font-bold"
                style={auto.grade === i + 1 ? { background: g.color, color: '#1a1018' } : { background: '#141017', color: g.color }}
              >
                {g.name}
              </button>
            ))}
          </div>
        )}
      </div>
      {!auto.cpOn && !auto.gradeOn && (
        <p className="mt-3 rounded-lg bg-[#4a1a1c] px-3 py-2 text-[13px] text-[#ffd9d4]">멈춤 조건이 없어 나오는 장비를 모두 분해합니다.</p>
      )}
    </Sheet>
  );
}
