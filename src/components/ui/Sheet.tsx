import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDialog } from './useDialog';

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
  const { id, panel } = useDialog(onClose, dismissible);
  const root = document.getElementById('overlay-root');
  if (!root) return null;
  return createPortal(
    <div className="pointer-events-auto absolute inset-0 isolate flex flex-col justify-end">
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

/** 화면 가운데에 뜨는 축하·알림 창 */
export function Popup({ label, onClose, children, glow = '#ff7a35' }: { label: string; onClose: () => void; children: ReactNode; glow?: string }) {
  const { panel } = useDialog(onClose, true);
  const root = document.getElementById('overlay-root');
  if (!root) return null;
  return createPortal(
    <div className="pointer-events-auto absolute inset-0 isolate grid place-items-center overflow-hidden px-6">
      <div className="absolute inset-0 animate-fade bg-black/75" />
      <span
        className="absolute size-[640px]"
        aria-hidden="true"
        style={{
          background: `repeating-conic-gradient(from 0deg, ${glow}3d 0 8deg, transparent 8deg 24deg)`,
          maskImage: 'radial-gradient(circle, #000 8%, transparent 56%)', WebkitMaskImage: 'radial-gradient(circle, #000 8%, transparent 56%)',
          animation: 'ray 18s linear infinite',
        }}
      />
      <div
        ref={panel} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}
        className="relative w-full max-w-[330px] animate-pop rounded-2xl bg-soot-850 px-5 pt-6 pb-5 text-center shadow-[inset_0_1px_0_rgba(255,236,214,0.18),0_18px_50px_rgba(0,0,0,0.6)] outline-none"
      >
        {children}
      </div>
    </div>,
    root,
  );
}
