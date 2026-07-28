import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Swords, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured } from '../lib/supabaseClient'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [confirmSent, setConfirmSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const action = mode === 'signin' ? signIn : signUp
    const { data, error: authError } = await action(email, password)
    setLoading(false)
    if (authError) {
      setError(authError.message)
      return
    }
    if (mode === 'signup' && !data.session) {
      setConfirmSent(true)
      return
    }
    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-5 bg-ink">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8 font-display font-semibold text-xl">
          <Swords size={22} className="text-gold" /> Quest
        </Link>

        {!isSupabaseConfigured && (
          <p className="mb-4 text-xs text-boss bg-boss-dim/20 border border-boss/40 rounded-xl px-3 py-2">
            Supabase isn't configured yet — add your project URL and anon key to <code>.env</code> to enable accounts.
          </p>
        )}

        {confirmSent ? (
          <div className="rounded-chunky border border-line bg-ink-soft p-6 text-center">
            <p className="font-display font-semibold mb-1">Check your inbox</p>
            <p className="text-sm text-mist">We sent a confirmation link to {email}. Confirm your email, then sign in.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="rounded-chunky border border-line bg-ink-soft p-6 space-y-4">
            <div className="flex rounded-full bg-ink-softer border border-line p-1 text-sm font-display">
              {['signin', 'signup'].map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex-1 rounded-full py-1.5 transition-colors ${mode === m ? 'bg-gold text-ink font-semibold' : 'text-mist'}`}
                >
                  {m === 'signin' ? 'Sign in' : 'Create account'}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="font-hud text-[11px] tracking-widest text-mist uppercase">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl bg-ink-softer border border-line px-3.5 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              />
            </label>

            <label className="block">
              <span className="font-hud text-[11px] tracking-widest text-mist uppercase">Password</span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl bg-ink-softer border border-line px-3.5 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              />
            </label>

            {error && <p className="text-xs text-boss">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-gold text-ink font-display font-semibold px-4 py-3 hover:brightness-105 active:scale-[0.98] disabled:opacity-50 transition-all"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
