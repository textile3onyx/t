import { GRADES } from '@/data/equipment';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';
import { Segmented, Toggle } from '../ui/bits';
import { BatchRow } from './BatchPicker';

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
          {auto.on ? '자동 단조 멈추기' : box < 1 ? '도깨비 보따리가 없습니다' : '이 조건으로 시작'}
        </Button>
      }
    >
      <p className="text-[13px] text-bone-dim">아래 조건에 맞는 장비만 남기고, 나머지는 바로 분해합니다.</p>

      <div className="mt-3 oriental-card p-3">
        <p className="font-bold">남길 장비가 나오면</p>
        <Segmented
          className="mt-2"
          label="남길 장비가 나오면"
          value={auto.hold}
          onChange={(hold) => set({ hold })}
          options={[
            { value: 'store', label: '보관함에 넣기' },
            { value: 'ask', label: '바로 확인' },
          ]}
        />
        <p className="mt-2 text-[13px] text-bone-mute">{auto.hold === 'store' ? '멈추지 않고 계속 단조합니다. 장비는 보관함에서 꺼내 씁니다.' : '단조를 멈추고 비교 창을 띄웁니다. 고르면 이어서 단조합니다.'}</p>
      </div>

      <div className="mt-2 oriental-card p-3">
        <p className="mb-2 font-bold">한 번에 단조할 개수</p>
        <BatchRow />
      </div>

      <div className="mt-2 oriental-card p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold">전투력이 오르면 남기기</p>
            <p className="text-[13px] text-bone-mute">보관함에 있는 장비보다도 좋아야 합니다</p>
          </div>
          <Toggle on={auto.cpOn} onChange={(cpOn) => set({ cpOn })} label="전투력이 오르면 남기기" />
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

      <div className="mt-2 oriental-card p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold">목표 등급 이상이면 남기기</p>
            <p className="text-[13px] text-bone-mute">전투력과 상관없이 남깁니다</p>
          </div>
          <Toggle on={auto.gradeOn} onChange={(gradeOn) => set({ gradeOn })} label="목표 등급 이상이면 남기기" />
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
                style={auto.grade === i + 1 ? { background: g.color, color: '#0c111e' } : { background: '#0b0f1c', color: g.color }}
              >
                {g.name}
              </button>
            ))}
          </div>
        )}
      </div>
      {auto.hold === 'store' && (
        <div className="mt-2 flex items-center justify-between oriental-card p-3">
          <div>
            <p className="font-bold">보관함이 차면 정리하기</p>
            <p className="text-[13px] text-bone-mute">끼워도 강해지지 않는 영웅 이하 장비를 분해합니다</p>
          </div>
          <Toggle on={auto.tidy} onChange={(tidy) => set({ tidy })} label="보관함이 차면 정리하기" />
        </div>
      )}
      {!auto.cpOn && !auto.gradeOn && (
        <p className="mt-3 rounded-lg bg-[#4a1a1c] px-3 py-2 text-[13px] text-[#ffd9d4]">남길 조건이 없어 나오는 장비를 모두 분해합니다.</p>
      )}
    </Sheet>
  );
}
