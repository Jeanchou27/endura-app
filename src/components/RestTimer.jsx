import { useEffect, useState } from 'react'

export default function RestTimer({ seconds, onDone }) {
  const [remaining, setRemaining] = useState(seconds)

  useEffect(() => {
    setRemaining(seconds)
  }, [seconds])

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining((r) => (r <= 1 ? 0 : r - 1))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (remaining === 0) {
      const t = setTimeout(onDone, 300)
      return () => clearTimeout(t)
    }
  }, [remaining, onDone])

  const mm = Math.floor(remaining / 60)
  const ss = remaining % 60

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-base px-6">
      <p className="text-ink/40 uppercase tracking-widest text-sm mb-4">Repos</p>
      <p className="text-7xl font-bold tabular-nums mb-8">
        {mm}:{ss.toString().padStart(2, '0')}
      </p>
      <div className="flex gap-3 mb-8">
        <button
          onClick={() => setRemaining((r) => Math.max(0, r - 15))}
          className="bg-surface rounded-full px-5 py-2 text-sm"
        >
          -15s
        </button>
        <button
          onClick={() => setRemaining((r) => r + 15)}
          className="bg-surface rounded-full px-5 py-2 text-sm"
        >
          +15s
        </button>
      </div>
      <button onClick={onDone} className="bg-ink text-black font-semibold rounded-xl px-8 py-3.5 active:scale-[0.98] transition">
        PASSER
      </button>
    </div>
  )
}
