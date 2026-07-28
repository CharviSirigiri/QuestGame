import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Swords, Sparkles, ShieldOff, ChevronDown } from 'lucide-react'
import HpBar from '../components/HpBar'
import Embers from '../components/Embers'
import SceneBackdrop from '../components/SceneBackdrop'
import { useReveal } from '../hooks/useReveal'

function Reveal({ children, className = '' }) {
  const ref = useReveal()
  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  )
}

function LiveDemo() {
  const [hp, setHp] = useState(140)
  const max = 140
  useEffect(() => {
    const t = setInterval(() => setHp((h) => (h <= 10 ? max : h - 12)), 1400)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="rounded-chunky border border-line bg-ink-soft/90 backdrop-blur p-6 w-full max-w-sm mx-auto">
      <div className="flex justify-center mb-5">
        <div className="w-20 h-20 rounded-full flex items-center justify-center border-2" style={{ borderColor: 'var(--color-boss)', background: 'radial-gradient(circle, var(--color-boss-dim), transparent 70%)' }}>
          <span className="text-2xl">👹</span>
        </div>
      </div>
      <HpBar current={hp} max={max} label="'Reply to that email' HP" />
      <p className="text-center font-hud text-3xl font-bold tabular-nums mt-6">18:32</p>
    </div>
  )
}

function Chamber({ eyebrow, title, body, glow, archCount, flip, align = 'left', children }) {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden border-t border-line">
      <SceneBackdrop glow={glow} archCount={archCount} flip={flip} />
      <Embers count={10} />
      <div className={`relative max-w-5xl mx-auto px-5 py-24 w-full grid md:grid-cols-2 gap-12 items-center ${align === 'right' ? 'md:[&>*:first-child]:order-2' : ''}`}>
        <Reveal>
          <p className="font-hud text-xs tracking-widest uppercase mb-4" style={{ color: glow }}>{eyebrow}</p>
          <h2 className="font-display font-bold text-3xl sm:text-4xl leading-[1.1] mb-5">{title}</h2>
          <p className="text-mist text-base leading-relaxed max-w-md">{body}</p>
        </Reveal>
        <Reveal>{children}</Reveal>
      </div>
    </section>
  )
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-ink">
      <header className="absolute top-0 inset-x-0 z-30 max-w-5xl mx-auto px-5 py-6 flex items-center justify-between w-full">
        <span className="flex items-center gap-2 font-display font-semibold text-lg">
          <Swords size={20} className="text-gold" /> Quest
        </span>
        <Link to="/login" className="text-sm font-display text-mist hover:text-paper transition-colors">Sign in</Link>
      </header>

      <section className="relative min-h-screen flex items-center overflow-hidden">
        <SceneBackdrop glow="var(--color-gold)" archCount={6} />
        <Embers count={18} />
        <div className="relative max-w-5xl mx-auto px-5 py-32 w-full text-center flex flex-col items-center">
          <p className="font-hud text-xs tracking-widest text-gold uppercase mb-5">A focus tool for brains that fight timers, not tasks</p>
          <h1 className="font-display font-bold text-4xl sm:text-6xl leading-[1.05] mb-6 max-w-3xl">
            Every dreaded task is a boss.<br />Descend, and fight it.
          </h1>
          <p className="text-mist text-base leading-relaxed mb-9 max-w-md">
            Quest turns starting the thing you're avoiding into something your brain actually wants to do —
            no streak to break, no guilt if you retreat.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-full bg-gold text-ink font-display font-semibold px-6 py-3 hover:brightness-105 active:scale-[0.98] transition-all mb-4"
          >
            <Swords size={18} /> Start your first quest
          </Link>
          <div className="mt-14 w-full max-w-sm">
            <LiveDemo />
          </div>
          <ChevronDown className="mt-14 text-mist animate-bounce" size={22} aria-hidden="true" />
        </div>
      </section>

      <Chamber
        eyebrow="Level 01 — Name the boss"
        title="Type the task you're avoiding. It becomes something you can actually see."
        body="No blank to-do list staring back at you. Set a duration and a difficulty, and the task in your head becomes a boss with a health bar on the screen."
        glow="var(--color-gold)"
        archCount={4}
      >
        <div className="rounded-chunky border border-line bg-ink-soft/90 backdrop-blur p-6">
          <p className="font-hud text-[11px] tracking-widest text-mist uppercase mb-2">What are you avoiding?</p>
          <p className="rounded-xl bg-ink-softer border border-line px-3.5 py-2.5 text-paper mb-4">Reply to that email</p>
          <div className="grid grid-cols-2 gap-3 text-sm font-hud">
            <div className="rounded-xl bg-ink-softer border border-line px-3 py-2.5 text-mist">25 min</div>
            <div className="rounded-xl bg-ink-softer border border-line px-3 py-2.5 text-gold">Normal</div>
          </div>
        </div>
      </Chamber>

      <Chamber
        eyebrow="Level 02 — Break the freeze"
        title="Stuck on where to start? Let AI find the first tiny step."
        body="One tap turns a vague, dreaded task into 3–6 concrete moves — each one small enough that starting takes less willpower than deciding not to."
        glow="var(--color-boss)"
        archCount={5}
        flip
        align="right"
      >
        <div className="rounded-chunky border border-line bg-ink-soft/90 backdrop-blur p-6">
          <div className="flex items-center gap-2 mb-4 text-sm font-display font-medium">
            <Sparkles size={16} className="text-gold" /> Break this into tiny steps
          </div>
          <ul className="space-y-2.5">
            {['Open the email app', 'Re-read their message once', 'Write one sentence back'].map((s, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-mist">
                <span className="font-hud text-[10px] text-gold w-4 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      </Chamber>

      <Chamber
        eyebrow="Level 03 — The fight"
        title="Focus, and watch the boss actually take damage."
        body="Real-time feedback your brain can feel — HP dropping, hits landing every few seconds. Avoidance can't compete with a fight you can see yourself winning."
        glow="var(--color-boss)"
        archCount={6}
      >
        <div className="rounded-chunky border border-line bg-ink-soft/90 backdrop-blur p-6">
          <div className="flex justify-center mb-5">
            <div className="w-16 h-16 rounded-full flex items-center justify-center border-2" style={{ borderColor: 'var(--color-boss)', background: 'radial-gradient(circle, var(--color-boss-dim), transparent 70%)' }}>
              <span className="text-xl">👹</span>
            </div>
          </div>
          <HpBar current={62} max={140} label="Boss HP" />
        </div>
      </Chamber>

      <section className="relative min-h-screen flex items-center overflow-hidden border-t border-line">
        <SceneBackdrop glow="var(--color-gold)" archCount={3} />
        <Embers count={16} />
        <div className="relative max-w-3xl mx-auto px-5 py-24 w-full text-center">
          <Reveal>
            <p className="font-hud text-xs tracking-widest text-gold uppercase mb-4">Level 04 — Win, or retreat with no penalty</p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl leading-[1.1] mb-6">
              Finish the fight and level up. Or step away — nothing resets.
            </h2>
            <p className="text-mist text-base leading-relaxed mb-10 max-w-lg mx-auto">
              Retreating banks the damage already dealt. The boss stays hurt. Come back in an hour or next week —
              there's no streak here to lose.
            </p>
          </Reveal>
          <Reveal className="grid sm:grid-cols-2 gap-6 text-left mb-12">
            <div className="flex gap-4">
              <Sparkles size={20} className="text-gold shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display font-semibold mb-1">AI that breaks the freeze</h3>
                <p className="text-sm text-mist leading-relaxed">Stuck on where to start? One tap turns a vague task into tiny, concrete first moves.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <ShieldOff size={20} className="text-gold shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display font-semibold mb-1">No streaks to punish you</h3>
                <p className="text-sm text-mist leading-relaxed">Miss a day, retreat mid-fight, come back weeks later — Quest never guilts you for it.</p>
              </div>
            </div>
          </Reveal>
          <Reveal>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-gold text-ink font-display font-semibold px-7 py-3.5 hover:brightness-105 active:scale-[0.98] transition-all"
            >
              <Swords size={18} /> Enter the dungeon
            </Link>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-line px-5 py-8 text-center text-xs text-mist font-hud bg-ink">
        Built for brains that need a reason to start, not another list telling them to.
      </footer>
    </div>
  )
}
