import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { getTodayProgramDay } from '../lib/program'
import {
  estimateE1RM,
  calculateTonnage,
  suggestNextLoad,
  isNewPR,
  calculatePace,
  formatDuration,
} from '../lib/calculations'
import RestTimer from '../components/RestTimer'
import ShareCard from '../components/ShareCard'

function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

export default function Session() {
  const { dayId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [day, setDay] = useState(null)
  const [exercises, setExercises] = useState([])
  const [phase, setPhase] = useState('loading')
  const [exerciseIndex, setExerciseIndex] = useState(0)
  const [setIndex, setSetIndex] = useState(0)
  const [loggedSets, setLoggedSets] = useState([])
  const [sessionLogId, setSessionLogId] = useState(null)
  const [restSeconds, setRestSeconds] = useState(120)
  const [newPRs, setNewPRs] = useState([])

  const [actualWeight, setActualWeight] = useState('')
  const [actualReps, setActualReps] = useState('')
  const [actualRIR, setActualRIR] = useState('')

  const [runForm, setRunForm] = useState({
    distanceKm: '',
    durationMin: '',
    avgHr: '',
    maxHr: '',
    rpe: '',
    notes: '',
  })

  const startedAtRef = useRef(null)

  useEffect(() => {
    if (!user) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, dayId])

  async function load() {
    setPhase('loading')
    let dayData = null

    if (dayId) {
      const { data } = await supabase.from('program_days').select('*').eq('id', dayId).maybeSingle()
      dayData = data
    } else {
      dayData = await getTodayProgramDay(user.id)
    }

    setDay(dayData)

    if (dayData?.session_type === 'strength') {
      const { data: ex } = await supabase
        .from('program_exercises')
        .select('*')
        .eq('program_day_id', dayData.id)
        .order('sort_order')
      setExercises(ex || [])
      if (ex && ex[0]) {
        setActualWeight(ex[0].target_load_kg ?? '')
        setActualReps(ex[0].target_reps ?? '')
        setActualRIR(ex[0].target_rir ?? '')
        setRestSeconds(ex[0].rest_seconds ?? 120)
      }
    }

    setPhase('overview')
  }

  async function startSession() {
    startedAtRef.current = new Date().toISOString()
    const { data, error } = await supabase
      .from('session_logs')
      .insert({ user_id: user.id, program_day_id: day.id, started_at: startedAtRef.current })
      .select()
      .single()
    if (!error) setSessionLogId(data.id)
    setPhase('exercise')
  }

  async function validateSet() {
    const ex = exercises[exerciseIndex]
    const setLog = {
      session_log_id: sessionLogId,
      exercise_name: ex.exercise_name,
      set_number: setIndex + 1,
      target_reps: ex.target_reps,
      target_load_kg: ex.target_load_kg,
      target_rir: ex.target_rir,
      actual_reps: Number(actualReps) || null,
      actual_load_kg: Number(actualWeight) || null,
      actual_rir: actualRIR === '' ? null : Number(actualRIR),
    }

    if (sessionLogId) {
      await supabase.from('set_logs').insert(setLog)
    }

    const updatedSets = [...loggedSets, setLog]
    setLoggedSets(updatedSets)

    const isLastSetOfExercise = setIndex + 1 >= ex.target_sets
    const isLastExercise = exerciseIndex + 1 >= exercises.length

    if (isLastSetOfExercise && isLastExercise) {
      await finishSession(updatedSets)
      return
    }

    setRestSeconds(ex.rest_seconds ?? 120)
    setPhase('rest')
  }

  function afterRest() {
    const ex = exercises[exerciseIndex]
    const isLastSetOfExercise = setIndex + 1 >= ex.target_sets

    if (isLastSetOfExercise) {
      const nextIndex = exerciseIndex + 1
      const nextEx = exercises[nextIndex]
      setExerciseIndex(nextIndex)
      setSetIndex(0)
      setActualWeight(nextEx.target_load_kg ?? '')
      setActualReps(nextEx.target_reps ?? '')
      setActualRIR(nextEx.target_rir ?? '')
    } else {
      setSetIndex((i) => i + 1)
    }
    setPhase('exercise')
  }

  async function finishSession(allSets) {
    const tonnage = calculateTonnage(allSets.map((s) => ({ weightKg: s.actual_load_kg, reps: s.actual_reps })))
    const completedAt = new Date().toISOString()

    if (sessionLogId) {
      await supabase
        .from('session_logs')
        .update({ completed_at: completedAt, total_tonnage: tonnage })
        .eq('id', sessionLogId)
    }

    const bestByExercise = {}
    for (const s of allSets) {
      if (!s.actual_load_kg || !s.actual_reps) continue
      const e1rm = estimateE1RM(s.actual_load_kg, s.actual_reps)
      if (!bestByExercise[s.exercise_name] || e1rm > bestByExercise[s.exercise_name]) {
        bestByExercise[s.exercise_name] = e1rm
      }
    }

    const prsFound = []
    for (const [exerciseName, e1rm] of Object.entries(bestByExercise)) {
      const recordKey = `${slugify(exerciseName)}_1rm`
      const { data: existing } = await supabase
        .from('personal_records')
        .select('*')
        .eq('user_id', user.id)
        .eq('record_key', recordKey)
        .maybeSingle()

      if (isNewPR(e1rm, existing?.value)) {
        await supabase.from('personal_records').upsert({
          id: existing?.id,
          user_id: user.id,
          record_key: recordKey,
          label: exerciseName,
          value: e1rm,
          unit: 'kg',
          previous_value: existing?.value ?? null,
          session_log_id: sessionLogId,
        })
        prsFound.push({ label: exerciseName, value: e1rm, unit: 'kg', previous: existing?.value ?? null })
      }
    }

    setNewPRs(prsFound)
    setPhase('summary')
  }

  async function saveRun() {
    const distanceKm = Number(runForm.distanceKm)
    const durationSeconds = Number(runForm.durationMin) * 60
    const paceSecPerKm = calculatePace(distanceKm, durationSeconds)

    const { data } = await supabase
      .from('runs')
      .insert({
        user_id: user.id,
        distance_km: distanceKm,
        duration_seconds: durationSeconds,
        avg_pace_seconds_per_km: paceSecPerKm ? Math.round(paceSecPerKm) : null,
        avg_hr: Number(runForm.avgHr) || null,
        max_hr: Number(runForm.maxHr) || null,
        rpe: Number(runForm.rpe) || null,
        notes: runForm.notes || null,
      })
      .select()
      .single()

    const prsFound = []
    if (distanceKm >= 9.5) {
      const recordKey = 'run_10k'
      const { data: existing } = await supabase
        .from('personal_records')
        .select('*')
        .eq('user_id', user.id)
        .eq('record_key', recordKey)
        .maybeSingle()

      if (isNewPR(durationSeconds, existing?.value, false)) {
        await supabase.from('personal_records').upsert({
          id: existing?.id,
          user_id: user.id,
          record_key: recordKey,
          label: '10 km',
          value: durationSeconds,
          unit: 's',
          previous_value: existing?.value ?? null,
          run_id: data?.id,
        })
        prsFound.push({
          label: '10 km',
          value: durationSeconds,
          unit: 's',
          previous: existing?.value ?? null,
          isTime: true,
        })
      }
    }

    setNewPRs(prsFound)
    setPhase('summary')
  }

  if (phase === 'loading') {
    return <div className="p-6 text-ink/40">Chargement…</div>
  }

  if (!day) {
    return (
      <div className="p-6 pt-10 text-center text-ink/40">
        Aucune séance trouvée. Vérifie que ton programme est bien configuré (voir README).
      </div>
    )
  }

  if (day.session_type === 'run' && phase !== 'summary') {
    return (
      <div className="p-6 pt-10">
        <h1 className="text-2xl font-bold mb-1">{day.label}</h1>
        <p className="text-ink/40 mb-6">Enregistre ta course</p>
        <div className="space-y-3">
          <input
            placeholder="Distance (km)"
            inputMode="decimal"
            value={runForm.distanceKm}
            onChange={(e) => setRunForm({ ...runForm, distanceKm: e.target.value })}
            className="w-full bg-surface rounded-xl px-4 py-3 border border-white/10"
          />
          <input
            placeholder="Durée (minutes)"
            inputMode="decimal"
            value={runForm.durationMin}
            onChange={(e) => setRunForm({ ...runForm, durationMin: e.target.value })}
            className="w-full bg-surface rounded-xl px-4 py-3 border border-white/10"
          />
          <input
            placeholder="FC moyenne (optionnel)"
            inputMode="numeric"
            value={runForm.avgHr}
            onChange={(e) => setRunForm({ ...runForm, avgHr: e.target.value })}
            className="w-full bg-surface rounded-xl px-4 py-3 border border-white/10"
          />
          <input
            placeholder="FC max (optionnel)"
            inputMode="numeric"
            value={runForm.maxHr}
            onChange={(e) => setRunForm({ ...runForm, maxHr: e.target.value })}
            className="w-full bg-surface rounded-xl px-4 py-3 border border-white/10"
          />
          <input
            placeholder="RPE 1-10 (optionnel)"
            inputMode="numeric"
            value={runForm.rpe}
            onChange={(e) => setRunForm({ ...runForm, rpe: e.target.value })}
            className="w-full bg-surface rounded-xl px-4 py-3 border border-white/10"
          />
          <button onClick={saveRun} className="w-full bg-ink text-black font-semibold rounded-xl py-3.5 active:scale-[0.98] transition">
            VALIDER LA COURSE
          </button>
        </div>
      </div>
    )
  }

  if (phase === 'overview') {
    return (
      <div className="p-6 pt-10">
        <h1 className="text-2xl font-bold mb-1">{day.label}</h1>
        <p className="text-ink/40 mb-6">
          {exercises.length} exercices — {day.estimated_duration_min} min estimées
        </p>
        <ul className="space-y-2 mb-6">
          {exercises.map((ex) => (
            <li key={ex.id} className="bg-surface rounded-xl p-4">
              <p className="font-semibold">{ex.exercise_name}</p>
              <p className="text-ink/40 text-sm">
                {ex.target_sets} × {ex.target_reps}
                {ex.target_load_kg ? ` — ${ex.target_load_kg} kg` : ''} — RIR {ex.target_rir}
              </p>
            </li>
          ))}
        </ul>
        <button onClick={startSession} className="w-full bg-ink text-black font-semibold rounded-xl py-3.5 active:scale-[0.98] transition">
          COMMENCER
        </button>
      </div>
    )
  }

  if (phase === 'rest') {
    return <RestTimer seconds={restSeconds} onDone={afterRest} />
  }

  if (phase === 'exercise') {
    const ex = exercises[exerciseIndex]
    const suggestion = suggestNextLoad({
      targetReps: ex.target_reps,
      targetRIR: ex.target_rir,
      actualReps: Number(actualReps),
      actualRIR: Number(actualRIR),
      actualLoadKg: Number(actualWeight),
    })

    return (
      <div className="p-6 pt-10">
        <p className="text-ink/40 text-sm mb-1">
          Exercice {exerciseIndex + 1}/{exercises.length}
        </p>
        <h1 className="text-2xl font-bold mb-1">{ex.exercise_name}</h1>
        <p className="text-ink/40 mb-6">
          Série {setIndex + 1}/{ex.target_sets} — Objectif {ex.target_reps} reps, RIR {ex.target_rir}
        </p>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <div>
            <label className="text-xs text-ink/40">Charge (kg)</label>
            <input
              inputMode="decimal"
              value={actualWeight}
              onChange={(e) => setActualWeight(e.target.value)}
              className="w-full bg-surface rounded-xl px-3 py-3 border border-white/10 mt-1 tabular-nums"
            />
          </div>
          <div>
            <label className="text-xs text-ink/40">Répétitions</label>
            <input
              inputMode="numeric"
              value={actualReps}
              onChange={(e) => setActualReps(e.target.value)}
              className="w-full bg-surface rounded-xl px-3 py-3 border border-white/10 mt-1 tabular-nums"
            />
          </div>
          <div>
            <label className="text-xs text-ink/40">RIR</label>
            <input
              inputMode="numeric"
              value={actualRIR}
              onChange={(e) => setActualRIR(e.target.value)}
              className="w-full bg-surface rounded-xl px-3 py-3 border border-white/10 mt-1 tabular-nums"
            />
          </div>
        </div>

        <button onClick={validateSet} className="w-full bg-ink text-black font-semibold rounded-xl py-3.5 mb-4 active:scale-[0.98] transition">
          VALIDER
        </button>

        {suggestion.suggestedLoad != null && (
          <p className="text-ink/40 text-xs text-center">
            Prochaine séance suggérée : {suggestion.suggestedLoad} kg — {suggestion.rationale}
          </p>
        )}
      </div>
    )
  }

  if (phase === 'summary') {
    const tonnage = calculateTonnage(loggedSets.map((s) => ({ weightKg: s.actual_load_kg, reps: s.actual_reps })))
    return (
      <div className="p-6 pt-10">
        <h1 className="text-2xl font-bold mb-6">Séance terminée</h1>

        {loggedSets.length > 0 && (
          <div className="bg-surface rounded-2xl p-4 mb-4">
            <p className="text-ink/40 text-xs uppercase tracking-widest mb-1">Tonnage</p>
            <p className="text-2xl font-bold tabular-nums">{Math.round(tonnage).toLocaleString('fr-FR')} kg</p>
          </div>
        )}

        {newPRs.map((pr, i) => (
          <div key={i} className="mb-4">
            <div className="bg-surface rounded-2xl p-5 border border-gold/30 mb-2">
              <p className="text-xs text-gold uppercase tracking-widest mb-1">🏆 Nouveau PR</p>
              <p className="text-xl font-bold">{pr.label}</p>
              <p className="text-ink/60 text-sm tabular-nums">
                {pr.isTime ? formatDuration(pr.value) : `${pr.value} kg`}
                {pr.previous ? ` (précédent : ${pr.isTime ? formatDuration(pr.previous) : pr.previous + ' kg'})` : ''}
              </p>
            </div>
            <ShareCard record={pr} />
          </div>
        ))}

        <button
          onClick={() => navigate('/')}
          className="w-full bg-ink text-black font-semibold rounded-xl py-3.5 mt-2 active:scale-[0.98] transition"
        >
          RETOUR À L'ACCUEIL
        </button>
      </div>
    )
  }

  return null
}
