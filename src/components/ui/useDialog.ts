import { useEffect, useId, useRef, type RefObject } from 'react';

const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** 열려 있는 창을 쌓아 두고 맨 위의 것만 Esc·Tab에 반응하게 한다. */
const stack: string[] = [];

/** 포커스를 창 안에 가두고, 닫히면 원래 자리로 돌려준다. */
export function useDialog(onClose: () => void, dismissible: boolean): { id: string; panel: RefObject<HTMLDivElement | null> } {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement;
    stack.push(id);
    panel.current?.focus({ preventScroll: true }); // 올라오는 중에 포커스를 주면 틀이 스크롤된다
    const onKey = (e: KeyboardEvent) => {
      if (stack.at(-1) !== id) return;
      if (e.key === 'Escape' && dismissible) close.current();
      if (e.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const final = items.at(-1);
      if (!first || !final) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
        e.preventDefault();
        final.focus();
      } else if (!e.shiftKey && document.activeElement === final) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const at = stack.indexOf(id);
      if (at >= 0) stack.splice(at, 1);
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [dismissible, id]);

  return { id, panel };
}
