import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { readinessScore } from '../lib/analytics'
import Card from '../components/Card'

const fields = [['sleep_quality','Qualité du sommeil'],['fatigue','Fatigue'],['soreness','Courbatures'],['motivation','Motivation'],['stress','Stress']]
export default function Recovery() {
 const {user}=useAuth(); const nav=useNavigate(); const [f,setF]=useState({sleep_hours:'',sleep_quality:7,fatigue:5,soreness:5,motivation:7,stress:4,rpe_general:5}); const score=readinessScore(f)
 async function save(e){e.preventDefault(); await supabase.from('recovery_logs').insert({user_id:user.id,...Object.fromEntries(Object.entries(f).map(([k,v])=>[k, v===''?null:Number(v)])),score}); nav('/')} 
 return <div className="p-5 pt-9 max-w-xl mx-auto"><button onClick={()=>nav(-1)} className="text-ink/40 text-sm mb-5">← Retour</button><h1 className="text-3xl font-bold">Récupération</h1><p className="text-sm text-ink/40 mb-5">Une minute chaque matin pour aider Endura à contextualiser ta charge.</p><Card className="mb-4"><div className="text-center"><p className="text-xs text-ink/35 uppercase tracking-widest">Score de forme</p><p className="text-5xl font-bold mt-1">{score}%</p><p className="text-xs text-ink/35 mt-2">indicateur interne, pas un avis médical</p></div></Card><Card><form onSubmit={save} className="space-y-4"><label className="block"><span className="text-xs text-ink/40">Sommeil (heures)</span><input type="number" step="0.1" value={f.sleep_hours} onChange={e=>setF({...f,sleep_hours:e.target.value})} className="mt-1 w-full bg-black/20 border border-white/10 rounded-xl p-3" /></label>{fields.map(([key,label])=><label key={key} className="block"><div className="flex justify-between text-xs text-ink/40"><span>{label}</span><span>{f[key]}/10</span></div><input type="range" min="1" max="10" value={f[key]} onChange={e=>setF({...f,[key]:e.target.value})} className="w-full" /></label>)}<button className="w-full bg-ink text-black font-bold rounded-xl py-3.5">ENREGISTRER</button></form></Card></div>
}
