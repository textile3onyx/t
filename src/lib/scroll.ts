/** 가장 가까운 스크롤 영역 안에서만 움직인다. scrollIntoView는 휴대폰 틀까지 밀어 올린다. */
export function scrollWithin(el: HTMLElement, center = false): void {
  const area = el.closest<HTMLElement>('.scroll-y');
  if (!area) return;
  const a = area.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (center) area.scrollTop += r.top + r.height / 2 - (a.top + a.height / 2);
  else if (r.top < a.top) area.scrollTop += r.top - a.top - 8;
  else if (r.bottom > a.bottom) area.scrollTop += r.bottom - a.bottom + 8;
}
