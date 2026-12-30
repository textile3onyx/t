import type { MonsterShape } from '../data/monsters';
import { alpha, darken, lighten } from '../lib/color';

type Ctx = CanvasRenderingContext2D;
const INK = '#130c16';

function shape(ctx: Ctx, d: string, fill: string | CanvasGradient, line = 1.8): void {
  const p = new Path2D(d);
  ctx.fillStyle = fill;
  ctx.fill(p);
  if (line > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke(p);
  }
}

function shade(ctx: Ctx, color: string, top: number, bottom: number): CanvasGradient {
  const g = ctx.createLinearGradient(-8, top, 8, bottom);
  g.addColorStop(0, lighten(color, 0.24));
  g.addColorStop(0.5, color);
  g.addColorStop(1, darken(color, 0.45));
  return g;
}

function dot(ctx: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient, line = 0): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

/** 빛나는 눈. 어두운 테두리 안에 강조색을 채운다. */
function eyes(ctx: Ctx, points: [number, number][], r: number, color: string): void {
  for (const [x, y] of points) {
    dot(ctx, x, y, r + 1.2, INK);
    dot(ctx, x, y, r, color);
    dot(ctx, x + r * 0.3, y - r * 0.35, r * 0.38, '#fffdf4');
  }
}

/** 몬스터도 오른쪽을 보는 기준으로 그린다. 적 진영에서는 좌우를 뒤집는다. */
export function drawMonster(ctx: Ctx, kind: MonsterShape, color: string, accent: string): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const dark = darken(color, 0.4);
  switch (kind) {
    case 'slime':
      shape(ctx, 'M-19 -2 Q-22 -20 -8 -27 Q-2 -34 5 -28 Q21 -22 19 -2 Q10 2 0 1 Q-10 2 -19 -2 Z', shade(ctx, color, -32, 2));
      ctx.fillStyle = alpha('#ffffff', 0.28);
      ctx.beginPath();
      ctx.ellipse(-7, -20, 4.500, 3, -0.6, 0, Math.PI * 2);
      ctx.fill();
      eyes(ctx, [[3, -14], [12, -14]], 2.4, accent);
      shape(ctx, 'M3 -8 Q8 -4 13 -8 Q8 -6 3 -8 Z', INK, 1);
      dot(ctx, -11, -8, 2, alpha(accent, 0.7));
      dot(ctx, -4, -5, 1.4, alpha(accent, 0.6));
      break;
    case 'imp':
      shape(ctx, 'M-6 -22 Q-24 -36 -25 -20 L-19 -22 L-18 -14 L-11 -16 Z', dark);
      shape(ctx, 'M-7 -9 L-9 0 L-3 0 L-2 -8 Z M3 -9 L4 0 L10 0 L7 -9 Z', dark);
      shape(ctx, 'M-8 -23 Q0 -26 8 -23 Q11 -13 6 -7 L-6 -7 Q-11 -13 -8 -23 Z', shade(ctx, color, -24, -6));
      shape(ctx, 'M-10 -42 L-15 -52 L-5 -46 Z M10 -43 L16 -53 L5 -46 Z', accent);
      shape(ctx, 'M-13 -33 Q-12 -46 1 -46 Q15 -45 14 -32 Q11 -23 1 -23 Q-11 -23 -13 -33 Z', shade(ctx, color, -46, -22));
      eyes(ctx, [[2, -34], [10, -34]], 2.3, accent);
      shape(ctx, 'M1 -28.500 L12 -28.500 L10 -25.500 L8 -28 L6 -25.500 L4 -28 L2 -26 Z', '#fff4e0', 1);
      shape(ctx, 'M8 -18 L20 -26 L17 -18 L9 -13 Z', color, 1.4);
      break;
    case 'bat':
      shape(ctx, 'M-4 -30 Q-20 -48 -30 -34 Q-24 -34 -24 -26 Q-18 -30 -15 -22 Q-10 -27 -4 -21 Z', dark);
      shape(ctx, 'M5 -30 Q20 -48 31 -35 Q25 -34 25 -27 Q19 -30 16 -22 Q11 -27 5 -21 Z', dark);
      shape(ctx, 'M-9 -36 L-10 -47 L-3 -40 Z M8 -36 L10 -47 L3 -40 Z', color);
      shape(ctx, 'M-11 -28 Q-11 -40 0 -40 Q12 -40 12 -28 Q11 -16 0 -15 Q-11 -16 -11 -28 Z', shade(ctx, color, -40, -15));
      eyes(ctx, [[-1, -29], [7, -29]], 2.3, accent);
      shape(ctx, 'M0 -23 L7 -23 L5.500 -19 L4 -22 L2.500 -19 Z', '#fff4e0', 0.9);
      break;
    case 'wolf':
      shape(ctx, 'M-18 -20 Q-30 -26 -29 -36 Q-22 -32 -14 -27 Z', accent);
      shape(ctx, 'M-15 -12 L-17 0 L-11 0 L-8 -10 Z M4 -11 L3 0 L9 0 L10 -11 Z', dark);
      shape(ctx, 'M-20 -18 Q-19 -29 -4 -28 L10 -30 Q16 -20 9 -9 L-14 -9 Q-20 -11 -20 -18 Z', shade(ctx, color, -30, -8));
      shape(ctx, 'M5 -38 L3 -49 L11 -42 Z M13 -40 L17 -50 L19 -39 Z', color);
      shape(ctx, 'M2 -30 Q3 -42 14 -42 Q20 -40 22 -33 L29 -29 Q28 -24 20 -24 Q8 -20 2 -30 Z', shade(ctx, color, -42, -22));
      shape(ctx, 'M19 -26.500 L28 -27 L25 -23 L23 -26 L21 -23 Z', '#fff4e0', 0.9);
      eyes(ctx, [[15, -34]], 2.2, accent);
      dot(ctx, 28.5, -29, 1.7, INK);
      break;
    case 'skeleton':
      shape(ctx, 'M-6 -10 L-7 0 L-2 0 L-2 -10 Z M2 -10 L3 0 L8 0 L6 -10 Z', color, 1.5);
      shape(ctx, 'M-8 -25 L8 -25 L6 -9 L-6 -9 Z', darken(color, 0.55));
      ctx.strokeStyle = lighten(color, 0.2);
      ctx.lineWidth = 2;
      for (const y of [-22, -18, -14]) {
        ctx.beginPath();
        ctx.moveTo(-6, y);
        ctx.quadraticCurveTo(0, y + 2.500, 6, y);
        ctx.stroke();
      }
      shape(ctx, 'M-12 -38 Q-12 -50 1 -50 Q14 -50 14 -38 Q14 -31 9 -30 L9 -26 L-4 -26 L-5 -30 Q-12 -31 -12 -38 Z', shade(ctx, color, -50, -26));
      dot(ctx, 1, -38, 3.6, INK);
      dot(ctx, 10, -38, 3.3, INK);
      dot(ctx, 1.5, -38, 1.6, accent);
      dot(ctx, 10.5, -38, 1.5, accent);
      shape(ctx, 'M10 -20 L12 -44 L15 -44 L14 -19 Z', '#b9bec7', 1.4);
      shape(ctx, 'M6 -21 L18 -20 L17 -17 L6 -18 Z', accent, 1.2);
      break;
    case 'shroom':
      shape(ctx, 'M-9 -20 Q-12 -4 -8 0 L9 0 Q12 -6 9 -20 Z', shade(ctx, accent, -20, 0));
      shape(ctx, 'M-23 -20 Q-22 -46 0 -46 Q23 -46 24 -20 Q12 -15 0 -15 Q-12 -15 -23 -20 Z', shade(ctx, color, -46, -15));
      dot(ctx, -10, -33, 4, '#f8ead0', 1.1);
      dot(ctx, 5, -38, 3, '#f8ead0', 1.1);
      dot(ctx, 15, -27, 3.4, '#f8ead0', 1.1);
      eyes(ctx, [[2, -9], [8, -9]], 1.8, '#ffb35a');
      break;
    case 'wraith':
      shape(ctx, 'M-14 -30 Q-14 -52 1 -52 Q16 -52 15 -30 Q17 -12 12 -2 L7 -8 L3 0 L-2 -8 L-8 -1 L-9 -9 L-16 -5 Q-13 -16 -14 -30 Z', shade(ctx, color, -52, 0));
      shape(ctx, 'M-7 -34 Q-6 -45 3 -45 Q13 -45 12 -33 Q11 -24 3 -24 Q-6 -25 -7 -34 Z', '#120b1c', 1.2);
      eyes(ctx, [[1, -35], [8, -35]], 2.2, accent);
      shape(ctx, 'M12 -28 Q22 -30 24 -22 L20 -23 L20 -18 L15 -21 L11 -19 Z', color, 1.5);
      break;
    case 'husk':
      shape(ctx, 'M-9 -11 L-11 0 L-2 0 L-2 -11 Z M2 -11 L3 0 L12 0 L9 -11 Z', dark);
      shape(ctx, 'M-13 -30 L13 -30 Q16 -18 11 -9 L-11 -9 Q-16 -18 -13 -30 Z', shade(ctx, color, -30, -8));
      shape(ctx, 'M-3 -28 L4 -28 L2 -13 L-1 -13 Z', darken(color, 0.55), 1.1);
      dot(ctx, -13, -27, 6.5, shade(ctx, color, -34, -20), 1.7);
      dot(ctx, 13, -27, 6.5, shade(ctx, color, -34, -20), 1.7);
      shape(ctx, 'M-10 -33 Q-11 -52 1 -53 Q13 -52 12 -33 Q1 -28 -10 -33 Z', shade(ctx, color, -53, -30));
      shape(ctx, 'M-4 -43 L12 -43 L11 -38 L-3 -38 Z', '#100a16', 1.1);
      dot(ctx, 2, -40.5, 1.7, accent);
      dot(ctx, 8, -40.5, 1.7, accent);
      shape(ctx, 'M0 -53 Q-6 -62 -13 -57 Q-8 -52 -4 -50 Z', accent, 1.3);
      shape(ctx, 'M15 -14 L18 -46 L23 -46 L20 -13 Z', '#a9adb8', 1.5);
      break;
    case 'mimic':
      shape(ctx, 'M-21 -20 L21 -20 L19 0 L-19 0 Z', shade(ctx, color, -20, 0));
      shape(ctx, 'M-22 -24 Q-20 -45 0 -46 Q22 -45 23 -30 L22 -26 Z', shade(ctx, color, -46, -22));
      shape(ctx, 'M-20 -24 L21 -27 L20 -19 L-20 -19 Z', '#2a0e18', 1.2);
      shape(ctx, 'M-17 -24 L-13 -17.500 L-9 -24 L-4 -17 L0 -25 L5 -17 L9 -26 L13 -18 L18 -27 Z', '#fff4e0', 1);
      shape(ctx, 'M2 -19 Q8 -8 20 -9 Q14 -14 12 -20 Z', '#e0486a', 1.3);
      eyes(ctx, [[-2, -34], [10, -34]], 2.8, accent);
      shape(ctx, 'M-4 -14 L4 -14 L4 -6 L-4 -6 Z', accent, 1.3);
      break;
    case 'mirror':
      shape(ctx, 'M-15 -8 L15 -8 L18 0 L-18 0 Z', darken(accent, 0.5));
      shape(ctx, 'M-15 -34 Q-15 -58 0 -58 Q15 -58 15 -34 Q15 -9 0 -8 Q-15 -9 -15 -34 Z', shade(ctx, '#b48a4a', -58, -8));
      shape(ctx, 'M-10.500 -34 Q-10.500 -53 0 -53 Q10.500 -53 10.500 -34 Q10.500 -14 0 -13 Q-10.500 -14 -10.500 -34 Z', shade(ctx, color, -53, -13), 1.3);
      shape(ctx, 'M-6 -46 L2 -51 L-5 -30 L-9 -32 Z', alpha(accent, 0.4), 0);
      eyes(ctx, [[-2, -34], [5, -34]], 2.1, accent);
      break;
    case 'ogre':
      shape(ctx, 'M-12 -11 L-14 0 L-3 0 L-3 -10 Z M3 -11 L4 0 L15 0 L12 -11 Z', dark);
      shape(ctx, 'M-18 -31 Q0 -38 17 -31 Q22 -17 14 -8 Q0 -4 -14 -8 Q-22 -17 -18 -31 Z', shade(ctx, color, -36, -5));
      shape(ctx, 'M-8 -22 Q0 -14 9 -21 Q8 -10 0 -9 Q-7 -10 -8 -22 Z', lighten(color, 0.18), 1);
      shape(ctx, 'M-19 -29 Q-27 -20 -23 -8 L-16 -9 Q-18 -17 -13 -23 Z', color);
      shape(ctx, 'M-8 -51 L-14 -60 L-3 -54 Z M9 -51 L16 -60 L4 -54 Z', '#eadcc0', 1.5);
      shape(ctx, 'M-11 -40 Q-11 -54 1 -54 Q14 -54 14 -40 Q15 -29 2 -28 Q-11 -29 -11 -40 Z', shade(ctx, color, -54, -28));
      eyes(ctx, [[2, -43], [9, -43]], 2, accent);
      shape(ctx, 'M-3 -36 Q5 -30 13 -36 L11 -31 Q4 -28 -2 -32 Z', '#2a0e14', 1.1);
      shape(ctx, 'M-1 -35 L0 -40 L2 -34.500 Z M9 -34.500 L11 -40 L12 -35 Z', '#fff4e0', 0.9);
      shape(ctx, 'M15 -27 Q26 -26 24 -14 L18 -13 Q19 -19 13 -21 Z', color);
      shape(ctx, 'M17 -14 L20 -42 Q24 -52 31 -46 Q34 -38 29 -30 L23 -13 Z', shade(ctx, '#7a5a3c', -48, -12));
      dot(ctx, 26, -43, 1.8, accent, 0.9);
      dot(ctx, 28, -36, 1.8, accent, 0.9);
      break;
    case 'drake':
      shape(ctx, 'M-14 -10 Q-30 -8 -34 -20 Q-26 -18 -16 -20 Z', color);
      shape(ctx, 'M-8 -27 Q-22 -58 -38 -48 Q-30 -44 -31 -34 Q-23 -38 -21 -28 Q-14 -32 -9 -20 Z', shade(ctx, accent, -54, -20));
      shape(ctx, 'M-10 -9 L-13 0 L-4 0 L-2 -9 Z M4 -9 L4 0 L12 0 L10 -10 Z', dark);
      shape(ctx, 'M-17 -17 Q-14 -30 0 -29 Q12 -29 13 -18 Q12 -7 0 -7 Q-14 -7 -17 -17 Z', shade(ctx, color, -30, -6));
      shape(ctx, 'M-4 -9 Q6 -8 10 -18 L14 -26 L8 -28 Q2 -16 -6 -12 Z', lighten(accent, 0.2), 1);
      shape(ctx, 'M4 -24 Q4 -42 14 -46 L20 -34 Q14 -30 13 -20 Z', shade(ctx, color, -46, -20));
      shape(ctx, 'M10 -52 L4 -62 L16 -55 Z M17 -53 L17 -64 L22 -54 Z', accent, 1.5);
      shape(ctx, 'M8 -44 Q9 -55 20 -55 Q26 -53 28 -47 L36 -43 Q36 -37 27 -37 Q12 -34 8 -44 Z', shade(ctx, color, -55, -36));
      shape(ctx, 'M25 -40 L35 -41 L32 -37 L30 -40 L28 -37 Z', '#fff4e0', 0.9);
      eyes(ctx, [[20, -47]], 2.2, '#ffcf5a');
      break;
    case 'treant':
      shape(ctx, 'M-14 -8 Q-24 0 -26 2 L-12 1 L-8 -3 L-4 2 L4 2 L7 -3 L13 1 L27 2 Q22 -2 14 -8 Z', dark);
      shape(ctx, 'M-13 -44 Q-10 -26 -16 -5 L15 -5 Q10 -26 14 -44 Z', shade(ctx, color, -44, -4));
      shape(ctx, 'M-12 -30 Q-26 -30 -28 -42 L-24 -40 L-22 -46 L-19 -38 L-11 -37 Z', color);
      shape(ctx, 'M12 -30 Q26 -28 31 -38 L26 -38 L27 -45 L21 -38 L12 -37 Z', color);
      shape(ctx, 'M-23 -44 Q-28 -58 -14 -60 Q-8 -70 3 -66 Q16 -70 20 -59 Q30 -54 23 -43 Q12 -38 0 -41 Q-14 -37 -23 -44 Z', shade(ctx, accent, -68, -38));
      eyes(ctx, [[-1, -29], [8, -29]], 2.5, '#ffcf5a');
      shape(ctx, 'M-4 -21 Q4 -25 12 -21 Q10 -11 4 -12 Q-3 -12 -4 -21 Z', '#1c1008', 1.2);
      break;
    case 'lich':
      shape(ctx, 'M-14 -30 Q-17 -10 -20 1 L20 1 Q17 -12 14 -30 Z', shade(ctx, darken(color, 0.3), -30, 1));
      shape(ctx, 'M-4 -30 L5 -30 L8 1 L-6 1 Z', accent, 1.2);
      shape(ctx, 'M-11 -40 Q-11 -51 1 -51 Q13 -51 13 -40 Q13 -33 8 -31.500 L8 -28 L-4 -28 L-5 -31.500 Q-11 -33 -11 -40 Z', shade(ctx, '#e8e0cc', -51, -28));
      dot(ctx, 1, -40, 3.3, INK);
      dot(ctx, 9, -40, 3, INK);
      dot(ctx, 1.4, -40, 1.6, '#ff8a4a');
      dot(ctx, 9.4, -40, 1.5, '#ff8a4a');
      shape(ctx, 'M-11 -47 Q-13 -64 1 -72 Q15 -64 13.500 -47 Q1 -52 -11 -47 Z', shade(ctx, color, -72, -46));
      shape(ctx, 'M-0.500 -67 L2.500 -67 L2.500 -62 L6 -62 L6 -59 L2.500 -59 L2.500 -53 L-0.500 -53 L-0.500 -59 L-4 -59 L-4 -62 L-0.500 -62 Z', accent, 1);
      shape(ctx, 'M18 2 L20 -48 L23 -48 L21 2 Z', '#7a5a3c', 1.4);
      dot(ctx, 21.5, -53, 6, shade(ctx, accent, -60, -46), 1.6);
      shape(ctx, 'M12 -27 Q22 -28 23 -20 L18 -18 L12 -20 Z', color, 1.5);
      break;
    case 'golem':
      shape(ctx, 'M-15 -13 L-17 1 L-4 1 L-4 -12 Z M4 -13 L4 1 L18 1 L15 -13 Z', dark);
      shape(ctx, 'M-19 -36 L-9 -42 L12 -42 L20 -35 L17 -12 L-16 -12 Z', shade(ctx, color, -42, -10));
      shape(ctx, 'M-20 -37 L-31 -32 L-33 -12 L-24 -8 L-19 -14 Z', shade(ctx, color, -37, -8));
      shape(ctx, 'M20 -37 L31 -33 L34 -13 L25 -8 L19 -14 Z', shade(ctx, color, -37, -8));
      shape(ctx, 'M-9 -43 L-8 -55 L2 -60 L12 -55 L13 -43 Z', shade(ctx, color, -60, -42));
      shape(ctx, 'M-4 -51 L11 -51 L10 -47 L-3 -47 Z', '#2a1a08', 1.1);
      dot(ctx, 1, -49, 1.7, accent);
      dot(ctx, 7, -49, 1.7, accent);
      shape(ctx, 'M1 -34 L7 -28 L1 -20 L-5 -28 Z', accent, 1.4);
      ctx.strokeStyle = alpha(accent, 0.8);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-14, -30);
      ctx.lineTo(-9, -24);
      ctx.lineTo(-12, -17);
      ctx.moveTo(15, -32);
      ctx.lineTo(11, -26);
      ctx.lineTo(14, -20);
      ctx.moveTo(-28, -26);
      ctx.lineTo(-25, -19);
      ctx.stroke();
      break;
    case 'brazier':
      shape(ctx, 'M-12 -12 L-20 1 L-13 1 L-5 -11 Z M12 -12 L20 1 L13 1 L5 -11 Z', dark);
      shape(ctx, 'M-16 -34 Q-27 -48 -15 -58 Q-14 -50 -8 -53 Q-10 -66 2 -74 Q3 -63 10 -60 Q14 -65 13 -70 Q27 -58 17 -34 Z', shade(ctx, accent, -74, -32));
      shape(ctx, 'M-9 -34 Q-14 -46 -4 -52 Q-2 -46 3 -58 Q12 -48 10 -34 Z', '#ffd87a', 0);
      shape(ctx, 'M-25 -37 L25 -37 Q24 -14 10 -9 L-10 -9 Q-24 -14 -25 -37 Z', shade(ctx, color, -37, -8));
      shape(ctx, 'M-28 -40 L28 -40 L27 -34 L-27 -34 Z', lighten(color, 0.16));
      eyes(ctx, [[-1, -26], [11, -26]], 3, accent);
      shape(ctx, 'M-5 -19 L-1 -15 L3 -19 L7 -15 L11 -19 L15 -15 Q8 -9 -2 -12 Z', '#ffcf6a', 1.1);
      break;
  }
}
