import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import Card from '../components/Card'

export default function Activity() {
  const { user } = useAuth(); const navigate = useNavigate(); const [params] = useSearchParams()
  const initial = params.get('type') === 'bike' ? 'bike' : 'run'
  const [type, setType] = useState(initial); const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ distance: '', duration: '', avgHr: '', maxHr: '', elevation: '', speed: '', power: '', calories: '', rpe: '', notes: '' })
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  async function save(e) {
    e.preventDefault(); setSaving(true)
    const common = { user_id: user.id, distance_km: Number(form.distance) || null, duration_seconds: Math.round((Number(form.duration) || 0) * 60), avg_hr: Number(form.avgHr) || null, rpe: Number(form.rpe) || null }
    if (type === 'run') await supabase.from('runs').insert({ ...common, avg_pace_seconds_per_km: form.distance && form.duration ? Math.round((Number(form.duration) * 60) / Number(form.distance)) : null, max_hr: Number(form.maxHr) || null, elevation_gain_m: Number(form.elevation) || null, notes: form.notes || null })
    else await supabase.from('rides').insert({ ...common, avg_speed_kmh: Number(form.speed) || null, avg_power_watts: Number(form.power) || null, elevation_gain_m: Number(form.elevation) || null, calories: Number(form.calories) || null })
    setSaving(false); navigate('/historique')
  }
  return <div className="p-5 pt-9 max-w-xl mx-auto"><button onClick={() => navigate(-1)} className="text-ink/40 text-sm mb-5">← Retour</button><h1 className="text-3xl font-bold mb-1">Nouvelle activité</h1><p className="text-sm text-ink/40 mb-5">Centralise ici les données de ta montre ou de ton compteur.</p><div className="grid grid-cols-2 gap-2 mb-4"><button onClick={() => setType('run')} className={`rounded-xl py-3 ${type === 'run' ? 'bg-ink text-black' : 'bg-surface'}`}>🏃 Course</button><button onClick={() => setType('bike')} className={`rounded-xl py-3 ${type === 'bike' ? 'bg-ink text-black' : 'bg-surface'}`}>🚴 Vélo</button></div><Card><form onSubmit={save} className="space-y-3"><Field label="Distance (km)" value={form.distance} onChange={(v) => set('distance', v)} required /><Field label="Durée (minutes)" value={form.duration} onChange={(v) => set('duration', v)} required /><Field label="FC moyenne" value={form.avgHr} onChange={(v) => set('avgHr', v)} /><Field label="RPE 1–10" value={form.rpe} onChange={(v) => set('rpe', v)} />{type === 'run' ? <><Field label="FC max" value={form.maxHr} onChange={(v) => set('maxHr', v)} /><Field label="D+ (m)" value={form.elevation} onChange={(v) => set('elevation', v)} /></> : <><Field label="Vitesse moyenne (km/h)" value={form.speed} onChange={(v) => set('speed', v)} /><Field label="Puissance moyenne (W)" value={form.power} onChange={(v) => set('power', v)} /><Field label="D+ (m)" value={form.elevation} onChange={(v) => set('elevation', v)} /><Field label="Calories" value={form.calories} onChange={(v) => set('calories', v)} /></>}<Field label="Notes" value={form.notes} onChange={(v) => set('notes', v)} /><button disabled={saving} className="w-full bg-ink text-black font-bold rounded-xl py-3.5 mt-2">{saving ? 'ENREGISTREMENT…' : 'ENREGISTRER'}</button></form></Card></div>
}
function Field({ label, value, onChange, required }) { return <label className="block"><span className="text-xs text-ink/40">{label}</span><input required={required} inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full bg-black/20 border border-white/10 rounded-xl px-3.5 py-3 outline-none focus:border-white/30" /></label> }
