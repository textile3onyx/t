/**
 * 대첩전기의 전장을 봇으로 끝까지 돌려 본다. `npx jiti tools/daecheop-sim.ts [전장 id] [-v]`
 * 지도와 배치가 어긋난 곳(막힌 칸에 선 부대, 겹친 자리)도 함께 찾는다.
 */
import { BATTLES } from '../daecheop/src/data/campaign';
import { CLASSES } from '../daecheop/src/data/classes';
import { BLOCK, GLYPH, TERRAIN } from '../daecheop/src/data/terrain';
import type { BattleDef, Placement } from '../daecheop/src/data/types';
import { unitKind } from '../daecheop/src/data/units';
import { autoplay, botTurn, enemyStep } from '../daecheop/src/engine/ai';
import { begin, createBattle, endAllyPhase, endEnemyPhase, living } from '../daecheop/src/engine/battle';
import type { Battle } from '../daecheop/src/engine/types';

const args = process.argv.slice(2);
const verbose = args.includes('-v');
const only = args.find((a) => !a.startsWith('-'));

function lint(def: BattleDef): string[] {
  const out: string[] = [];
  const w = def.map[0]!.length;
  const seen = new Map<string, string>();
  const put = (p: Placement, label: string, clash: boolean) => {
    const row = def.map[p.y];
    const ch = row?.[p.x];
    if (!ch) return out.push(`${label} ${p.kind} (${p.x},${p.y}) 지도 밖`);
    const t = GLYPH[ch]!;
    const gait = CLASSES[unitKind(p.kind).cls].gait;
    if (TERRAIN[t].cost[gait] >= BLOCK) out.push(`${label} ${p.kind} (${p.x},${p.y}) ${TERRAIN[t].name}에는 설 수 없다`);
    const key = `${p.x},${p.y}`;
    if (clash && seen.has(key)) out.push(`${label} ${p.kind} (${p.x},${p.y}) ${seen.get(key)}와 겹친다`);
    if (clash) seen.set(key, p.kind);
    return 0;
  };
  for (const row of def.map) if (row.length !== w) out.push(`줄 길이 ${row.length} ≠ ${w}`);
  def.allies.forEach((p) => put(p, '아군', true));
  def.enemies.forEach((p) => put(p, '적군', true));
  for (const e of def.script) for (const s of e.steps) if ('spawn' in s) s.spawn.forEach((p) => put(p, '증원', false));
  if (def.stratagem?.kind === 'ambush') def.stratagem.units.forEach((p) => put(p, '복병', false));
  return out;
}

const plain = args.includes('-p');

/** 지금의 판. `-p`를 주면 색 대신 아군 앞에 +, 적 앞에 -를 붙인다. */
function draw(b: Battle): string {
  const rows: string[] = [];
  for (let y = 0; y < b.h; y++) {
    let row = '';
    for (let x = 0; x < b.w; x++) {
      const u = b.units.find((o) => o.alive && o.x === x && o.y === y);
      const t = b.tiles[y * b.w + x]!;
      const ground = Object.entries(GLYPH).find(([, id]) => id === t)?.[0] ?? '?';
      if (!u) row += plain ? ` ${ground === '.' ? '·' : ground}    ` : `${ground === '.' ? '·' : ground} `;
      else {
        const mark = u.hero ? (u.side === 'ally' ? '★' : '☆') : CLASSES[u.cls].name[0]!;
        if (plain) row += `${u.side === 'ally' ? '+' : '-'}${mark}${String(u.hp).padStart(2)} `;
        else row += `${u.side === 'ally' ? '\x1b[36m' : '\x1b[31m'}${mark}\x1b[0m `;
      }
    }
    rows.push(row);
  }
  return rows.join('\n');
}

let bad = 0;
for (const def of BATTLES) {
  if (only && def.id !== only) continue;
  const problems = lint(def);
  for (const p of problems) console.log(`  ✗ ${def.id}: ${p}`);
  bad += problems.length;
  const b = createBattle(def);
  begin(b);
  if (verbose) {
    while (!b.result && b.turn <= 40) {
      console.log(`\n── ${def.title} ${b.turn}차례 (격파 ${b.kills} 손실 ${b.losses} 탈출 ${b.escaped} 교전 ${b.lure})\n${draw(b)}`);
      botTurn(b);
      if (b.result) break;
      endAllyPhase(b);
      while (!b.result && enemyStep(b)) { /* 적 */ }
      if (b.result) break;
      endEnemyPhase(b);
    }
    console.log(draw(b));
  } else autoplay(b);
  const hp = (side: 'ally' | 'enemy') => living(b, side).reduce((n, u) => n + u.hp, 0);
  console.log(
    `${def.id.padEnd(10)} ${(b.result ?? 'timeout').padEnd(7)} ${String(b.turn).padStart(2)}차례  손실 ${b.losses}  격파 ${b.kills}  탈출 ${b.escaped}`
    + `  남은 병력 ${hp('ally')}:${hp('enemy')}  ${b.reason}`,
  );
}
if (bad) process.exitCode = 1;
