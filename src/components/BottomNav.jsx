import { NavLink } from 'react-router-dom'

const items = [
  { to: '/', label: 'Accueil', icon: '⌂' },
  { to: '/nutrition', label: 'Nutrition', icon: '🍽' },
  { to: '/programme', label: 'Train', icon: '⚡' },
  { to: '/progression', label: 'Progress', icon: '↗' },
  { to: '/historique', label: 'Historique', icon: '◷' },
  { to: '/profil', label: 'Profil', icon: '●' },
]

export default function BottomNav() {
  return (
    <nav className="fixed z-40 bottom-0 left-0 right-0 bg-surface/90 backdrop-blur-xl border-t border-white/10 flex justify-around items-center px-2 pt-2 pb-[calc(0.55rem+env(safe-area-inset-bottom))]">
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `flex min-w-14 flex-col items-center gap-0.5 py-1 text-[10px] transition ${isActive ? 'text-ink' : 'text-ink/30'}`}>
          <span className="text-base leading-5">{item.icon}</span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
