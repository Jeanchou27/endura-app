import { supabase } from '../supabaseClient'

// Retourne le program_day actif pour l'utilisateur à la date donnée (aujourd'hui par défaut)
export async function getTodayProgramDay(userId, date = new Date()) {
  const dayOfWeek = date.getDay() // 0=dimanche .. 6=samedi

  const { data: program } = await supabase
    .from('programs')
    .select('id')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle()

  if (!program) return null

  const { data: day } = await supabase
    .from('program_days')
    .select('*')
    .eq('program_id', program.id)
    .eq('day_of_week', dayOfWeek)
    .maybeSingle()

  return day
}
