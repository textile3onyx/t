/** 이벤트의 간판. 그 지역의 배경 그림 위에 이름을 얹는다. */
export function EventBanner({ image, title, line, side }: { image: HTMLImageElement | null; title: string; line: string; side: string }) {
  return (
    <div
      className="relative flex h-[104px] flex-col justify-end overflow-hidden rounded-xl bg-soot-950 bg-cover bg-[center_38%] px-3.5 pb-3 text-left"
      style={image ? { backgroundImage: `linear-gradient(180deg, rgba(8,12,26,0) 20%, rgba(8,12,26,0.92)), url("${image.src}")` } : undefined}
    >
      <span className="absolute top-2.5 right-2.5 rounded-md bg-soot-950/85 px-2 py-1 text-xs leading-none font-bold text-gold">{side}</span>
      <p className="font-display text-[23px] leading-tight font-extrabold text-gold [text-shadow:0_2px_6px_#000]">{title}</p>
      <p className="mt-0.5 text-[13px] leading-snug text-bone [text-shadow:0_1px_4px_#000]">{line}</p>
    </div>
  );
}
