// Procedural "receding stone arches" backdrop — stands in for painted game
// art. Each section passes its own accent glow color and arch count so the
// descent reads as moving deeper / to a new chamber, without real illustration.
export default function SceneBackdrop({ glow = 'var(--color-gold)', archCount = 4, flip = false }) {
  const arches = Array.from({ length: archCount }, (_, i) => i)
  return (
    <svg
      viewBox="0 0 800 600"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`glow-${archCount}-${flip}`} cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor={glow} stopOpacity="0.35" />
          <stop offset="55%" stopColor={glow} stopOpacity="0.08" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`fade-${archCount}-${flip}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-ink)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--color-ink)" stopOpacity="1" />
        </linearGradient>
      </defs>

      <rect width="800" height="600" fill="var(--color-ink)" />
      <rect width="800" height="600" fill={`url(#glow-${archCount}-${flip})`} />

      {arches.map((i) => {
        const depth = i / archCount
        const w = 760 - depth * 480
        const h = 520 - depth * 340
        const x = (800 - w) / 2
        const y = 600 - h
        const opacity = 0.9 - depth * 0.55
        return (
          <path
            key={i}
            d={`M ${x} 600 L ${x} ${y + h * 0.35} Q ${x} ${y} ${x + w / 2} ${y} Q ${x + w} ${y} ${x + w} ${y + h * 0.35} L ${x + w} 600`}
            fill="none"
            stroke="var(--color-line)"
            strokeWidth={flip ? 10 - depth * 6 : 14 - depth * 8}
            opacity={opacity}
          />
        )
      })}

      <rect width="800" height="600" fill={`url(#fade-${archCount}-${flip})`} />
    </svg>
  )
}
