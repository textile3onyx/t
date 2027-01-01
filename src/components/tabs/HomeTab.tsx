import { useGame } from '@/store/gameStore';
import { RoadMap } from '../RoadMap';
import { ForgeTab } from './ForgeTab';

/** 게임을 켜면 보이는 첫 화면. 장비 단조가 열리기 전에는 해금 여정이 자리를 채운다. */
export function HomeTab() {
  const open = useGame((s) => s.unlocked.includes('forge'));
  return open ? <ForgeTab /> : <RoadMap />;
}
