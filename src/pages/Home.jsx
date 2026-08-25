import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { getTodayProgramDay } from '../lib/program'
import { formatDuration } from '../lib/calculations'
import { activityLoad, formatLoad, readinessScore } from '../lib/analytics'
import Card from '../components/Card'
import Stat from '../components/Stat'
import { loadLocalMeals, loadTargets, nutritionTotals, todayKey } from '../lib/nutrition'

export default function Home() {
  const { user } = useAuth()
  const [data, setData] = useState({ day: null, weight: null, recovery: null, runs: [], rides: [], sessions: [], pr: null, goals: [] })
  const [loading, setLoading] = useState(true)
  const [nutritionRows, setNutritionRows] = useState([])

  useEffect(() => { if (user) load() }, [user])

  async function load() {
    setLoading(true)
    const today = new Date()
    const since = new Date(today); since.setDate(today.getDate() - 6)
    const day = await getTodayProgramDay(user.id)
    const [weight, recovery, runs, rides, sessions, pr, goals] = await Promise.all([
      supabase.from('weight_logs').select('*').eq('user_id', user.id).order('date', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('recovery_logs').select('*').eq('user_id', user.id).order('date', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('runs').select('*').eq('user_id', user.id).gte('date', since.toISOString().slice(0, 10)).order('date', { ascending: false }),
      supabase.from('rides').select('*').eq('user_id', user.id).gte('date', since.toISOString().slice(0, 10)).order('date', { ascending: false }),
      supabase.from('session_logs').select('*').eq('user_id', user.id).not('completed_at', 'is', null).gte('date', since.toISOString().slice(0, 10)),
      supabase.from('personal_records').select('*').eq('user_id', user.id).order('achieved_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(3),
    ])
    setData({ day, weight: weight.data, recovery: recovery.data, runs: runs.data || [], rides: rides.data || [], sessions: sessions.data || [], pr: pr.data, goals: goals.data || [] })
    if (supabase) {
      const nutritionResult = await supabase.from('nutrition_entries').select('*').eq('user_id', user.id).eq('date', new Date().toISOString().slice(0,10))
      if (!nutritionResult.error) setNutritionRows(nutritionResult.data || [])
      else setNutritionRows(loadLocalMeals().filter(r => r.date === todayKey()))
    } else setNutritionRows(loadLocalMeals().filter(r => r.date === todayKey()))
    setLoading(false)
  }

  const weeklyLoad = useMemo(() => [
    ...data.runs.map((r) => activityLoad({ type: 'run', durationSeconds: r.duration_seconds, rpe: r.rpe })),
    ...data.rides.map((r) => activityLoad({ type: 'bike', durationSeconds: r.duration_seconds, rpe: r.rpe })),
    ...data.sessions.map((s) => activityLoad({ type: 'strength', tonnage: s.total_tonnage })),
  ].reduce((a, b) => a + b, 0), [data])
  const readiness = readinessScore(data.recovery)
  const nutrition = nutritionTotals(nutritionRows)
  const nutritionTarget = loadTargets()
  const dateStr = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

  if (loading) return <div className="p-6 pt-10 text-ink/40">Chargement de ton tableau de bord…</div>

  return (
    <div className="p-5 pt-9 max-w-xl mx-auto">
      <div className="flex items-end justify-between mb-6">
        <div><p className="text-[10px] text-ink/35 uppercase tracking-[0.2em]">ENDURA</p><h1 className="text-3xl font-bold tracking-tight">Aujourd'hui</h1><p className="text-sm text-ink/40 capitalize">{dateStr}</p></div>
        <div className="text-right"><p className="text-[10px] text-ink/35 uppercase">Charge 7j</p><p className="text-lg font-bold tabular-nums">{formatLoad(weeklyLoad)}</p></div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <Stat label="Poids" value={data.weight ? `${data.weight.weight_kg} kg` : '—'} />
        <Stat label="Forme" value={readiness == null ? '—' : `${readiness}%`} sub="récupération" />
        <Stat label="Séances" value={data.sessions.length + data.runs.length + data.rides.length} sub="7 derniers jours" />
      </div>

      <Card className="mb-4" eyebrow="Prochaine étape">
        {data.day && data.day.session_type !== 'rest' ? <>
          <h2 className="text-2xl font-bold">{data.day.label}</h2>
          <p className="text-sm text-ink/40 mt-1 mb-4">{data.day.session_type} · {data.day.estimated_duration_min || '—'} min</p>
          <Link to={`/seance/${data.day.id}`} className="block text-center bg-ink text-black font-bold rounded-xl py-3.5">COMMENCER</Link>
        </> : <><h2 className="text-2xl font-bold">Récupération</h2><p className="text-sm text-ink/40 mt-1">Pas de séance programmée aujourd'hui. Profite de la journée pour récupérer.</p></>}
      </Card>

      <Link to="/nutrition" className="block mb-4"><Card eyebrow="Nutrition du jour"><div className="flex items-end justify-between"><div><p className="text-2xl font-bold">{Math.round(nutrition.kcal)} <span className="text-sm text-ink/30">/ {nutritionTarget.kcal} kcal</span></p><p className="text-sm text-ink/40 mt-1">{Math.round(nutrition.protein)} g de protéines</p></div><span className="text-2xl">🍽️</span></div><div className="h-2 bg-white/10 rounded-full mt-3 overflow-hidden"><div className="h-full bg-gold rounded-full" style={{width:`${Math.min(100,(nutrition.kcal/nutritionTarget.kcal)*100)}%`}} /></div></Card></Link>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <Link to="/activite?type=run" className="bg-surface rounded-2xl p-4 border border-white/[0.06] active:scale-[0.98] transition"><p className="text-2xl mb-2">🏃</p><p className="font-semibold">Ajouter une course</p><p className="text-xs text-ink/35 mt-1">GPS / Apple Watch → saisie</p></Link>
        <Link to="/activite?type=bike" className="bg-surface rounded-2xl p-4 border border-white/[0.06] active:scale-[0.98] transition"><p className="text-2xl mb-2">🚴</p><p className="font-semibold">Ajouter un vélo</p><p className="text-xs text-ink/35 mt-1">Distance · vitesse · FC</p></Link>
      </div>

      {data.pr && <Card className="mb-4" eyebrow="Dernier record"><div className="flex justify-between items-center"><div><p className="font-semibold">{data.pr.label}</p><p className="text-xs text-ink/35">Nouveau PR</p></div><p className="text-xl font-bold text-gold">{data.pr.unit === 's' ? formatDuration(data.pr.value) : `${data.pr.value} ${data.pr.unit}`}</p></div></Card>}

      {data.goals.length > 0 && <Card eyebrow="Objectifs"><div className="space-y-3">{data.goals.map((g) => { const pct = g.target_value != null && g.current_value != null ? Math.max(0, Math.min(100, (g.current_value / g.target_value) * 100)) : 0; return <div key={g.id}><div className="flex justify-between text-sm mb-1"><span>{g.name}</span><span className="text-ink/40">{g.current_value ?? '—'} / {g.target_value ?? '—'} {g.unit || ''}</span></div><div className="h-1.5 bg-white/10 rounded-full overflow-hidden"><div className="h-full bg-gold rounded-full" style={{ width: `${pct}%` }} /></div></div> })}</div></Card>}
    </div>
  )
}
