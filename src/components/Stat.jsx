export default function Stat({ label, value, sub }) {
  return (
    <div className="bg-surface rounded-2xl p-4 border border-white/[0.06]">
      <p className="text-[10px] text-ink/35 uppercase tracking-[0.16em] mb-1">{label}</p>
      <p className="text-xl font-bold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-ink/35 mt-1">{sub}</p>}
    </div>
  )
}
