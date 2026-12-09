export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="lg-bolt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="hsl(var(--primary))" />
          <stop offset=".6" stopColor="hsl(var(--accent))" />
          <stop offset="1" stopColor="hsl(var(--chart-3))" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="hsl(var(--primary) / .15)" stroke="hsl(var(--primary) / .45)" />
      <path d="M27.5 6 12 27h10l-2.5 15L36 20H25.5L27.5 6Z" fill="url(#lg-bolt)" />
    </svg>
  );
}
