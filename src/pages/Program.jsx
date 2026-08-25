import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { Link as RouterLink } from 'react-router-dom'

const DAY_LABELS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

export default function ProgramPage() {
  const { user } = useAuth()
  const [days, setDays] = useState([])
  const [exercisesByDay, setExercisesByDay] = useState({})

  useEffect(() => {
    if (!user) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  async function load() {
    const { data: program } = await supabase
      .from('programs')
      .select('id')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle()

    if (!program) return

    const { data: programDays } = await supabase
      .from('program_days')
      .select('*')
      .eq('program_id', program.id)
      .order('day_of_week')

    setDays(programDays || [])

    const dayIds = (programDays || []).map((d) => d.id)
    if (dayIds.length === 0) return

    const { data: allExercises } = await supabase
      .from('program_exercises')
      .select('*')
      .in('program_day_id', dayIds)
      .order('sort_order')

    const grouped = {}
    for (const ex of allExercises || []) {
      grouped[ex.program_day_id] = grouped[ex.program_day_id] || []
      grouped[ex.program_day_id].push(ex)
    }
    setExercisesByDay(grouped)
  }

  return (
    <div className="p-6 pt-10">
      <div className="flex items-end justify-between mb-6"><h1 className="text-2xl font-bold">Programme</h1><RouterLink to="/recuperation" className="text-xs bg-surface rounded-full px-3 py-2 text-ink/60">Récupération</RouterLink></div>

      {days.length === 0 && (
        <p className="text-ink/40 text-sm">
          Aucun programme trouvé. Configure-le une première fois via supabase/seed.sql (voir README).
        </p>
      )}

      <div className="space-y-3">
        {days.map((day) => (
          <div key={day.id} className="bg-surface rounded-2xl p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="text-xs text-ink/40 uppercase tracking-widest">{DAY_LABELS[day.day_of_week]}</p>
                <p className="font-semibold text-lg">{day.label}</p>
              </div>
              {day.session_type !== 'rest' && (
                <Link to={`/seance/${day.id}`} className="text-xs bg-white/10 rounded-full px-3 py-1.5 self-start">
                  Voir
                </Link>
              )}
            </div>
            {(exercisesByDay[day.id] || []).map((ex) => (
              <p key={ex.id} className="text-ink/50 text-sm">
                {ex.exercise_name} — {ex.target_sets}×{ex.target_reps}
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
