import { fitHeight, sprite, type CellId } from '@/render/spriteAssets';
import { hueTint } from '@/render/sprites';

const urls = new Map<string, string>();

/** 시트에서 오려 낸 그림을 <img>로 쓴다. 시트가 없으면 null이라 부르는 쪽의 아이콘이 대신 보인다. */
export function sheetUrl(cell: CellId, height: number, tint?: string): string | null {
  const src = sprite(cell);
  if (!src) return null;
  const h = Math.round(height * Math.min(3, window.devicePixelRatio || 1));
  const key = `${cell}:${h}:${tint ?? ''}`;
  let url = urls.get(key);
  if (!url) {
    const img = fitHeight(src, h);
    url = (tint ? hueTint(img, tint, 0.85) : img).toDataURL();
    urls.set(key, url);
  }
  return url;
}
