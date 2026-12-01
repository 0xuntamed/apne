import { Home, Layers, Plus, Users } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const items = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/people', label: 'People', icon: Users, end: false },
  { to: '/groups', label: 'Groups', icon: Layers, end: false },
] as const

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[var(--safe-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                isActive ? 'text-brand' : 'text-muted'
              }`
            }
          >
            <Icon size={22} strokeWidth={2} />
            {label}
          </NavLink>
        ))}
        <NavLink
          to="/capture"
          className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-muted"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white">
            <Plus size={18} strokeWidth={2.5} />
          </span>
          Add
        </NavLink>
      </div>
    </nav>
  )
}
