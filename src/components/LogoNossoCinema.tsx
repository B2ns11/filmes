export function SimboloNossoCinema({
  className = "h-9 w-9",
  acento = "var(--accent)",
}: {
  className?: string;
  acento?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <path d="M6 27V13a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v14H6Z" fill="currentColor" />
      <path d="M26 27V13a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v14H26Z" fill="currentColor" />
      <path d="M4 25h40a4 4 0 0 1 4 4v5a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8v-5a4 4 0 0 1 4-4Z" fill="currentColor" />
      <circle cx="24" cy="15" r="2.5" fill={acento} />
    </svg>
  );
}

export default function LogoNossoCinema({
  className = "",
  simboloClassName = "h-8 w-8",
  acento,
}: {
  className?: string;
  simboloClassName?: string;
  acento?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <SimboloNossoCinema className={simboloClassName} acento={acento} />
      <span className="font-display text-[15px] font-semibold tracking-[-0.045em]">
        nosso<span className="ml-1 font-normal opacity-50">cinema</span>
      </span>
    </span>
  );
}
