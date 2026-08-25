// Moteur de calcul ENDURA : e1RM, tonnage, progression de charge, PR, formatage

// Formule d'Epley pour le 1RM estimé
export function estimateE1RM(weightKg, reps) {
  if (!weightKg || !reps) return 0
  if (reps === 1) return weightKg
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10
}

// Tonnage d'un ensemble de séries : sets = [{ weightKg, reps }]
export function calculateTonnage(sets) {
  return sets.reduce((total, s) => total + (s.weightKg || 0) * (s.reps || 0), 0)
}

// Suggestion de charge pour la prochaine séance, basée sur les reps et le RIR réalisés
// perf: { targetReps, targetRIR, actualReps, actualRIR, actualLoadKg }
export function suggestNextLoad(perf, increment = 2.5) {
  const { targetReps, targetRIR, actualReps, actualRIR, actualLoadKg } = perf

  if (!actualLoadKg) {
    return { suggestedLoad: null, rationale: 'Pas assez de données pour ajuster.' }
  }

  const repsGap = (actualReps ?? targetReps) - targetReps
  const rirGap = (actualRIR ?? targetRIR) - targetRIR

  // Objectif manqué ou charge nettement trop lourde
  if (repsGap < 0 || rirGap <= -2) {
    return {
      suggestedLoad: actualLoadKg,
      rationale: 'Objectif non atteint : on maintient la charge la prochaine fois.',
    }
  }

  // Beaucoup plus facile que prévu (RIR très supérieur à la cible)
  if (rirGap >= 2) {
    return {
      suggestedLoad: Math.round((actualLoadKg + increment * 2) * 2) / 2,
      rationale: 'RIR bien au-dessus de la cible : on augmente la charge.',
    }
  }

  // Objectif atteint proprement ou légèrement plus facile
  if (rirGap >= 0) {
    return {
      suggestedLoad: Math.round((actualLoadKg + increment) * 2) / 2,
      rationale: 'Objectif atteint : légère progression de charge.',
    }
  }

  // Réps atteintes mais RIR un peu en dessous de la cible : on stabilise
  return {
    suggestedLoad: actualLoadKg,
    rationale: 'Performance stable : on maintient la charge.',
  }
}

// Détection de record personnel. higherIsBetter=false pour les temps (course).
export function isNewPR(newValue, previousBest, higherIsBetter = true) {
  if (newValue == null) return false
  if (previousBest == null) return true
  return higherIsBetter ? newValue > previousBest : newValue < previousBest
}

// Allure (s/km) à partir d'une distance (km) et durée (s)
export function calculatePace(distanceKm, durationSeconds) {
  if (!distanceKm) return null
  return durationSeconds / distanceKm
}

// Formatage d'une allure en mm:ss (par km)
export function formatPace(secondsPerKm) {
  if (!secondsPerKm || !isFinite(secondsPerKm)) return '--:--'
  const m = Math.floor(secondsPerKm / 60)
  const s = Math.round(secondsPerKm % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

// Formatage d'une durée en secondes vers h:mm:ss ou m:ss
export function formatDuration(totalSeconds) {
  if (totalSeconds == null) return '--'
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = Math.floor(totalSeconds % 60)
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  return `${m}:${s.toString().padStart(2, '0')}`
}
