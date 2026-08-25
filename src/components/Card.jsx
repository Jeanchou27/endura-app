export default function Card({ title, eyebrow, children, className = '' }) {
  return (
    <section className={`bg-surface rounded-2xl p-4 border border-white/[0.06] ${className}`}>
      {eyebrow && <p className="text-[10px] text-ink/35 uppercase tracking-[0.18em] mb-1">{eyebrow}</p>}
      {title && <h2 className="font-semibold text-lg mb-3">{title}</h2>}
      {children}
    </section>
  )
}
