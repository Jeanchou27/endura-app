import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import Card from '../components/Card'
import { DEFAULT_TARGETS, QUICK_FOODS, clampNumber, loadLocalMeals, loadTargets, nutritionTotals, saveLocalMeals, saveTargets, todayKey } from '../lib/nutrition'

const mealNames = { breakfast: 'Petit-déjeuner', lunch: 'Déjeuner', snack: 'Collation', dinner: 'Dîner' }
const emptyForm = { meal_type: 'lunch', food_name: '', quantity: 100, kcal: '', protein_g: '', carbs_g: '', fat_g: '' }

function ProgressBar({ value, target }) {
  const pct = target ? Math.min(100, (value / target) * 100) : 0
  return <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gold rounded-full transition-all" style={{ width: `${pct}%` }} /></div>
}

export default function Nutrition() {
  const { user } = useAuth()
  const [date, setDate] = useState(todayKey())
  const [rows, setRows] = useState([])
  const [targets, setTargets] = useState(loadTargets())
  const [form, setForm] = useState(emptyForm)
  const [query, setQuery] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [mode, setMode] = useState('local')

  useEffect(() => { loadDay() }, [user, date])

  async function loadDay() {
    if (user && supabase) {
      const { data, error } = await supabase.from('nutrition_entries').select('*').eq('user_id', user.id).eq('date', date).order('created_at', { ascending: true })
      if (!error) { setRows(data || []); setMode('cloud'); return }
    }
    setMode('local')
    setRows(loadLocalMeals().filter(r => r.date === date))
  }

  const totals = useMemo(() => nutritionTotals(rows), [rows])
  const remaining = Math.max(0, Number(targets.kcal) - totals.kcal)
  const filteredFoods = QUICK_FOODS.filter(f => f.name.toLowerCase().includes(query.toLowerCase())).slice(0, 8)

  function pickFood(food) {
    setForm({ ...form, food_name: food.name, kcal: food.kcal, protein_g: food.protein, carbs_g: food.carbs, fat_g: food.fat, quantity: 100 })
    setQuery('')
  }

  async function addFood(e) {
    e.preventDefault()
    const row = {
      date, meal_type: form.meal_type, food_name: form.food_name.trim() || 'Aliment', quantity_g: clampNumber(form.quantity, 0, 10000),
      kcal: clampNumber(form.kcal), protein_g: clampNumber(form.protein_g), carbs_g: clampNumber(form.carbs_g), fat_g: clampNumber(form.fat_g)
    }
    if (!row.food_name || row.kcal <= 0) { setMessage('Indique au minimum le nom et les calories.'); return }
    setSaving(true); setMessage('')
    if (mode === 'cloud' && user && supabase) {
      const { data, error } = await supabase.from('nutrition_entries').insert({ ...row, user_id: user.id }).select().single()
      if (!error) { setRows(prev => [...prev, data]); setForm(emptyForm); setSaving(false); return }
      setMessage(error.message)
    } else {
      const item = { ...row, id: crypto.randomUUID?.() || String(Date.now()), user_id: user?.id || 'local' }
      const all = loadLocalMeals().filter(r => !(r.date === date && r.id === item.id))
      all.push(item); saveLocalMeals(all); setRows(prev => [...prev, item]); setForm(emptyForm)
    }
    setSaving(false)
  }

  async function removeFood(row) {
    if (mode === 'cloud' && supabase && row.id) await supabase.from('nutrition_entries').delete().eq('id', row.id).eq('user_id', user.id)
    else saveLocalMeals(loadLocalMeals().filter(r => r.id !== row.id))
    setRows(prev => prev.filter(r => r.id !== row.id))
  }

  function updateTargets(next) { const clean = { kcal: clampNumber(next.kcal, 500, 10000), protein: clampNumber(next.protein, 0, 500), carbs: clampNumber(next.carbs, 0, 1000), fat: clampNumber(next.fat, 0, 500) }; setTargets(clean); saveTargets(clean) }

  const byMeal = ['breakfast', 'lunch', 'snack', 'dinner'].map(type => ({ type, items: rows.filter(r => r.meal_type === type) }))

  return <div className="p-5 pt-9 max-w-xl mx-auto">
    <div className="flex items-end justify-between mb-5">
      <div><p className="text-[10px] text-ink/35 uppercase tracking-[0.2em]">ENDURA · NUTRITION</p><h1 className="text-3xl font-bold tracking-tight">Aujourd’hui</h1><p className="text-sm text-ink/40">{mode === 'cloud' ? 'Synchronisé avec Supabase' : 'Mode local · appareil'}</p></div>
      <button onClick={() => setShowSettings(v => !v)} className="bg-surface border border-white/10 rounded-xl px-3 py-2 text-sm">⚙️</button>
    </div>

    <div className="flex items-center gap-2 mb-4"><button onClick={() => setDate(d => { const x = new Date(d); x.setDate(x.getDate()-1); return x.toISOString().slice(0,10) })} className="w-11 h-11 rounded-xl bg-surface border border-white/10">‹</button><input type="date" value={date} onChange={e=>setDate(e.target.value)} className="flex-1 bg-surface border border-white/10 rounded-xl px-3 py-3"/><button onClick={() => setDate(d => { const x = new Date(d); x.setDate(x.getDate()+1); return x.toISOString().slice(0,10) })} className="w-11 h-11 rounded-xl bg-surface border border-white/10">›</button></div>

    <Card className="mb-4"><div className="flex justify-between items-start"><div><p className="text-xs text-ink/40 uppercase tracking-widest">Calories</p><p className="text-4xl font-bold mt-1 tabular-nums">{Math.round(totals.kcal)} <span className="text-lg text-ink/30">/ {targets.kcal}</span></p><p className="text-sm text-ink/40 mt-1">{remaining} kcal restantes</p></div><div className="text-right"><p className="text-xs text-ink/35">objectif</p><p className="font-bold">{Math.round((totals.kcal / targets.kcal) * 100)}%</p></div></div><ProgressBar value={totals.kcal} target={targets.kcal}/></Card>

    <div className="grid grid-cols-3 gap-2 mb-4">{[['Protéines',totals.protein,targets.protein,'g'],['Glucides',totals.carbs,targets.carbs,'g'],['Lipides',totals.fat,targets.fat,'g']].map(([label,value,target,unit]) => <div key={label} className="bg-surface rounded-2xl border border-white/[0.06] p-3"><p className="text-[10px] text-ink/35 uppercase">{label}</p><p className="font-bold mt-1">{Math.round(value)}<span className="text-xs text-ink/30">/{target}{unit}</span></p><ProgressBar value={value} target={target}/></div>)}</div>

    {showSettings && <Card className="mb-4" title="Objectifs nutrition"><div className="grid grid-cols-2 gap-3">{[['kcal','Calories'],['protein','Protéines (g)'],['carbs','Glucides (g)'],['fat','Lipides (g)']].map(([key,label]) => <label key={key} className="text-xs text-ink/40">{label}<input inputMode="decimal" value={targets[key]} onChange={e=>updateTargets({...targets,[key]:e.target.value})} className="mt-1 w-full bg-black/20 border border-white/10 rounded-xl p-3 text-ink"/></label>)}</div><p className="text-xs text-ink/30 mt-3">Les objectifs sont personnels : ajuste-les selon ton plan et ton évolution.</p></Card>}

    <Card className="mb-4" title="Ajouter rapidement"><div className="relative"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher : skyr, poulet, riz…" className="w-full bg-black/20 border border-white/10 rounded-xl p-3"/>{query && <div className="absolute z-10 left-0 right-0 top-14 bg-surface border border-white/10 rounded-xl overflow-hidden">{filteredFoods.map(f=><button type="button" key={f.name} onClick={()=>pickFood(f)} className="w-full text-left p-3 border-b border-white/5 last:border-0"><span className="font-semibold">{f.name}</span><span className="text-xs text-ink/35 ml-2">{f.kcal} kcal · {f.serving}</span></button>)}{filteredFoods.length===0&&<p className="p-3 text-sm text-ink/40">Pas dans les favoris. Ajoute-le manuellement ci-dessous.</p>}</div>}</div></Card>

    <Card className="mb-4" title="Nouvel aliment"><form onSubmit={addFood} className="space-y-3"><div className="grid grid-cols-2 gap-2"><select value={form.meal_type} onChange={e=>setForm({...form,meal_type:e.target.value})} className="bg-black/20 border border-white/10 rounded-xl p-3"><option value="breakfast">Petit-déj</option><option value="lunch">Déjeuner</option><option value="snack">Collation</option><option value="dinner">Dîner</option></select><input value={form.food_name} onChange={e=>setForm({...form,food_name:e.target.value})} placeholder="Aliment" required className="bg-black/20 border border-white/10 rounded-xl p-3"/></div><div className="grid grid-cols-2 gap-2"><input inputMode="decimal" value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})} placeholder="Quantité (g)" className="bg-black/20 border border-white/10 rounded-xl p-3"/><input inputMode="decimal" value={form.kcal} onChange={e=>setForm({...form,kcal:e.target.value})} placeholder="kcal" required className="bg-black/20 border border-white/10 rounded-xl p-3"/></div><div className="grid grid-cols-3 gap-2"><input inputMode="decimal" value={form.protein_g} onChange={e=>setForm({...form,protein_g:e.target.value})} placeholder="Prot. g" className="bg-black/20 border border-white/10 rounded-xl p-3"/><input inputMode="decimal" value={form.carbs_g} onChange={e=>setForm({...form,carbs_g:e.target.value})} placeholder="Gluc. g" className="bg-black/20 border border-white/10 rounded-xl p-3"/><input inputMode="decimal" value={form.fat_g} onChange={e=>setForm({...form,fat_g:e.target.value})} placeholder="Lip. g" className="bg-black/20 border border-white/10 rounded-xl p-3"/></div>{message&&<p className="text-sm text-gold">{message}</p>}<button disabled={saving} className="w-full bg-ink text-black font-bold rounded-xl py-3.5 disabled:opacity-50">{saving?'AJOUT…':'AJOUTER À LA JOURNÉE'}</button></form></Card>

    <div className="space-y-3 mb-6">{byMeal.map(({type,items}) => <Card key={type} title={mealNames[type]}><div className="space-y-2">{items.length===0?<p className="text-sm text-ink/25">Rien enregistré.</p>:items.map(r=><div key={r.id} className="flex items-center justify-between gap-3 py-1"><div className="min-w-0"><p className="font-medium truncate">{r.food_name}</p><p className="text-xs text-ink/35">{r.quantity_g || '—'} g · {Math.round(r.protein_g||0)}P · {Math.round(r.carbs_g||0)}G · {Math.round(r.fat_g||0)}L</p></div><div className="flex items-center gap-2"><span className="font-bold tabular-nums">{Math.round(r.kcal)} kcal</span><button onClick={()=>removeFood(r)} className="text-ink/30 p-2">×</button></div></div>)}</div></Card>)}</div>

    <div className="grid grid-cols-2 gap-3"><Link to="/activite" className="bg-surface rounded-2xl border border-white/[0.06] p-4"><p className="text-xl">🔥</p><p className="font-semibold mt-2">Dépense sportive</p><p className="text-xs text-ink/35">Voir tes activités</p></Link><Link to="/progression" className="bg-surface rounded-2xl border border-white/[0.06] p-4"><p className="text-xl">📈</p><p className="font-semibold mt-2">Poids & tendance</p><p className="text-xs text-ink/35">Suivre la sèche</p></Link></div>
  </div>
}
