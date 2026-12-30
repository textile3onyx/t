import { getHero, heroName } from '@/data/heroes';
import { useGame } from '@/store/gameStore';

/** 영웅 id를 화면에 쓸 이름으로 바꾼다. 주인공은 플레이어가 정한 닉네임을 쓴다. */
export function useHeroName(): (id: string) => string {
  const nickname = useGame((s) => s.profile.name);
  return (id) => heroName(getHero(id), nickname);
}
