export const DEFAULT_TARGETS = { kcal: 2200, protein: 180, carbs: 220, fat: 70 }

export const QUICK_FOODS = [
  { name: 'Skyr nature', serving: '100 g', kcal: 63, protein: 10.5, carbs: 4, fat: 0.2 },
  { name: 'Flocons d’avoine', serving: '100 g', kcal: 389, protein: 13, carbs: 66, fat: 7 },
  { name: 'Œuf', serving: '1 pièce', kcal: 78, protein: 6.3, carbs: 0.6, fat: 5.3 },
  { name: 'Poulet cuit', serving: '100 g', kcal: 165, protein: 31, carbs: 0, fat: 3.6 },
  { name: 'Riz cuit', serving: '100 g', kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 },
  { name: 'Pâtes cuites', serving: '100 g', kcal: 158, protein: 5.8, carbs: 30.9, fat: 0.9 },
  { name: 'Banane', serving: '1 pièce', kcal: 105, protein: 1.3, carbs: 27, fat: 0.4 },
  { name: 'Pomme', serving: '1 pièce', kcal: 95, protein: 0.5, carbs: 25, fat: 0.3 },
  { name: 'Pain complet', serving: '100 g', kcal: 247, protein: 13, carbs: 41, fat: 4.2 },
  { name: 'Huile d’olive', serving: '10 g', kcal: 90, protein: 0, carbs: 0, fat: 10 },
  { name: 'Whey', serving: '30 g', kcal: 120, protein: 24, carbs: 3, fat: 2 },
  { name: 'Chocolat noir', serving: '20 g', kcal: 120, protein: 1.6, carbs: 6, fat: 9 },
]

export function todayKey() { return new Date().toISOString().slice(0, 10) }
export function loadLocalMeals() {
  try { return JSON.parse(localStorage.getItem('endura:nutrition') || '[]') } catch { return [] }
}
export function saveLocalMeals(rows) { localStorage.setItem('endura:nutrition', JSON.stringify(rows)) }
export function loadTargets() {
  try { return { ...DEFAULT_TARGETS, ...JSON.parse(localStorage.getItem('endura:nutrition-targets') || '{}') } } catch { return DEFAULT_TARGETS }
}
export function saveTargets(targets) { localStorage.setItem('endura:nutrition-targets', JSON.stringify(targets)) }
export function nutritionTotals(rows) {
  return rows.reduce((a, r) => ({ kcal: a.kcal + Number(r.kcal || 0), protein: a.protein + Number(r.protein_g || r.protein || 0), carbs: a.carbs + Number(r.carbs_g || r.carbs || 0), fat: a.fat + Number(r.fat_g || r.fat || 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 })
}
export function clampNumber(value, min = 0, max = 100000) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.min(max, Math.max(min, n))
}
