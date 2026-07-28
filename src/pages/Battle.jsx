import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Play, Pause, Flag, PartyPopper, Check } from 'lucide-react'
import Navbar from '../components/Navbar'
import HpBar from '../components/HpBar'
import DamagePopup from '../components/DamagePopup'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import { xpForCompletion } from '../lib/gameLogic'

const TICK_SECONDS = 5 // how often a "hit" lands — frequent enough to feel alive, not so often it's noisy

export default function Battle() {
  const { questId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [quest, setQuest] = useState(null)
  const [steps, setSteps] = useState([])
  const [currentHp, setCurrentHp] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [hits, setHits] = useState([])
  const [victory, setVictory] = useState(false)
  const sessionStartRef = useRef(null)
  const lastTickRef = useRef(0)

  useEffect(() => {
    async function load() {
      const [{ data: q }, { data: s }] = await Promise.all([
        supabase.from('quests').select('*').eq('id', questId).single(),
        supabase.from('quest_steps').select('*').eq('quest_id', questId).order('order_index'),
      ])
      setQuest(q)
      setCurrentHp(q?.boss_current_hp ?? 0)
      setSteps(s ?? [])
    }
    load()
  }, [questId])

  const totalSeconds = quest ? quest.duration_minutes * 60 : 0
  const damagePerTick = quest ? quest.boss_max_hp / (totalSeconds / TICK_SECONDS) : 0
  const remaining = Math.max(0, totalSeconds - elapsed)
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0')
  const ss = String(remaining % 60).padStart(2, '0')

  // Main ticking loop
  useEffect(() => {
    if (!running || !quest || victory) return
    const interval = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1
        if (next - lastTickRef.current >= TICK_SECONDS) {
          lastTickRef.current = next
          const amount = Math.round(damagePerTick)
          setCurrentHp((hp) => Math.max(0, hp - amount))
          setHits((h) => [...h.slice(-4), { id: `${Date.now()}-${Math.random()}`, amount }])
        }
        return next
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [running, quest, damagePerTick, victory])

  // Prune old popups
  useEffect(() => {
    if (hits.length === 0) return
    const t = setTimeout(() => setHits((h) => h.slice(1)), 1100)
    return () => clearTimeout(t)
  }, [hits])

  // Boss defeated
  useEffect(() => {
    if (currentHp !== null && currentHp <= 0 && quest && !victory) {
      finishBattle(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentHp])

  const startPause = () => {
    if (!running && sessionStartRef.current === null) sessionStartRef.current = Date.now()
    setRunning((r) => !r)
  }

  async function persistProgress(completed) {
    if (!quest) return
    await supabase.from('quests').update({
      boss_current_hp: Math.max(0, Math.round(currentHp)),
      status: completed ? 'defeated' : quest.status,
      defeated_at: completed ? new Date().toISOString() : null,
    }).eq('id', quest.id)

    await supabase.from('focus_sessions').insert({
      quest_id: quest.id,
      user_id: user.id,
      planned_seconds: totalSeconds,
      actual_seconds: elapsed,
      damage_dealt: Math.round(quest.boss_current_hp - Math.max(0, currentHp)),
      completed,
      ended_at: new Date().toISOString(),
    })

    if (completed) {
      const xpGain = xpForCompletion(quest.duration_minutes, quest.difficulty)
      const { data: profile } = await supabase.from('profiles').select('xp, bosses_defeated').eq('id', user.id).single()
      await supabase.from('profiles').update({
        xp: (profile?.xp ?? 0) + xpGain,
        bosses_defeated: (profile?.bosses_defeated ?? 0) + 1,
      }).eq('id', user.id)
    }
  }

  async function finishBattle(completed) {
    setRunning(false)
    await persistProgress(completed)
    if (completed) {
      setVictory(true)
    } else {
      navigate('/dashboard')
    }
  }

  const toggleStep = async (step) => {
    setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, is_done: !s.is_done } : s)))
    await supabase.from('quest_steps').update({ is_done: !step.is_done }).eq('id', step.id)
  }

  const xpPreview = useMemo(() => (quest ? xpForCompletion(quest.duration_minutes, quest.difficulty) : 0), [quest])

  if (!quest) {
    return (
      <div className="min-h-screen bg-ink">
        <Navbar />
        <p className="text-center text-mist font-hud text-sm mt-16">Loading the battlefield…</p>
      </div>
    )
  }

  if (victory) {
    return (
      <div className="min-h-screen bg-ink flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center px-5 text-center">
          <PartyPopper size={48} className="text-gold mb-4" />
          <h1 className="font-display font-bold text-3xl mb-2">Boss defeated</h1>
          <p className="text-mist mb-1">"{quest.title}" — done.</p>
          <p className="font-hud text-gold text-sm mb-8">+{xpPreview} XP</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="rounded-full bg-gold text-ink font-display font-semibold px-6 py-3 hover:brightness-105 active:scale-[0.98] transition-all"
          >
            Back to quest log
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-ink">
      <Navbar />
      <main className="max-w-2xl mx-auto px-5 py-10">
        <p className="font-hud text-[11px] tracking-widest text-mist uppercase mb-1 text-center">Boss battle</p>
        <h1 className="font-display font-bold text-2xl text-center mb-8">{quest.title}</h1>

        <div className="relative rounded-chunky border border-line bg-ink-soft p-7 mb-6">
          <DamagePopup hits={hits} />
          <div className="flex justify-center mb-6">
            <div
              className={`w-28 h-28 rounded-full flex items-center justify-center border-2 ${running ? 'animate-[pulse-slow_1.6s_ease-in-out_infinite]' : ''}`}
              style={{ borderColor: 'var(--color-boss)', background: 'radial-gradient(circle, var(--color-boss-dim), transparent 70%)' }}
              aria-hidden="true"
            >
              <span className="font-display font-bold text-3xl">👹</span>
            </div>
          </div>
          <HpBar current={currentHp} max={quest.boss_max_hp} size="lg" />

          <div className="text-center mt-8 mb-6">
            <span className="font-hud text-6xl font-bold tabular-nums tracking-tight">{mm}:{ss}</span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={startPause}
              className="flex items-center gap-2 rounded-full bg-gold text-ink font-display font-semibold px-6 py-3 hover:brightness-105 active:scale-[0.98] transition-all"
            >
              {running ? <Pause size={18} /> : <Play size={18} />}
              {running ? 'Pause' : elapsed === 0 ? 'Start fighting' : 'Resume'}
            </button>
            <button
              onClick={() => finishBattle(false)}
              className="flex items-center gap-2 rounded-full border border-line text-mist font-display text-sm px-5 py-3 hover:text-paper hover:border-mist transition-colors"
            >
              <Flag size={16} /> Retreat
            </button>
          </div>
          <p className="text-center text-xs text-mist mt-4">Retreating banks your progress — the boss stays hurt. No penalty, come back anytime.</p>
        </div>

        {steps.length > 0 && (
          <div className="rounded-chunky border border-line bg-ink-soft p-5">
            <p className="font-hud text-[11px] tracking-widest text-mist uppercase mb-3">Tiny steps</p>
            <ul className="space-y-2">
              {steps.map((s) => (
                <li key={s.id}>
                  <button
                    onClick={() => toggleStep(s)}
                    className="flex items-center gap-2.5 text-sm text-left w-full group"
                  >
                    <span className={`flex items-center justify-center w-5 h-5 rounded-md border shrink-0 transition-colors ${s.is_done ? 'bg-player border-player' : 'border-line group-hover:border-mist'}`}>
                      {s.is_done && <Check size={13} className="text-ink" />}
                    </span>
                    <span className={s.is_done ? 'line-through text-mist' : 'text-paper'}>{s.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  )
}
