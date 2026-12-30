import type { HeroLook } from '../data/heroes';
import { alpha, darken, lighten } from '../lib/color';

/**
 * 영웅은 발밑이 (0,0), 정수리가 대략 (0,-56)인 좌표계에 벡터로 그린다. 오른쪽을 본다.
 * 몸과 무기를 따로 그려 공격할 때 무기만 회전시킨다.
 */
export const HAND = { x: 12, y: -16 };
const INK = '#130c16';

type Ctx = CanvasRenderingContext2D;

function shape(ctx: Ctx, d: string, fill: string | CanvasGradient, line = 1.7): void {
  const p = new Path2D(d);
  ctx.fillStyle = fill;
  ctx.fill(p);
  if (line > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke(p);
  }
}

function vertical(ctx: Ctx, color: string, top: number, bottom: number): CanvasGradient {
  const g = ctx.createLinearGradient(-6, top, 8, bottom);
  g.addColorStop(0, lighten(color, 0.18));
  g.addColorStop(0.45, color);
  g.addColorStop(1, darken(color, 0.42));
  return g;
}

function circle(ctx: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient, line = 1.7): void {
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

function drawBackHair(ctx: Ctx, look: HeroLook): void {
  const c = darken(look.hair, 0.22);
  if (look.hairStyle === 'long') shape(ctx, 'M-12 -46 Q-21 -30 -16 -10 Q-10 -6 -5 -12 L10 -20 L13 -44 Z', c);
  if (look.hairStyle === 'wild') shape(ctx, 'M-11 -48 Q-22 -38 -18 -26 L-21 -20 L-14 -22 L-13 -15 L-6 -20 L6 -24 L10 -44 Z', c);
  if (look.hairStyle === 'ponytail') shape(ctx, 'M-9 -46 Q-20 -48 -21 -34 Q-22 -22 -15 -14 Q-15 -26 -8 -36 Z', c);
  if (look.hairStyle === 'twin') {
    shape(ctx, 'M-10 -44 Q-20 -42 -19 -28 Q-19 -18 -13 -13 Q-11 -26 -6 -36 Z', c);
    shape(ctx, 'M10 -42 Q18 -38 17 -26 Q16 -18 12 -15 Q10 -26 6 -34 Z', c);
  }
}

function drawCape(ctx: Ctx, look: HeroLook): void {
  if (!look.cape) return;
  if (look.mail === 'mantle') {
    // 전투망토: 어깨를 덮고 뒤로 크게 펼쳐진다.
    shape(ctx, 'M-8 -29 Q-27 -21 -29 -4 L-23 -7 L-20 0 L-14 -5 L-8 1 L-2 -4 L5 1 L9 -4 L14 -1 Q16 -16 9 -28 Z', vertical(ctx, look.cape, -29, 1));
  } else {
    shape(ctx, 'M-7 -28 Q-19 -18 -19 -3 L-13 -5 L-9 -1 L-3 -4 L4 -2 L8 -27 Z', vertical(ctx, look.cape, -28, 0));
  }
  if (look.capeTrim) {
    ctx.strokeStyle = look.capeTrim;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(look.mail === 'mantle' ? 'M-27.500 -6 L-22.500 -9 L-19.500 -2.500 L-14 -7.500 L-8 -1.500 L-2 -6.500 L4 -1.500' : 'M-17.800 -5 L-13 -7.500 L-9 -3.500 L-3 -6.500 L3 -4.500'));
  }
}

/** 갑옷 겉면. 종류마다 결이 다르고, 등급이 오르면 가슴 장식이 화려해진다. */
function drawMail(ctx: Ctx, look: HeroLook): void {
  if (!look.mail || look.robe) return;
  const w = look.bulky ? 2.6 : 0;
  ctx.save();
  ctx.clip(new Path2D(`M${-9 - w} -27 L${9 + w} -27 Q${12 + w} -18 ${9.5 + w} -9 L${-9.5 - w} -9 Q${-12 - w} -18 ${-9 - w} -27 Z`));
  ctx.strokeStyle = alpha(lighten(look.armor, 0.42), 0.75);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  if (look.mail === 'chain') {
    for (let y = -26; y < -9; y += 2.6) for (let x = -13; x < 14; x += 3) {
      const ox = Math.round((y + 26) / 2.6) % 2 === 0 ? 0 : 1.5;
      ctx.moveTo(x + ox + 1.2, y);
      ctx.arc(x + ox, y, 1.2, 0, Math.PI * 2);
    }
  } else if (look.mail === 'scale') {
    for (let y = -25; y < -8; y += 3.4) for (let x = -14; x < 15; x += 4.4) {
      const ox = Math.round((y + 25) / 3.4) % 2 === 0 ? 0 : 2.2;
      ctx.moveTo(x + ox - 2.2, y);
      ctx.quadraticCurveTo(x + ox, y + 4.4, x + ox + 2.2, y);
    }
  } else if (look.mail === 'plate') {
    ctx.moveTo(-14, -19);
    ctx.quadraticCurveTo(0, -14.500, 14, -19);
    ctx.moveTo(-14, -23);
    ctx.quadraticCurveTo(-8, -20, -3, -20.500);
    ctx.moveTo(14, -23);
    ctx.quadraticCurveTo(8, -20, 4, -20.500);
  }
  ctx.stroke();
  ctx.restore();
  const tier = look.armorTier ?? 0;
  if (tier >= 3) shape(ctx, 'M1 -24.500 L4 -21 L1 -16.500 L-2 -21 Z', lighten(look.trim, 0.15), 0.9);
  if (tier >= 4) circle(ctx, 1, -20.8, 1.5, look.glow ?? '#fff2c8', 0.6);
}

/** 등 뒤 장식. 망토보다도 뒤에 그린다. */
function drawBack(ctx: Ctx, look: HeroLook): void {
  switch (look.back) {
    case 'wings': {
      const c = look.metal ?? look.trim;
      shape(ctx, 'M-4 -27 Q-20 -52 -40 -56 Q-35 -47 -38 -43 Q-31 -40 -34 -33 Q-27 -32 -28 -25 Q-18 -22 -5 -20 Z', vertical(ctx, c, -56, -20));
      shape(ctx, 'M3 -28 Q13 -48 28 -52 Q25 -45 28 -40 Q22 -37 23 -31 Q15 -27 6 -22 Z', vertical(ctx, darken(c, 0.18), -52, -22));
      break;
    }
    case 'pack':
      shape(ctx, 'M-21 -30 Q-23 -10 -17 -8 L-6 -9 L-5 -29 Q-14 -34 -21 -30 Z', vertical(ctx, '#7a5638', -32, -8));
      shape(ctx, 'M-23 -35 L-5 -35 L-5 -29 L-23 -29 Z', darken(look.trim, 0.2), 1.3);
      break;
    case 'banner':
      shape(ctx, 'M-15 -8 L-13 -8 L-13 -72 L-15 -72 Z', '#7a5232', 1.2);
      shape(ctx, 'M-15 -71 L-35 -67 L-29 -60 L-35 -53 L-15 -52 Z', vertical(ctx, look.trim, -71, -52));
      break;
    case 'quiver':
      shape(ctx, 'M-20 -38 L-12 -41 L-4 -14 L-11 -12 Z', vertical(ctx, darken(look.armor, 0.2), -40, -12));
      for (const [x, y] of [[-19, -46], [-15, -48], [-12, -45]] as const) shape(ctx, `M${x - 1} ${y + 8} L${x + 1} ${y + 8} L${x + 2} ${y} L${x} ${y - 4} L${x - 2} ${y} Z`, look.trim, 1);
      break;
    default:
  }
}

function drawLegs(ctx: Ctx, look: HeroLook): void {
  const pants = darken(look.armor, 0.35);
  const boot = darken(look.trim, 0.55);
  const w = look.bulky ? 1.6 : 0;
  shape(ctx, `M${-8 - w} -11 L${-1} -11 L${-1.5} -1 L${-8.5 - w} -1 Z`, pants);
  shape(ctx, `M1 -11 L${8 + w} -11 L${8.5 + w} -1 L1.500 -1 Z`, pants);
  shape(ctx, `M${-9.5 - w} -5 L-1 -5 L-0.500 0.500 L${-9.5 - w} 0.500 Z`, boot);
  shape(ctx, `M1.500 -5 L${9 + w} -5 L${11.5 + w} 0.500 L1.500 0.500 Z`, boot);
}

function drawTorso(ctx: Ctx, look: HeroLook): void {
  const w = look.bulky ? 2.6 : 0;
  if (look.robe) {
    shape(ctx, 'M-8 -27 L8 -27 Q11 -14 14 -0.500 Q7 2 0 1 Q-8 2 -14 -0.500 Q-11 -14 -8 -27 Z', vertical(ctx, look.armor, -28, 1));
    shape(ctx, 'M-2.500 -27 L3.500 -27 L5 1 L-3.500 1 Z', darken(look.trim, 0.12), 1.2);
    shape(ctx, 'M-10.500 -15.500 L10.500 -15.500 L11 -12.500 L-11 -12.500 Z', darken(look.trim, 0.45), 1.2);
    return;
  }
  shape(ctx, `M${-9 - w} -27 L${9 + w} -27 Q${12 + w} -18 ${9.5 + w} -9 L${-9.5 - w} -9 Q${-12 - w} -18 ${-9 - w} -27 Z`, vertical(ctx, look.armor, -28, -8));
  // 가슴 장식과 허리띠
  shape(ctx, `M-5 -26.500 L6 -26.500 L3.500 -17 L0.500 -14 L-2.500 -17 Z`, look.trim, 1.2);
  shape(ctx, `M${-10 - w} -12.500 L${10 + w} -12.500 L${9.5 + w} -8.500 L${-9.5 - w} -8.500 Z`, darken(look.trim, 0.5), 1.2);
  circle(ctx, 1, -10.5, 1.7, lighten(look.trim, 0.3), 0.8);
}

function drawShoulders(ctx: Ctx, look: HeroLook): void {
  if (look.robe) {
    shape(ctx, 'M-8 -27 Q-15 -23 -13 -14 L-8 -15 Z', darken(look.armor, 0.12));
    return;
  }
  const r = look.bulky ? 6.4 : 5;
  const x = look.bulky ? 11.5 : 9.5;
  circle(ctx, -x, -24, r, vertical(ctx, look.metal ?? look.trim, -30, -18));
  // 뒤쪽 팔
  shape(ctx, `M${-x - 2} -21 L${-x + 3} -20 L${-x + 2} -12 L${-x - 3} -13 Z`, look.skin, 1.4);
}

function drawHead(ctx: Ctx, look: HeroLook): void {
  const face = ctx.createRadialGradient(3, -42, 2, 0, -38, 15);
  face.addColorStop(0, lighten(look.skin, 0.22));
  face.addColorStop(0.65, look.skin);
  face.addColorStop(1, darken(look.skin, 0.28));
  shape(ctx, 'M-12 -39 Q-12 -51 0.500 -51 Q13 -51 13 -39 Q13 -28 3 -26.500 Q-10 -26 -12 -39 Z', face);
  // 눈
  for (const x of [2.2, 8.6]) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(x, -36.5, 1.7, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(x + 0.6, -37.7, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = darken(look.hair, 0.4);
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.2, -41.6);
  ctx.lineTo(4, -41);
  ctx.moveTo(7.2, -41);
  ctx.lineTo(10.6, -41.7);
  ctx.stroke();
  if (look.beard) {
    shape(ctx, 'M-8 -35 Q-9 -23 2 -19 Q12 -23 12.500 -34 Q9 -30.500 5 -31.500 Q-1 -31 -8 -35 Z', look.beard, 1.4);
  } else {
    ctx.strokeStyle = alpha(darken(look.skin, 0.6), 0.9);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(4, -31);
    ctx.quadraticCurveTo(5.8, -30.2, 7.4, -31.1);
    ctx.stroke();
  }
}

function drawFrontHair(ctx: Ctx, look: HeroLook): void {
  const fill = vertical(ctx, look.hair, -54, -36);
  switch (look.hairStyle) {
    case 'bald':
      return;
    case 'short':
      shape(ctx, 'M-13 -36 Q-16 -54 0 -54.500 Q15 -54 13.500 -41 Q9 -46 3 -45.500 Q-3 -45 -7.500 -41 Q-8.500 -36 -10 -33 Z', fill);
      break;
    case 'spiky':
      shape(ctx, 'M-13 -35 L-17 -44 L-12 -46 L-13 -55 L-5 -52 L-1 -60 L4 -53 L12 -57 L11.500 -49 L16 -45 L12 -41 Q7 -45 2 -45 Q-5 -44.500 -9 -38 Z', fill);
      break;
    case 'bob':
      shape(ctx, 'M-14 -29 Q-18 -54 0 -54.500 Q17 -54 14.500 -30 L11 -32 Q13 -41 9.500 -44.500 Q2 -42 -5 -44 Q-9 -38 -8.500 -28 Z', fill);
      break;
    case 'wild':
      shape(ctx, 'M-13 -33 L-18 -39 L-13.500 -44 L-16 -52 L-7 -52 L-3 -59 L3 -53.500 L11 -56 L11 -49.500 L15.500 -46 L12.500 -40 L9 -45.500 L5.500 -41.500 L1.500 -46 L-3 -41 L-8 -43 L-9 -34 Z', fill);
      break;
    default:
      shape(ctx, 'M-13.500 -31 Q-17 -54 0 -54.500 Q16 -54 14 -37 Q12.500 -44 7 -46.500 Q-1 -40 -8 -42 Q-9.500 -36 -10.500 -30 Z', fill);
  }
}

function drawHeadGear(ctx: Ctx, look: HeroLook): void {
  const metal = look.headMetal ?? look.metal ?? look.trim;
  const trim = look.headTrim ?? look.trim;
  switch (look.head) {
    case 'hornhelm':
      shape(ctx, 'M-11 -50 Q-24 -52 -24 -67 Q-17 -60 -6 -55 Z', vertical(ctx, lighten(trim, 0.25), -67, -48));
      shape(ctx, 'M10 -51 Q23 -53 24 -68 Q16 -61 5 -56 Z', vertical(ctx, lighten(trim, 0.25), -67, -48));
      shape(ctx, 'M-14.500 -34 Q-16 -57 0 -57.500 Q16 -57 14.500 -38 L10 -44.500 L3 -44 L2 -38 L-1 -38 L-2 -44 L-6 -43 L-7 -32 Z', vertical(ctx, metal, -57, -34));
      shape(ctx, 'M-14 -47.500 Q0 -53 14 -48.500 L13.500 -45.500 Q0 -50 -14.200 -44 Z', trim, 1);
      break;
    case 'helm':
      shape(ctx, 'M-14.500 -35 Q-16 -56 0 -56.500 Q16 -56 14.500 -39 L9 -44 L-4 -43.500 L-6 -33 Z', vertical(ctx, metal, -56, -34));
      shape(ctx, 'M-3 -56 Q0 -67 -12 -64 Q-17 -60 -14 -50 Q-9 -58 -3 -56 Z', look.headTrim ?? look.cape ?? look.trim);
      break;
    case 'hood':
      shape(ctx, 'M-15 -26 Q-20 -57 1 -57.500 Q19 -56 14.500 -33 Q14 -46 5 -47 Q-6 -47 -8.500 -26 Z', vertical(ctx, look.headMetal ?? darken(look.armor, 0.08), -57, -26));
      if (look.headTrim) {
        ctx.strokeStyle = look.headTrim;
        ctx.lineWidth = 1.6;
        ctx.stroke(new Path2D('M-9.800 -27 Q-7.500 -45.500 4.500 -45.700 Q12 -44.500 13.200 -34'));
      }
      break;
    case 'crown':
      shape(ctx, 'M-11 -49 L-13 -60 L-6.500 -54.500 L0 -63 L6.500 -54.500 L13 -60 L11.500 -49 Q0 -52 -11 -49 Z', vertical(ctx, metal, -62, -48));
      circle(ctx, 0.5, -53.500, 1.8, look.headTrim ?? '#ff6b8a', 0.8);
      break;
    case 'horns':
      shape(ctx, 'M-9 -49 Q-20 -52 -19 -64 Q-13 -58 -4 -53 Z', vertical(ctx, '#e8d8b8', -64, -48));
      shape(ctx, 'M8 -50 Q19 -53 19 -65 Q12 -59 3 -54 Z', vertical(ctx, '#e8d8b8', -64, -48));
      break;
    case 'witchhat':
      shape(ctx, 'M-11 -49 Q-7 -62 -13 -73 Q3 -70 10 -49 Z', vertical(ctx, look.armor, -72, -48));
      shape(ctx, 'M-22 -45 Q0 -54 22 -46 Q12 -50.500 0 -50.500 Q-12 -50 -22 -45 Z M-22 -45 Q0 -43 22 -46 Q0 -56 -22 -45 Z', darken(look.armor, 0.15));
      shape(ctx, 'M-10.500 -51.500 Q0 -55 10 -51.500 L9 -55 Q0 -58.500 -9.500 -55 Z', look.trim, 1.1);
      break;
    case 'mushroom':
      shape(ctx, 'M-20 -43 Q-19 -65 0 -65 Q20 -65 21 -43 Q10 -48 0 -48 Q-10 -48 -20 -43 Z', vertical(ctx, metal, -65, -43));
      circle(ctx, -8, -55, 3.2, '#fbeed6', 0.9);
      circle(ctx, 4, -59, 2.4, '#fbeed6', 0.9);
      circle(ctx, 12, -51.500, 2.7, '#fbeed6', 0.9);
      break;
    case 'halo':
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.ellipse(0, -61, 12, 3.8, -0.08, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = lighten(look.trim, 0.45);
      ctx.lineWidth = 2.4;
      ctx.stroke();
      break;
    case 'bandana':
      shape(ctx, 'M-13.500 -42 Q0 -48.500 13.800 -43 L13.200 -48 Q0 -54 -13 -47.500 Z', look.trim, 1.3);
      shape(ctx, 'M-12 -45 L-22 -40 L-19 -45 L-23 -49 Z', look.trim, 1.3);
      break;
    case 'antlers':
      ctx.lineCap = 'round';
      for (const pass of [{ w: 4.6, c: INK }, { w: 2.4, c: '#c9a26a' }]) {
        ctx.strokeStyle = pass.c;
        ctx.lineWidth = pass.w;
        ctx.beginPath();
        ctx.moveTo(-7, -51);
        ctx.quadraticCurveTo(-17, -56, -16, -68);
        ctx.moveTo(-14.500, -59);
        ctx.lineTo(-22, -62);
        ctx.moveTo(-15, -57);
        ctx.lineTo(-9, -65);
        ctx.moveTo(7, -51);
        ctx.quadraticCurveTo(17, -56, 16, -68);
        ctx.moveTo(14.500, -59);
        ctx.lineTo(22, -62);
        ctx.moveTo(15, -57);
        ctx.lineTo(9, -65);
        ctx.stroke();
      }
      break;
    case 'mask':
      shape(ctx, 'M-2.500 -40 Q5 -42 13 -40 L12 -33.500 Q8.500 -32.500 6.500 -35 Q3 -32 -1.500 -34 Z', look.trim, 1.2);
      ctx.fillStyle = INK;
      for (const x of [2.2, 8.8]) {
        ctx.beginPath();
        ctx.ellipse(x, -37, 1.5, 1.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'circlet':
      shape(ctx, 'M-13 -45 Q0 -49.500 13.500 -45.500 L13 -48 Q0 -52.500 -12.500 -47.800 Z', look.trim, 1.1);
      circle(ctx, 4.5, -48.5, 2.3, '#4fe0f0', 1);
      break;
    case 'ember':
      shape(ctx, 'M-1 -53 Q-8 -60 -2 -69 Q-1 -63 3 -66 Q9 -60 4.500 -53.500 Z', '#ff8a3d', 1.4);
      shape(ctx, 'M0.500 -54 Q-3 -58 0.500 -63 Q5 -59 3 -54 Z', '#ffe08a', 0);
      break;
    case 'strawhat':
      shape(ctx, 'M-23 -43 Q-8 -58 0 -61 Q9 -58 24 -44 Q1 -50.500 -23 -43 Z', vertical(ctx, '#d9b46a', -61, -43));
      ctx.strokeStyle = alpha('#6b4a1c', 0.7);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -60);
      ctx.lineTo(-11, -48.500);
      ctx.moveTo(0, -60);
      ctx.lineTo(1, -50.500);
      ctx.moveTo(0, -60);
      ctx.lineTo(13, -48.500);
      ctx.stroke();
      break;
    case 'goggles':
      shape(ctx, 'M-13.500 -45 Q0 -50 14 -45.500 L13.500 -49 Q0 -54 -13 -48.500 Z', look.trim, 1.2);
      circle(ctx, 1, -49, 4, '#7fd8e8', 1.5);
      circle(ctx, 9.5, -48.300, 3.7, '#7fd8e8', 1.5);
      break;
    case 'visor':
      shape(ctx, 'M-14.500 -31 Q-18 -57 0 -58 Q17 -57 15 -34 L12 -27 Q2 -23 -9 -26 Z', vertical(ctx, metal, -58, -26));
      shape(ctx, 'M-2 -40 L14.500 -41.500 L14 -36.500 L-1 -35 Z', INK, 0);
      ctx.fillStyle = lighten(trim, 0.35);
      ctx.fillRect(1.500, -39.500, 3.500, 2.600);
      ctx.fillRect(8, -40, 3.500, 2.600);
      shape(ctx, 'M-2.500 -58 L2.500 -58 L1.500 -68 L-6 -64 Z', trim, 1.3);
      break;
    case 'plume':
      shape(ctx, 'M-14 -40 Q-15 -55 0 -55.500 Q15 -55 14 -42 Q0 -47 -14 -40 Z', vertical(ctx, metal, -55, -40));
      shape(ctx, 'M-3 -55 Q-1 -72 -14 -76 Q-24 -74 -21 -62 Q-13 -66 -9 -53 Z', vertical(ctx, look.trim, -76, -53));
      break;
    case 'tophat':
      shape(ctx, 'M-9.500 -50 L-12 -70 Q0 -74 12 -69 L10 -50 Z', vertical(ctx, darken(look.armor, 0.1), -72, -48));
      shape(ctx, 'M-19 -47 Q0 -54 19 -48 Q18 -51.500 10 -52.500 Q0 -55 -10 -52 Q-18 -51 -19 -47 Z', darken(look.armor, 0.25));
      shape(ctx, 'M-10.200 -54 Q0 -57.500 10.200 -54 L10.600 -58.500 Q0 -62 -10.800 -58.500 Z', look.trim, 1.1);
      break;
    default:
  }
}

export function drawHeroBody(ctx: Ctx, look: HeroLook): void {
  ctx.lineJoin = 'round';
  drawBack(ctx, look);
  drawCape(ctx, look);
  drawBackHair(ctx, look);
  if (!look.robe) drawLegs(ctx, look);
  drawShoulders(ctx, look);
  drawTorso(ctx, look);
  drawMail(ctx, look);
  if (!look.robe) circle(ctx, look.bulky ? 11.5 : 9.5, -24, look.bulky ? 5.8 : 4.6, vertical(ctx, look.metal ?? look.trim, -30, -18));
  if ((look.armorTier ?? 0) >= 4) shape(ctx, 'M7 -27.500 Q14 -33 19 -30 Q16 -26 13 -23 Z', lighten(look.trim, 0.1), 1.1);
  drawHead(ctx, look);
  drawFrontHair(ctx, look);
  drawHeadGear(ctx, look);
}

function blade(ctx: Ctx, length: number, width: number, metal: string, guard: string): void {
  shape(ctx, `M${-width} -4 L${-width} ${-length + 5} L0 ${-length} L${width} ${-length + 5} L${width} -4 Z`, vertical(ctx, metal, -length, 0));
  ctx.strokeStyle = alpha('#ffffff', 0.55);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-width * 0.2, -6);
  ctx.lineTo(-width * 0.2, -length + 6);
  ctx.stroke();
  shape(ctx, `M${-width - 4} -5.500 L${width + 4} -5.500 L${width + 3} -2.500 L${-width - 3} -2.500 Z`, guard, 1.2);
  shape(ctx, 'M-1.500 -2.500 L1.500 -2.500 L1.500 5 L-1.500 5 Z', darken(guard, 0.4), 1.2);
}

/** 손 위치가 원점인 무기. 위(-y)를 향해 그린다. */
export function drawHeroWeapon(ctx: Ctx, look: HeroLook): void {
  ctx.lineJoin = 'round';
  const metal = look.bladeMetal ?? look.metal ?? '#d5dbe4';
  const trim = look.bladeTrim ?? look.trim;
  const tier = look.bladeTier ?? 0;
  const wood = look.bladeTrim ? darken(look.bladeTrim, 0.25) : '#7a5232';
  const pole = (top: number, bottom: number) => shape(ctx, `M-1.400 ${top} L1.400 ${top} L1.400 ${bottom} L-1.400 ${bottom} Z`, wood, 1.2);
  if (look.glow) {
    ctx.shadowColor = look.glow;
    ctx.shadowBlur = 5 + tier;
  }
  switch (look.weapon) {
    case 'dagger':
      shape(ctx, 'M-2.600 -4 L-3 -14 L0 -21 L2.600 -13 L2.200 -4 Z', vertical(ctx, metal, -21, 0), 1.4);
      shape(ctx, 'M-5 -5 L5 -5 L4.200 -2.500 L-4.200 -2.500 Z', trim, 1.1);
      shape(ctx, 'M-1.400 -2.500 L1.400 -2.500 L1.400 4.500 L-1.400 4.500 Z', darken(trim, 0.4), 1.1);
      break;
    case 'sword':
      blade(ctx, 30 + tier, 3 + tier * 0.12, metal, trim);
      break;
    case 'greatsword':
      blade(ctx, 38 + tier * 0.8, 4.6 + tier * 0.15, metal, trim);
      break;
    case 'runeblade':
      shape(ctx, 'M-3.500 -5 L-5 -16 L-3 -20 L-5 -29 L0 -40 L5 -29 L3 -20 L5 -16 L3.500 -5 Z', vertical(ctx, metal, -40, 0));
      ctx.strokeStyle = look.glow ?? '#ffffff';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.stroke(new Path2D('M0 -8 L0 -33 M-2 -12 L2 -15 M2 -20 L-2 -23 M-1.800 -29 L1.800 -26'));
      shape(ctx, 'M-9 -8.500 Q0 -3 9 -8.500 L6.500 -2.500 Q0 0 -6.500 -2.500 Z', trim, 1.2);
      shape(ctx, 'M-1.500 -2 L1.500 -2 L1.500 6 L-1.500 6 Z', darken(trim, 0.45), 1.1);
      break;
    case 'spear':
      pole(-26, 14);
      shape(ctx, 'M-4 -26 L-5 -31 L0 -43 L5 -31 L4 -26 Q0 -23.500 -4 -26 Z', vertical(ctx, metal, -43, -24), 1.4);
      shape(ctx, 'M-2.600 -26 L2.600 -26 L2 -22 L-2 -22 Z', trim, 1);
      if (tier >= 2) shape(ctx, 'M1.500 -23 L9 -20 L6.500 -17 L8.500 -13 L1.500 -14 Z', trim, 1);
      break;
    case 'mace':
      pole(-20, 8);
      for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) {
        ctx.save();
        ctx.translate(0, -26);
        ctx.rotate((a * Math.PI) / 4);
        shape(ctx, 'M-2.200 -5.500 L0 -11 L2.200 -5.500 Z', lighten(metal, 0.12), 1);
        ctx.restore();
      }
      circle(ctx, 0, -26, 6.6, vertical(ctx, metal, -33, -19), 1.4);
      circle(ctx, 0, -26, 2.3, look.glow ?? trim, 0.9);
      break;
    case 'katana':
      shape(ctx, 'M-1.500 -4 Q-2.500 -20 -6 -32 Q1.500 -26 1.800 -4 Z', vertical(ctx, '#e6ebf0', -32, 0), 1.3);
      circle(ctx, 0, -3, 2.8, look.trim, 1.1);
      shape(ctx, 'M-1.500 -1 L1.500 -1 L2 7 L-1 7 Z', darken(look.armor, 0.4), 1.1);
      break;
    case 'rapier':
      shape(ctx, 'M-1 -5 L0 -33 L1 -5 Z', metal, 1.2);
      circle(ctx, 0, -3, 3.8, look.trim, 1.2);
      shape(ctx, 'M-1.300 0 L1.300 0 L1.300 5 L-1.300 5 Z', darken(look.trim, 0.5), 1);
      break;
    case 'lance':
      shape(ctx, 'M-3.500 -5 L0 -40 L3.500 -5 Z', vertical(ctx, metal, -40, 0));
      shape(ctx, 'M-5.500 -6 L5.500 -6 L4 -2 L-4 -2 Z', look.trim, 1.2);
      shape(ctx, 'M-1.500 -2 L1.500 -2 L1.500 8 L-1.500 8 Z', wood, 1.1);
      break;
    case 'towershield':
      shape(ctx, 'M-9 -15 Q0 -20 9 -15 L9 4 Q7 14 0 17 Q-7 14 -9 4 Z', vertical(ctx, metal, -18, 16));
      shape(ctx, 'M-5 -11 Q0 -14 5 -11 L5 3 Q3.500 9 0 11 Q-3.500 9 -5 3 Z', darken(metal, 0.28), 1.1);
      circle(ctx, 0, -1, 3.2, look.trim, 1.1);
      break;
    case 'axes':
    case 'woodaxe':
      pole(-24, 8);
      shape(ctx, 'M1 -24 Q12 -28 13 -16 Q12 -9 1 -13 Z', vertical(ctx, metal, -26, -10));
      if (look.weapon === 'axes') shape(ctx, 'M-1 -24 Q-12 -28 -13 -16 Q-12 -9 -1 -13 Z', vertical(ctx, metal, -26, -10));
      break;
    case 'trident':
      pole(-26, 12);
      shape(ctx, 'M-7 -27 L-7 -38 L-4 -31 L-1.500 -31 L0 -43 L1.500 -31 L4 -31 L7 -38 L7 -27 Q0 -22 -7 -27 Z', vertical(ctx, metal, -42, -24));
      break;
    case 'staff':
      pole(-26, 14);
      circle(ctx, 0, -30, 5.2, vertical(ctx, metal, -36, -24));
      circle(ctx, -1.500, -31.500, 1.6, '#ffffff', 0);
      break;
    case 'shovel':
      pole(-14, 14);
      shape(ctx, 'M-6 -15 L6 -15 L5 -27 Q0 -34 -5 -27 Z', vertical(ctx, '#a7adb5', -32, -14));
      break;
    case 'hammer':
      pole(-22, 9);
      shape(ctx, 'M-9 -31 L9 -31 L9 -20 L-9 -20 Z', vertical(ctx, metal, -31, -20));
      break;
    case 'match':
      shape(ctx, 'M-1.300 -20 L1.300 -20 L1.300 7 L-1.300 7 Z', '#e8c999', 1.1);
      shape(ctx, 'M0 -36 Q8 -27 3.500 -20 L-3.500 -20 Q-8 -27 0 -36 Z', '#ff8a3d', 1.3);
      shape(ctx, 'M0 -30 Q3.500 -25 1.500 -21 L-1.500 -21 Q-3.500 -25 0 -30 Z', '#ffe79a', 0);
      break;
    case 'candle':
      shape(ctx, 'M-6 -3 L6 -3 L4 2 L-4 2 Z', look.trim, 1.2);
      shape(ctx, 'M-3 -17 L3 -17 L3 -3 L-3 -3 Z', '#f7efdc', 1.2);
      shape(ctx, 'M0 -29 Q5.500 -22 2.500 -18 L-2.500 -18 Q-5.500 -22 0 -29 Z', '#ffc65a', 1.2);
      break;
    case 'orb':
      circle(ctx, 2, -13, 8.2, vertical(ctx, metal, -21, -4));
      circle(ctx, 2, -13, 4.2, '#2a1440', 0);
      circle(ctx, 0, -16, 1.9, '#ffffff', 0);
      break;
    case 'book':
      shape(ctx, 'M-8 -12 L0 -9 L8 -12 L8 2 L0 5 L-8 2 Z', look.trim);
      break;
    case 'halberd':
      pole(-34, 14);
      shape(ctx, 'M1 -34 Q13 -36 12 -22 Q7 -25 1 -22 Z', vertical(ctx, metal, -36, -20));
      shape(ctx, 'M-1 -31 L-8 -28 L-1 -25 Z', metal, 1.1);
      shape(ctx, 'M-2.500 -33 L0 -44 L2.500 -33 Z', metal, 1.1);
      break;
    case 'harpoon':
      pole(-30, 14);
      shape(ctx, 'M0 -44 L5 -31 L1.500 -33 L1.500 -28 L-1.500 -28 L-1.500 -33 L-5 -31 Z', vertical(ctx, metal, -44, -28));
      ctx.strokeStyle = '#d9c79a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-10, 16, -12, 2, -5, -2);
      ctx.stroke();
      break;
    case 'poker':
      shape(ctx, 'M-1.300 -24 L1.300 -24 L1.300 9 L-1.300 9 Z', '#5b5560', 1.1);
      shape(ctx, 'M-1.600 -23 L-1.600 -35 L4 -31 L7 -34 L8 -28 L1.600 -23 Z', '#ff7a35', 1.2);
      circle(ctx, 0, 9, 2.6, '#5b5560', 1);
      break;
    case 'bomb':
      circle(ctx, 2, -11, 8.4, vertical(ctx, metal, -20, -2));
      shape(ctx, 'M0 -22 L5 -22 L5 -18 L0 -18 Z', look.trim, 1.1);
      ctx.strokeStyle = '#d9c79a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2.500, -22);
      ctx.quadraticCurveTo(4, -29, 9, -28);
      ctx.stroke();
      circle(ctx, 9.500, -28.500, 2.6, '#ffd36a', 0);
      circle(ctx, 9.500, -28.500, 1.2, '#ffffff', 0);
      break;
    case 'daggers':
      shape(ctx, 'M-1.600 -4 L-2.600 -17 L0 -22 L1.600 -4 Z', vertical(ctx, metal, -22, 0), 1.2);
      shape(ctx, 'M-4 -4.500 L4 -4.500 L4 -2.500 L-4 -2.500 Z', look.trim, 1);
      ctx.save();
      ctx.translate(-25, 3);
      ctx.rotate(-1.250);
      shape(ctx, 'M-1.600 -4 L-2.600 -17 L0 -22 L1.600 -4 Z', vertical(ctx, metal, -22, 0), 1.2);
      shape(ctx, 'M-4 -4.500 L4 -4.500 L4 -2.500 L-4 -2.500 Z', look.trim, 1);
      circle(ctx, 0, 1, 2.8, look.skin, 1.2);
      ctx.restore();
      break;
    case 'flail':
      pole(-18, 9);
      ctx.strokeStyle = '#8d8794';
      ctx.lineWidth = 2;
      ctx.setLineDash([2.400, 1.600]);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(3, -29, 11, -25);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        shape(ctx, `M${12 + Math.cos(a - 0.3) * 6} ${-20 + Math.sin(a - 0.3) * 6} L${12 + Math.cos(a) * 11} ${-20 + Math.sin(a) * 11} L${12 + Math.cos(a + 0.3) * 6} ${-20 + Math.sin(a + 0.3) * 6} Z`, lighten(metal, 0.3), 0.9);
      }
      circle(ctx, 12, -20, 6.8, vertical(ctx, metal, -27, -13));
      break;
    case 'scythe':
      pole(-34, 15);
      shape(ctx, 'M-1 -35 Q15 -42 22 -24 Q13 -32 -1 -28 Z', vertical(ctx, '#b9bfca', -40, -24));
      break;
    case 'bucket':
      shape(ctx, 'M-7 -1 L7 -1 L5 12 L-5 12 Z', vertical(ctx, '#8a6240', -1, 12));
      shape(ctx, 'M-7.500 -2 Q0 -5 7.500 -2 Q0 2 -7.500 -2 Z', '#aee6f7', 1.1);
      shape(ctx, 'M-6.500 4 L6.500 4 L6 6.500 L-6 6.500 Z', '#b9bfca', 0.9);
      break;
    case 'fists':
      shape(ctx, 'M-6 -7 Q0 -11 6 -7 L7 3 Q0 7 -6 3 Z', vertical(ctx, metal, -10, 6));
      for (const x of [-3.500, 0, 3.500]) circle(ctx, x, -6.500, 1.6, lighten(metal, 0.4), 0.9);
      break;
  }
  // 손
  if (look.weapon !== 'fists' && look.weapon !== 'towershield') circle(ctx, 0, 1, 3.1, look.skin, 1.3);
  ctx.shadowBlur = 0;
  // 전설 등급부터 자루에 날개 장식과 보석이 붙는다.
  if (tier >= 4 && look.weapon !== 'dagger') {
    shape(ctx, 'M-3 -5 Q-12 -6 -14 -13 Q-8 -11 -3 -8 Z', lighten(trim, 0.12), 1);
    shape(ctx, 'M3 -5 Q12 -6 14 -13 Q8 -11 3 -8 Z', lighten(trim, 0.12), 1);
    circle(ctx, 0, -5, 1.9, look.glow ?? '#fff2c8', 0.8);
  }
}

/** 무기를 쥔 기본 각도(라디안) */
export function weaponRest(look: HeroLook): number {
  switch (look.weapon) {
    case 'towershield':
    case 'fists':
    case 'orb':
    case 'candle':
    case 'bomb':
    case 'bucket':
      return 0;
    case 'halberd':
    case 'scythe':
    case 'staff':
    case 'match':
    case 'spear':
      return 0.12;
    default:
      return 0.5;
  }
}
