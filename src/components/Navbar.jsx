import { Link, useNavigate } from 'react-router-dom'
import { Swords, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  return (
    <header className="border-b border-line bg-ink/80 backdrop-blur sticky top-0 z-30">
      <div className="max-w-5xl mx-auto px-5 py-3.5 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2 font-display font-semibold text-lg text-paper">
          <Swords size={20} className="text-gold" />
          Quest
        </Link>
        {user && (
          <button
            onClick={async () => { await signOut(); navigate('/') }}
            className="flex items-center gap-1.5 text-sm text-mist hover:text-paper transition-colors"
          >
            <LogOut size={15} /> Sign out
          </button>
        )}
      </div>
    </header>
  )
}
