import { useEffect, useState } from 'react'

// A boss HP bar that visibly "flinches" (brief flash + shake) whenever hp drops.
// This is the game's signature micro-interaction — the one moment that has to feel alive.
export default function HpBar({ current, max, size = 'md', label = 'BOSS HP' }) {
  const [flash, setFlash] = useState(false)
  const pct = Math.max(0, Math.min(100, (current / max) * 100))

  useEffect(() => {
    setFlash(true)
    const t = setTimeout(() => setFlash(false), 350)
    return () => clearTimeout(t)
  }, [current])

  const height = size === 'lg' ? 'h-6' : 'h-3.5'

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-hud text-[11px] tracking-widest text-mist uppercase">{label}</span>
        <span className="font-hud text-[11px] text-mist tabular-nums">{Math.max(0, Math.round(current))} / {max}</span>
      </div>
      <div
        className={`relative w-full ${height} rounded-full bg-ink-softer border border-line overflow-hidden ${flash ? 'animate-[shake_0.35s_ease-in-out]' : ''}`}
        role="progressbar"
        aria-valuenow={Math.round(current)}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={label}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${flash ? 'brightness-125' : ''}`}
          style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--color-boss-dim), var(--color-boss))' }}
        />
      </div>
    </div>
  )
}
