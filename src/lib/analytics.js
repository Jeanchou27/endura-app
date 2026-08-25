import { calculatePace } from './calculations'

export function activityLoad({ type, durationSeconds = 0, distanceKm = 0, rpe = 5, tonnage = 0 }) {
  const effort = Math.max(1, Math.min(10, Number(rpe) || 5))
  if (type === 'strength') return Math.round(Math.min(150, tonnage / 120))
  if (type === 'run') return Math.round((durationSeconds / 60) * effort / 10)
  if (type === 'bike') return Math.round((durationSeconds / 60) * effort / 12)
  return 0
}

export function readinessScore(recovery) {
  if (!recovery) return null
  const values = [recovery.sleep_quality, recovery.fatigue, recovery.soreness, recovery.motivation, recovery.stress]
  if (values.some((v) => v == null)) return null
  const sleep = Number(recovery.sleep_quality)
  const fatigue = 11 - Number(recovery.fatigue)
  const soreness = 11 - Number(recovery.soreness)
  const motivation = Number(recovery.motivation)
  const stress = 11 - Number(recovery.stress)
  return Math.round(((sleep + fatigue + soreness + motivation + stress) / 50) * 100)
}

export function formatLoad(load) {
  if (load == null) return '—'
  return `${Math.round(load)} pts`
}

export function paceFromRun(run) {
  return run?.avg_pace_seconds_per_km || calculatePace(run?.distance_km, run?.duration_seconds)
}
