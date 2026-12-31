/** Canvas 안의 글자. 도트 글꼴을 원래 크기의 정수배로만 찍고, 외곽선까지 입힌 그림을 돌려쓴다. */
const NATIVE = 12;
const FAMILY = 'Galmuri11';
const EDGE = '#160b14';

export type TextColor = string | readonly string[];

interface Plate {
  img: HTMLCanvasElement;
  w: number;
}

const plates = new Map<string, Plate>();
let asked = false;

/** 글꼴이 도착하면 임시 글꼴로 그려 둔 그림을 버리고 다시 찍는다. */
export function loadPixelFont(): void {
  if (asked || typeof document === 'undefined') return;
  asked = true;
  void document.fonts.load(`${NATIVE}px ${FAMILY}`, '가A1').then(() => plates.clear(), () => undefined);
}

function plate(text: string, s: number, color: TextColor): Plate {
  const key = `${s}|${typeof color === 'string' ? color : color.join()}|${text}`;
  const hit = plates.get(key);
  if (hit) {
    // 최근에 쓴 것을 뒤로 보내 오래된 것부터 버린다.
    plates.delete(key);
    plates.set(key, hit);
    return hit;
  }
  const img = document.createElement('canvas');
  const probe = img.getContext('2d');
  const font = `${NATIVE * s}px ${FAMILY}, monospace`;
  if (!probe) return { img, w: 0 };
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width);
  img.width = w + s * 2;
  img.height = (NATIVE + 3) * s;
  const ctx = img.getContext('2d');
  if (ctx) {
    ctx.font = font;
    ctx.textBaseline = 'alphabetic';
    const base = NATIVE * s;
    ctx.fillStyle = EDGE;
    for (const [x, y] of [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]] as const) ctx.fillText(text, x * s, base + (y - 1) * s);
    if (typeof color === 'string') {
      ctx.fillStyle = color;
      ctx.fillText(text, s, base);
    } else {
      // 위에서 아래로 색이 바뀌는 띠 글자
      const face = document.createElement('canvas');
      face.width = img.width;
      face.height = img.height;
      const f = face.getContext('2d');
      if (f) {
        f.font = font;
        f.textBaseline = 'alphabetic';
        f.fillStyle = '#fff';
        f.fillText(text, s, base);
        f.globalCompositeOperation = 'source-in';
        const rows = NATIVE;
        for (let y = 0; y < rows; y++) {
          f.fillStyle = color[Math.min(color.length - 1, Math.floor((y / rows) * color.length))] ?? '#fff';
          f.globalCompositeOperation = 'source-atop';
          f.fillRect(0, (y + 1) * s, face.width, s);
        }
        ctx.drawImage(face, 0, 0);
      }
    }
  }
  if (plates.size > 320) plates.delete(plates.keys().next().value ?? '');
  const made = { img, w: img.width };
  plates.set(key, made);
  return made;
}

export function textWidth(text: string, s: number, color: TextColor): number {
  return plate(text, s, color).w;
}

/** x는 align 기준점, y는 글자 밑선. 모두 기기 픽셀 */
export function pixelText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, s: number, color: TextColor, align: 'left' | 'center' | 'right' = 'center'): void {
  const p = plate(text, s, color);
  const left = align === 'center' ? x - p.w / 2 : align === 'right' ? x - p.w : x;
  ctx.drawImage(p.img, Math.round(left), Math.round(y) - NATIVE * s);
}
