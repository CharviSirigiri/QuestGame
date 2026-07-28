import { useEffect, useState } from 'react'
import { Plus, EyeOff, Eye } from 'lucide-react'
import Navbar from '../components/Navbar'
import QuestCard from '../components/QuestCard'
import XpBar from '../components/XpBar'
import NewQuestModal from '../components/NewQuestModal'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import { levelFromXp } from '../lib/gameLogic'

export default function Dashboard() {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [quests, setQuests] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [focusMode, setFocusMode] = useState(false)

  const load = async () => {
    setLoading(true)
    const [{ data: profileData }, { data: questData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('quests').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ])
    setProfile(profileData)
    setQuests(questData ?? [])
    setLoading(false)
  }

  useEffect(() => { if (user) load() }, [user])

  const active = quests.filter((q) => q.status === 'active')
  const done = quests.filter((q) => q.status !== 'active')
  const { level, xpIntoLevel, xpForNextLevel } = levelFromXp(profile?.xp ?? 0)

  return (
    <div className="min-h-screen bg-ink">
      <Navbar />
      <main className="max-w-5xl mx-auto px-5 py-8">
        <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
          <div className="flex-1 min-w-[220px]">
            {profile && <XpBar level={level} xpIntoLevel={xpIntoLevel} xpForNextLevel={xpForNextLevel} />}
          </div>
          <button
            onClick={() => setFocusMode((f) => !f)}
            className="flex items-center gap-1.5 text-xs font-hud uppercase tracking-wide text-mist hover:text-paper border border-line rounded-full px-3 py-1.5 transition-colors"
            title="Focus mode hides completed quests and extra chrome"
          >
            {focusMode ? <Eye size={14} /> : <EyeOff size={14} />}
            {focusMode ? 'Show all' : 'Focus mode'}
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <h1 className="font-display font-semibold text-2xl">Your quests</h1>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 rounded-full bg-gold text-ink font-display font-semibold text-sm px-4 py-2.5 hover:brightness-105 active:scale-[0.98] transition-all"
          >
            <Plus size={16} /> New quest
          </button>
        </div>

        {loading ? (
          <p className="text-mist text-sm font-hud">Loading your quest log…</p>
        ) : active.length === 0 && (focusMode || done.length === 0) ? (
          <div className="rounded-chunky border border-dashed border-line p-10 text-center">
            <p className="font-display font-semibold text-lg mb-1">No bosses on the board</p>
            <p className="text-sm text-mist mb-5">Turn one small dreaded thing into a fight you can actually win.</p>
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold text-ink font-display font-semibold text-sm px-4 py-2.5 hover:brightness-105 transition-all"
            >
              <Plus size={16} /> Start your first quest
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {active.map((q) => <QuestCard key={q.id} quest={q} />)}
            {!focusMode && done.map((q) => <QuestCard key={q.id} quest={q} />)}
          </div>
        )}
      </main>

      <NewQuestModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(q) => setQuests((prev) => [q, ...prev])}
        userId={user?.id}
      />
    </div>
  )
}
