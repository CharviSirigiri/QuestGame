import { Swords, CheckCircle2, XCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { DIFFICULTY } from '../lib/gameLogic'

export default function QuestCard({ quest }) {
  const navigate = useNavigate()
  const cfg = DIFFICULTY[quest.difficulty] ?? DIFFICULTY.normal
  const pct = Math.round((quest.boss_current_hp / quest.boss_max_hp) * 100)

  const statusBadge = {
    active: null,
    defeated: (
      <span className="flex items-center gap-1 text-[11px] font-hud text-player">
        <CheckCircle2 size={13} /> DEFEATED
      </span>
    ),
    abandoned: (
      <span className="flex items-center gap-1 text-[11px] font-hud text-mist">
        <XCircle size={13} /> RETREATED
      </span>
    ),
  }[quest.status]

  return (
    <div className="group rounded-chunky border border-line bg-ink-soft p-5 flex flex-col gap-4 hover:border-gold/50 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display font-semibold text-paper text-lg leading-snug break-words">{quest.title}</p>
          <p className="font-hud text-[11px] tracking-wide uppercase mt-1" style={{ color: cfg.color }}>
            {cfg.label} · {quest.duration_minutes} min
          </p>
        </div>
        {statusBadge}
      </div>

      <div>
        <div className="h-2 w-full rounded-full bg-ink-softer border border-line overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{ width: `${Math.max(quest.status === 'defeated' ? 0 : pct, 0)}%`, background: 'linear-gradient(90deg, var(--color-boss-dim), var(--color-boss))' }}
          />
        </div>
      </div>

      {quest.status === 'active' && (
        <button
          onClick={() => navigate(`/battle/${quest.id}`)}
          className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-gold text-ink font-display font-semibold text-sm px-4 py-2.5 hover:brightness-105 active:scale-[0.98] transition-all"
        >
          <Swords size={16} /> Enter battle
        </button>
      )}
    </div>
  )
}
