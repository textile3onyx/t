import { USERS, type VirtualUser } from '../data/social';
import { ALL_SKINS, lookKey, parseSkin, SKIN_PARTS, type SkinPart } from '../data/skins';
import { LEADER_ID } from '../data/heroes';
import { stageLabel } from '../data/stages';
import { clamp, mulberry32, pick } from '../lib/math';
import { arenaFoe, arenaUnits } from './encounterBuilder';

export interface UserProfile {
  user: VirtualUser;
  level: number;
  cp: number;
  stage: string;
  /** 주인공이 걸친 외형 */
  look: string;
  deck: { id: string; cell: number; star: number }[];
}

/** 시작한 날부터 흐른 날수만큼 자란 전력(스테이지 환산) */
export function userPower(user: VirtualUser, born: number, now = Date.now()): number {
  return user.power + user.pace * Math.max(0, (now - born) / 86400000);
}

/** 가상 유저의 덱과 외형. 같은 유저는 언제 봐도 같은 진형이고 전력만 날마다 자란다. */
export function userProfile(id: number, born: number, now = Date.now()): UserProfile | null {
  const user = USERS[id];
  if (!user) return null;
  const power = userPower(user, born, now);
  const foe = arenaFoe(90210 + id * 131, id, 1000, power, clamp(power * 32, 300, 3000));
  const rng = mulberry32(7331 + id * 977);
  const grade = clamp(Math.floor(power / 14), 0, 6);
  const wear = (part: SkinPart): string => {
    const fit = ALL_SKINS.filter((s) => {
      const p = parseSkin(s);
      return p?.part === part && p.grade <= grade && p.grade >= grade - 1;
    });
    return fit.length > 0 ? pick(fit, rng) : '';
  };
  const look = lookKey(Object.fromEntries(SKIN_PARTS.map((p) => [p, wear(p)])));
  // 다섯 자리 중 마지막 하나는 그 유저의 분신이 차지한다.
  const deck = foe.heroes.map((h, i) => (i === foe.heroes.length - 1 ? { id: LEADER_ID, cell: h.cell, star: 1 } : { id: h.hero.id, cell: h.cell, star: h.star }));
  return {
    user, look, deck,
    level: Math.round(12 + power * 1.7),
    cp: arenaUnits(foe).cp,
    stage: stageLabel(Math.max(1, Math.round(power))),
  };
}
