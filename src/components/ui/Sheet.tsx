import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** 열려 있는 시트를 쌓아 두고 맨 위의 것만 Esc·Tab에 반응하게 한다. */
const stack: string[] = [];

/** 휴대폰 화면 틀 안에서 열리는 하단 시트. 내용이 길면 본문만 스크롤된다. */
export function Sheet({
  title, onClose, children, footer, dismissible = true,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** false면 바깥을 눌러도 닫히지 않고 닫기 버튼도 없다. 반드시 선택해야 하는 화면에 쓴다. */
  dismissible?: boolean;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement;
    stack.push(id);
    panel.current?.focus();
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

  const root = document.getElementById('overlay-root');
  if (!root) return null;
  return createPortal(
    <div className="pointer-events-auto absolute inset-0 flex flex-col justify-end">
      <div className="absolute inset-0 animate-fade bg-black/65" onClick={dismissible ? onClose : undefined} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        className="relative flex max-h-[88%] animate-sheet flex-col rounded-t-2xl bg-soot-850 shadow-[inset_0_1px_0_rgba(255,236,214,0.16),0_-12px_32px_rgba(0,0,0,0.5)] outline-none"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 pt-3 pr-2 pb-2 pl-4">
          <h2 id={`${id}-title`} className="min-w-0 font-display text-lg leading-snug font-bold">{title}</h2>
          {dismissible ? (
            <button type="button" onClick={onClose} aria-label="닫기" className="grid size-11 shrink-0 place-items-center rounded-full text-bone-dim hover:bg-soot-700 hover:text-bone">
              <X size={20} />
            </button>
          ) : (
            <span className="h-11" />
          )}
        </header>
        <div className="scroll-y min-h-0 flex-1 px-4 pb-4">{children}</div>
        {footer && <footer className="shrink-0 bg-soot-800 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">{footer}</footer>}
      </div>
    </div>,
    root,
  );
}
