import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { signIn, signUp, user } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) {
    navigate('/', { replace: true })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setLoading(true)
    const action = mode === 'signin' ? signIn : signUp
    const { error } = await action(email, password)
    setLoading(false)

    if (error) {
      setMessage(error.message)
    } else if (mode === 'signup') {
      setMessage('Compte créé. Si la confirmation par email est activée, vérifie ta boîte mail, puis connecte-toi.')
      setMode('signin')
    } else {
      navigate('/', { replace: true })
    }
  }

  return (
    <div className="min-h-screen bg-base flex flex-col justify-center px-6">
      <h1 className="text-4xl font-bold tracking-tight mb-1 text-ink">ENDURA</h1>
      <p className="text-ink/40 mb-8">Ton coach sportif personnel</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full bg-surface border border-white/10 rounded-xl px-4 py-3.5 text-ink placeholder-ink/30 focus:outline-none focus:border-white/30"
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full bg-surface border border-white/10 rounded-xl px-4 py-3.5 text-ink placeholder-ink/30 focus:outline-none focus:border-white/30"
        />

        {message && <p className="text-sm text-gold">{message}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-ink text-black font-semibold rounded-xl py-3.5 mt-2 active:scale-[0.98] transition disabled:opacity-50"
        >
          {loading ? '…' : mode === 'signin' ? 'SE CONNECTER' : 'CRÉER MON COMPTE'}
        </button>
      </form>

      <button
        onClick={() => {
          setMode(mode === 'signin' ? 'signup' : 'signin')
          setMessage('')
        }}
        className="text-ink/40 text-sm mt-6 text-center"
      >
        {mode === 'signin' ? 'Pas encore de compte ? Créer un compte' : 'Déjà un compte ? Se connecter'}
      </button>
    </div>
  )
}
