import { useState } from 'react'
import { X, Sparkles, Loader2, Plus } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { DIFFICULTY, bossMaxHp } from '../lib/gameLogic'
import { inferBossTypeFromQuest } from '../lib/bossTypes'

export default function NewQuestModal({ open, onClose, onCreated, userId }) {
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [duration, setDuration] = useState(25)
  const [difficulty, setDifficulty] = useState('normal')
  const [steps, setSteps] = useState([])
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [saving, setSaving] = useState(false)

  if (!open) return null

  const resetAndClose = () => {
    setTitle('')
    setNotes('')
    setDuration(25)
    setDifficulty('normal')
    setSteps([])
    setAiError('')
    onClose()
  }

  const handleDecompose = async () => {
    if (!title.trim()) return
    setAiLoading(true)
    setAiError('')
    try {
      const { data, error } = await supabase.functions.invoke('decompose-quest', {
        body: { title, notes },
      })
      if (error) throw error
      setSteps(data?.steps ?? [])
    } catch (err) {
      setAiError("Couldn't reach the AI helper - you can still add steps by hand, or just start the quest as-is.")
    } finally {
      setAiLoading(false)
    }
  }

  const handleCreate = async () => {
    if (!title.trim()) return
    setSaving(true)
    const maxHp = bossMaxHp(duration, difficulty)
    const bossType = inferBossTypeFromQuest(title, notes)
    const { data: quest, error } = await supabase
      .from('quests')
      .insert({
        user_id: userId,
        title: title.trim(),
        notes: notes.trim() || null,
        difficulty,
        duration_minutes: duration,
        boss_max_hp: maxHp,
        boss_current_hp: maxHp,
        boss_type: bossType,
      })
      .select()
      .single()

    if (!error && quest && steps.length > 0) {
      await supabase.from('quest_steps').insert(
        steps.map((s, i) => ({ quest_id: quest.id, title: s, order_index: i }))
      )
    }

    setSaving(false)
    if (!error) {
      onCreated?.(quest)
      resetAndClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-ink-soft border border-line rounded-t-chunky sm:rounded-chunky p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-semibold text-xl">New quest</h2>
          <button onClick={resetAndClose} aria-label="Close" className="p-1.5 rounded-full hover:bg-ink-softer">
            <X size={18} />
          </button>
        </div>

        <label className="block mb-4">
          <span className="font-hud text-[11px] tracking-widest text-mist uppercase">What are you avoiding?</span>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Reply to that email"
            className="mt-1.5 w-full rounded-xl bg-ink-softer border border-line px-3.5 py-2.5 text-paper placeholder:text-mist/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          />
        </label>

        <label className="block mb-4">
          <span className="font-hud text-[11px] tracking-widest text-mist uppercase">Notes (optional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Anything that'll help - context, blockers, where to find things"
            className="mt-1.5 w-full rounded-xl bg-ink-softer border border-line px-3.5 py-2.5 text-paper placeholder:text-mist/60 resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <label className="block">
            <span className="font-hud text-[11px] tracking-widest text-mist uppercase">Duration</span>
            <select
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl bg-ink-softer border border-line px-3 py-2.5 text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              {[10, 15, 25, 45, 60].map((m) => (
                <option key={m} value={m}>{m} min</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-hud text-[11px] tracking-widest text-mist uppercase">Boss difficulty</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="mt-1.5 w-full rounded-xl bg-ink-softer border border-line px-3 py-2.5 text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              {Object.entries(DIFFICULTY).map(([key, d]) => (
                <option key={key} value={key}>{d.label}</option>
              ))}
            </select>
          </label>
        </div>

        <button
          onClick={handleDecompose}
          disabled={!title.trim() || aiLoading}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-line bg-ink-softer px-4 py-2.5 font-display text-sm font-medium text-paper hover:border-gold/60 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {aiLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} className="text-gold" />}
          {aiLoading ? 'Breaking it down...' : 'Break this into tiny steps'}
        </button>
        {aiError && <p className="mt-2 text-xs text-boss">{aiError}</p>}

        {steps.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {steps.map((s, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-mist">
                <span className="font-hud text-[10px] text-gold w-4 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                {s}
              </li>
            ))}
          </ul>
        )}

        <button
          onClick={handleCreate}
          disabled={!title.trim() || saving}
          className="mt-5 w-full flex items-center justify-center gap-2 rounded-full bg-gold text-ink font-display font-semibold px-4 py-3 hover:brightness-105 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          {saving ? 'Summoning boss...' : 'Start quest'}
        </button>
      </div>
    </div>
  )
}
