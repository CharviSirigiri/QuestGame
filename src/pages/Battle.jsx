import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Play, Pause, Flag, PartyPopper, Check } from 'lucide-react'
import Navbar from '../components/Navbar'
import HpBar from '../components/HpBar'
import DamagePopup from '../components/DamagePopup'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import { getActivePerks, hasPerk } from '../lib/perks'
import { rollLootDrop } from '../lib/loot'
import {
  buildBattleResult,
  commitBattleFocusStreak,
  createBattleMetrics,
  advanceBattleFocusStreak,
  recordBattleHit,
} from '../lib/battleResults'
import { xpForCompletion, getBossPhase, resolveBattleHit, getBossPhaseTransition } from '../lib/gameLogic'
import {
  clearBattleSnapshot,
  getBattleStorageKey,
  getIdleEnrageState,
  loadBattleSnapshot,
  rehydrateBattleSnapshot,
  saveBattleSnapshot,
} from '../lib/battleSession'

const TICK_SECONDS = 5 // how often a "hit" lands - frequent enough to feel alive, not so often it's noisy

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
  const [battleResult, setBattleResult] = useState(null)
  const [phase, setPhase] = useState(1)
  const [phaseEvents, setPhaseEvents] = useState([])
  const [pauseStartedAt, setPauseStartedAt] = useState(null)
  const [pauseHpFloor, setPauseHpFloor] = useState(null)
  const [idlePausing, setIdlePausing] = useState(false)
  const [idlePausedSeconds, setIdlePausedSeconds] = useState(0)
  const sessionStartRef = useRef(null)
  const lastTickRef = useRef(0)
  const phaseRef = useRef(1)
  const battleMetricsRef = useRef(createBattleMetrics())
  const battleKey = useMemo(() => {
    if (!user?.id || !questId) return null
    return getBattleStorageKey({ userId: user.id, questId })
  }, [user?.id, questId])

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    async function load() {
      const [{ data: q }, { data: s }] = await Promise.all([
        supabase.from('quests').select('*').eq('id', questId).single(),
        supabase.from('quest_steps').select('*').eq('quest_id', questId).order('order_index'),
      ])
      setQuest(q)
      setSteps(s ?? [])

      const baseHp = q?.boss_current_hp ?? 0
      const basePhase = getBossPhase(baseHp, q?.boss_max_hp ?? 1)
      const snapshot = battleKey ? rehydrateBattleSnapshot(loadBattleSnapshot(battleKey), q?.boss_max_hp ?? 1) : null

      if (snapshot && snapshot.questId === questId && snapshot.userId === user?.id) {
        const restoredHp = typeof snapshot.currentHp === 'number' ? snapshot.currentHp : baseHp
        const restoredElapsed = typeof snapshot.elapsed === 'number' ? snapshot.elapsed : 0
        const restoredRunning = Boolean(snapshot.running)
        const restoredPhase = getBossPhase(restoredHp, q?.boss_max_hp ?? 1)
        const restoredPauseStartedAt = snapshot.pauseStartedAt ?? null
        const restoredPauseHpFloor = snapshot.pauseHpFloor ?? null
        const restoredPauseSeconds = snapshot.idlePausedSeconds ?? 0
        setCurrentHp(restoredHp)
        setElapsed(restoredElapsed)
        setRunning(restoredRunning)
        setPhase(restoredPhase)
        phaseRef.current = restoredPhase
        setPauseStartedAt(restoredPauseStartedAt)
        setPauseHpFloor(restoredPauseHpFloor)
        setIdlePausing(Boolean(snapshot.idleEnrageActive))
        setIdlePausedSeconds(restoredPauseSeconds)
        sessionStartRef.current = snapshot.sessionStartAt ?? null
        lastTickRef.current = snapshot.lastTickAt ?? 0
        battleMetricsRef.current = snapshot.battleMetrics ?? createBattleMetrics()
        setPhaseEvents(snapshot.phaseEvents ?? [])
      } else {
        setCurrentHp(baseHp)
        setElapsed(0)
        setRunning(false)
        setPhase(basePhase)
        phaseRef.current = basePhase
        setPauseStartedAt(null)
        setPauseHpFloor(null)
        setIdlePausing(false)
        setIdlePausedSeconds(0)
        sessionStartRef.current = null
        lastTickRef.current = 0
        battleMetricsRef.current = createBattleMetrics()
        setPhaseEvents([])
      }

      setBattleResult(null)
    }

    load()
  }, [battleKey, questId, user?.id])

  const totalSeconds = quest ? quest.duration_minutes * 60 : 0
  const damagePerTick = quest ? quest.boss_max_hp / (totalSeconds / TICK_SECONDS) : 0
  const remaining = Math.max(0, totalSeconds - elapsed)
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0')
  const ss = String(remaining % 60).padStart(2, '0')

  useEffect(() => {
    if (!battleKey || !quest) return
    saveBattleSnapshot(battleKey, {
      questId: quest.id,
      userId: user?.id,
      currentHp: currentHp ?? 0,
      elapsed,
      running,
      phase,
      pauseStartedAt,
      pauseHpFloor,
      lastTickAt: lastTickRef.current,
      sessionStartAt: sessionStartRef.current,
      phaseEvents: phaseEvents.slice(-5),
      battleMetrics: battleMetricsRef.current,
    })
  }, [battleKey, currentHp, elapsed, running, phase, pauseStartedAt, pauseHpFloor, phaseEvents, quest, user?.id])

  useEffect(() => {
    if (!quest || victory) return
    const interval = setInterval(() => {
      setElapsed((prev) => {
        if (running) {
          const nextElapsed = prev + 1
          advanceBattleFocusStreak(battleMetricsRef.current, 1)
          if (nextElapsed - lastTickRef.current >= TICK_SECONDS) {
            lastTickRef.current = nextElapsed
            setCurrentHp((hp) => {
              const result = resolveBattleHit({
                currentHp: hp ?? 0,
                maxHp: quest.boss_max_hp,
                baseDamage: damagePerTick,
              })

              if (result.phaseChanged && result.phaseTransition) {
                phaseRef.current = result.phase
                setPhase(result.phase)
                setPhaseEvents((events) => [...events.slice(-4), result.phaseTransition])
              }

              recordBattleHit(battleMetricsRef.current, { crit: result.crit })
              setHits((h) => [
                ...h.slice(-4),
                { id: `${Date.now()}-${Math.random()}`, amount: result.damage, crit: result.crit },
              ])

              return result.nextHp
            })
          }
          return nextElapsed
        }

        if (pauseStartedAt !== null) {
          const idle = getIdleEnrageState({
            currentHp: currentHp ?? 0,
            maxHp: quest.boss_max_hp,
            pauseStartedAt,
            pauseHpFloor: pauseHpFloor ?? currentHp ?? 0,
          })

          if (idle.pausedSeconds !== idlePausedSeconds) {
            setIdlePausedSeconds(idle.pausedSeconds)
          }
          setIdlePausing(idle.enrageActive)
          if (idle.currentHp !== currentHp) {
            const nextPhase = getBossPhase(idle.currentHp, quest.boss_max_hp)
            const prevPhase = phaseRef.current
            setCurrentHp(idle.currentHp)
            if (nextPhase !== prevPhase) {
              const transition = getBossPhaseTransition(currentHp ?? 0, idle.currentHp, quest.boss_max_hp)
              if (transition) {
                phaseRef.current = transition.to
                setPhase(transition.to)
                setPhaseEvents((events) => [...events.slice(-4), transition])
              }
            }
          }
        }

        return prev
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [running, quest, damagePerTick, victory, pauseStartedAt, pauseHpFloor, currentHp, idlePausedSeconds])

  useEffect(() => {
    if (!running || sessionStartRef.current !== null || !quest) return
    sessionStartRef.current = Date.now()
  }, [running, quest])

  useEffect(() => {
    if (hits.length === 0) return
    const t = setTimeout(() => setHits((h) => h.slice(1)), 1100)
    return () => clearTimeout(t)
  }, [hits])

  useEffect(() => {
    if (currentHp !== null && currentHp <= 0 && quest && !victory) {
      finishBattle(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentHp])

  const startPause = () => {
    if (running) {
      commitBattleFocusStreak(battleMetricsRef.current)
      setRunning(false)
      setPauseStartedAt(Date.now())
      setPauseHpFloor(currentHp ?? 0)
      setIdlePausing(false)
      setIdlePausedSeconds(0)
      return
    }

    setRunning(true)
    setPauseStartedAt(null)
    setPauseHpFloor(null)
    setIdlePausing(false)
    setIdlePausedSeconds(0)
  }

  async function persistProgress(completed) {
    if (!quest) return { xpEarned: 0, lootDrop: null }
    const endedAt = new Date().toISOString()
    await supabase.from('quests').update({
      boss_current_hp: Math.max(0, Math.round(currentHp)),
      status: completed ? 'defeated' : quest.status,
      defeated_at: completed ? endedAt : null,
    }).eq('id', quest.id)

    await supabase.from('focus_sessions').insert({
      quest_id: quest.id,
      user_id: user.id,
      planned_seconds: totalSeconds,
      actual_seconds: elapsed,
      damage_dealt: Math.round(quest.boss_current_hp - Math.max(0, currentHp)),
      completed,
      ended_at: endedAt,
    })

    let xpEarned = 0
    let lootDrop = null

    if (completed) {
      xpEarned = xpForCompletion(quest.duration_minutes, quest.difficulty)
      const { data: profile } = await supabase.from('profiles').select('xp, bosses_defeated').eq('id', user.id).single()
      await supabase.from('profiles').update({
        xp: (profile?.xp ?? 0) + xpEarned,
        bosses_defeated: (profile?.bosses_defeated ?? 0) + 1,
      }).eq('id', user.id)

      const activePerks = await getActivePerks(supabase, user.id).catch(() => [])
      const hasLootLuck = hasPerk(activePerks, 'loot_luck')
      lootDrop = rollLootDrop({ hasLootLuck })

      if (lootDrop) {
        await supabase.from('inventory').insert({
          user_id: user.id,
          quest_id: quest.id,
          item_id: lootDrop.item_id,
          item_title: lootDrop.title,
          item_description: lootDrop.description,
          item_theme_key: lootDrop.theme_key,
          drop_chance: lootDrop.dropChance,
          dropped_at: lootDrop.droppedAt,
        })
      }
    }

    return { xpEarned, lootDrop }
  }

  async function finishBattle(completed) {
    commitBattleFocusStreak(battleMetricsRef.current)
    setRunning(false)
    setPauseStartedAt(null)
    setPauseHpFloor(null)
    setIdlePausing(false)
    setIdlePausedSeconds(0)
    if (battleKey) clearBattleSnapshot(battleKey)

    const progress = await persistProgress(completed)
    const result = buildBattleResult({
      quest,
      completed,
      currentHp,
      elapsedSeconds: elapsed,
      totalSeconds,
      xpEarned: progress.xpEarned,
      lootDrop: progress.lootDrop,
      metrics: battleMetricsRef.current,
    })

    setBattleResult(result)
    if (completed) {
      setVictory(true)
    } else {
      navigate('/dashboard')
    }
    return result
  }

  const toggleStep = async (step) => {
    setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, is_done: !s.is_done } : s)))
    await supabase.from('quest_steps').update({ is_done: !step.is_done }).eq('id', step.id)
  }

  const xpPreview = useMemo(() => (quest ? xpForCompletion(quest.duration_minutes, quest.difficulty) : 0), [quest])
  const latestPhaseEvent = phaseEvents[phaseEvents.length - 1]
  const victoryXp = battleResult?.awards?.xpEarned ?? xpPreview

  if (!quest) {
    return (
      <div className="min-h-screen bg-ink">
        <Navbar />
        <p className="text-center text-mist font-hud text-sm mt-16">Loading the battlefield...</p>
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
          <p className="text-mist mb-1">"{quest.title}" - done.</p>
          <p className="font-hud text-gold text-sm mb-8">+{victoryXp} XP</p>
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
          <div className="mt-3 text-center space-y-1">
            <p className="font-hud text-[11px] uppercase tracking-[0.3em] text-mist">Phase {phase}/3</p>
            {latestPhaseEvent && (
              <p className="font-hud text-[11px] uppercase tracking-[0.25em] text-gold">
                Phase shift {latestPhaseEvent.from} → {latestPhaseEvent.to}
              </p>
            )}
            {!running && pauseStartedAt && (
              <p className={`font-hud text-[11px] uppercase tracking-[0.25em] ${idlePausing ? 'text-boss' : 'text-mist'}`}>
                Paused {Math.floor(idlePausedSeconds / 60)}:{String(idlePausedSeconds % 60).padStart(2, '0')} - {idlePausing ? 'idle enrage active' : 'no enrage yet'}
              </p>
            )}
          </div>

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
          <p className="text-center text-xs text-mist mt-4">Retreating banks your progress - the boss stays hurt. No penalty, come back anytime.</p>
          <p className="text-center text-[11px] text-mist mt-2">If you leave the fight paused for more than 90 seconds, the boss starts regenerating 1% max HP every 10 seconds until it reaches the HP it had when you paused.</p>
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
