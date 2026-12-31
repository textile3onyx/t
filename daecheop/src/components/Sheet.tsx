import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** 화면 아래에서 올라오는 한지 한 장. 바깥을 누르거나 Esc로 닫는다. */
export function Sheet({ title, onClose, children, dismissible = true }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  dismissible?: boolean;
}) {
  useEffect(() => {
    if (!dismissible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [dismissible, onClose]);
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center">
      <button
        type="button"
        aria-label="닫기"
        tabIndex={-1}
        className="absolute inset-0 animate-fade bg-black/65"
        onClick={dismissible ? onClose : undefined}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="paper relative flex max-h-[86%] w-full animate-rise flex-col rounded-t-xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-[#b9a882] px-4 py-2.5">
          <h2 className="font-serif text-[17px] font-black tracking-tight text-[#231d15]">{title}</h2>
          {dismissible && (
            <button type="button" onClick={onClose} aria-label="닫기" className="-mr-2 grid size-10 place-items-center text-[#5a4c38]">
              <X size={20} />
            </button>
          )}
        </header>
        <div className="scroll-y min-h-0 flex-1 px-4 py-3 pb-safe">{children}</div>
      </section>
    </div>
  );
}
