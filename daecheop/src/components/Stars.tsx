/** 전공의 별. 채운 별은 금박, 빈 별은 먹선. */
export function Stars({ count, size = 14, stamp = false, max = 3 }: { count: number; size?: number; stamp?: boolean; max?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={max === 1 ? '별' : `별 ${count}개`}>
      {Array.from({ length: max }, (_, i) => i).map((i) => (
        <svg
          key={i}
          width={size}
          height={size}
          viewBox="0 0 20 20"
          className={i < count && stamp ? 'animate-stamp' : ''}
          style={i < count && stamp ? { animationDelay: `${0.35 + i * 0.28}s` } : undefined}
        >
          <path
            d="M10 1.6l2.5 5.4 5.9.7-4.4 4 1.2 5.8L10 14.6 4.8 17.5 6 11.7 1.6 7.7l5.9-.7z"
            fill={i < count ? 'var(--color-gilt)' : 'none'}
            stroke={i < count ? 'var(--color-gilt-bright)' : 'var(--color-ink-500)'}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}
