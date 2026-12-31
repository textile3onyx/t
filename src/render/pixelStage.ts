import { pixelBuffer } from './pixel';

/**
 * 화면 전체를 쓰는 도트 장면(소환진, 등장 컷신)의 공통 틀.
 * 도트 하나를 unit(CSS 픽셀)에 가장 가까운 기기 픽셀 정수배로 잡고, 작은 버퍼에 그린 뒤 한 번에 키운다.
 * frame이 false를 돌려주면 멈춘다. 돌려준 함수를 부르면 바로 멈춘다.
 */
export function runStage(
  canvas: HTMLCanvasElement,
  unit: number,
  frame: (ctx: CanvasRenderingContext2D, w: number, h: number, dt: number) => { x: number; y: number } | false,
): () => void {
  const screen = canvas.getContext('2d', { alpha: false });
  if (!screen) return () => undefined;
  const dpr = window.devicePixelRatio || 1;
  const px = Math.max(1, Math.round(unit * dpr));
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  screen.imageSmoothingEnabled = false;
  const w = Math.max(1, Math.ceil(canvas.width / px));
  const h = Math.max(1, Math.ceil(canvas.height / px));
  const { canvas: small, ctx } = pixelBuffer(w, h);
  let raf = 0;
  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const shake = frame(ctx, w, h, dt);
    if (shake === false) return;
    screen.drawImage(small, 0, 0, w * px, h * px);
    if (shake.x || shake.y) screen.drawImage(small, Math.round(shake.x) * px, Math.round(shake.y) * px, w * px, h * px);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
