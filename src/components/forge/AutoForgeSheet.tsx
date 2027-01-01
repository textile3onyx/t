import { STASH_MAX } from '@/data/equipment';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';
import { Segmented, Toggle } from '../ui/bits';
import { BatchRow, KeepRow } from './BatchPicker';

/** 자동 단조 설정. 개수와 남길 등급은 묶음 단조와 함께 쓴다. */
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
          {auto.on ? '자동 단조 멈추기' : box < 1 ? '도깨비 보따리가 없습니다' : '자동 단조 시작'}
        </Button>
      }
    >
      <div className="oriental-card p-3">
        <p className="mb-2 font-bold">한 번에 단조할 개수</p>
        <BatchRow />
      </div>

      <div className="mt-2 oriental-card p-3">
        <p className="mb-2 font-bold">남길 등급</p>
        <KeepRow />
      </div>

      <div className="mt-2 oriental-card p-3">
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

      {auto.hold === 'store' && (
        <div className="mt-2 flex items-center justify-between gap-2 oriental-card p-3">
          <div>
            <p className="font-bold">보관함이 차면 낮은 등급부터 분해</p>
            <p className="text-[13px] text-bone-mute">{auto.tidy ? `전설 이상은 분해하지 않습니다. 보관함은 ${STASH_MAX}칸입니다` : `보관함 ${STASH_MAX}칸이 차면 단조를 멈춥니다`}</p>
          </div>
          <Toggle on={auto.tidy} onChange={(tidy) => set({ tidy })} label="보관함이 차면 낮은 등급부터 분해" />
        </div>
      )}
    </Sheet>
  );
}
