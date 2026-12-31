import { useCallback, useEffect, useRef, type ButtonHTMLAttributes } from 'react';
import { play, type Sfx } from '@/core/sound';

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const VARIANT: Record<Variant, string> = {
  primary:
    'btn-lantern hover:brightness-110',
  secondary:
    'bg-soot-800 text-bone shadow-[inset_0_0_0_1px_var(--border-wood),inset_0_1px_0_rgba(212,162,76,0.3)] hover:bg-soot-700 disabled:bg-soot-850 disabled:text-bone-mute disabled:shadow-[inset_0_0_0_1px_#1d2747]',
  quiet: 'bg-transparent text-bone-dim hover:bg-soot-800 hover:text-bone disabled:text-soot-600',
  danger: 'bg-[#6d1a22] text-[#ffe3df] shadow-[inset_0_1px_0_rgba(255,200,190,0.2)] hover:bg-[#85222b] disabled:bg-soot-800 disabled:text-bone-mute',
};

const SIZE: Record<Size, string> = {
  sm: 'min-h-9 px-3 text-[13px] rounded-lg',
  md: 'min-h-11 px-4 text-sm rounded-[10px]',
  lg: 'min-h-13 px-5 text-base rounded-xl',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  sfx?: Sfx | null;
}

export function Button({ variant = 'secondary', size = 'md', sfx = 'tap', className = '', onClick, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 font-bold leading-tight transition-[transform,filter,background-color] duration-150 active:translate-y-px active:scale-[0.985] disabled:pointer-events-none ${VARIANT[variant]} ${SIZE[size]} ${className}`}
      onClick={(e) => {
        if (sfx) play(sfx);
        onClick?.(e);
      }}
      {...rest}
    />
  );
}

/** 누르고 있으면 점점 빠르게 반복되는 버튼. 성장·강화처럼 연속으로 누르는 곳에 쓴다. */
export function RepeatButton({ onPress, ...rest }: Omit<ButtonProps, 'onClick'> & { onPress: () => boolean }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const press = useRef(onPress);
  const held = useRef(false);
  useEffect(() => {
    press.current = onPress;
  });
  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => stop, [stop]);
  const start = () => {
    held.current = false;
    let delay = 360;
    const tick = () => {
      held.current = true;
      if (!press.current()) return;
      delay = Math.max(55, delay * 0.8);
      timer.current = setTimeout(tick, delay);
    };
    timer.current = setTimeout(tick, delay);
  };
  return (
    <Button
      {...rest}
      sfx={null}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        // 길게 눌러 이미 반복했다면 손을 뗄 때 한 번 더 사지 않는다.
        if (!held.current) press.current();
        held.current = false;
      }}
    />
  );
}
