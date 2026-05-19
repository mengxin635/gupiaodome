import { NavLink } from 'react-router-dom'
import { LayoutDashboard, LineChart, Star, GitCompare } from 'lucide-react'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: '市场概览' },
  { to: '/watchlist', icon: Star, label: '我的自选' },
  { to: '/compare', icon: GitCompare, label: '多股对比' },
]

export default function Sidebar() {
  return (
    <aside className="w-56 border-r border-[var(--border)] flex-shrink-0 h-screen sticky top-0 flex flex-col p-3 bg-[var(--card)]">
      <div className="mb-6 px-2 py-3">
        <div className="flex items-center gap-2">
          <LineChart size={24} className="text-[var(--primary)]" />
          <span className="font-bold text-lg">股票分析系统</span>
        </div>
      </div>
      <nav className="flex flex-col gap-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'hover:bg-[var(--muted)]'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
