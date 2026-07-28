export default function XpBar({ level, xpIntoLevel, xpForNextLevel }) {
  const pct = Math.max(0, Math.min(100, (xpIntoLevel / xpForNextLevel) * 100))
  return (
    <div className="flex items-center gap-3 w-full">
      <div className="flex items-center justify-center w-9 h-9 rounded-full bg-ink-softer border border-line font-hud text-sm font-bold text-gold shrink-0">
        {level}
      </div>
      <div className="flex-1">
        <div className="h-2.5 w-full rounded-full bg-ink-softer border border-line overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-500 ease-out"
            style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--color-player-dim), var(--color-player))' }}
          />
        </div>
      </div>
      <span className="font-hud text-[11px] text-mist tabular-nums shrink-0">{xpIntoLevel}/{xpForNextLevel} XP</span>
    </div>
  )
}
