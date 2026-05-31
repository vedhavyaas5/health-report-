import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Upload, FileText, TrendingUp,
  User, ShieldCheck, X, Activity
} from 'lucide-react'

const navItems = [
  { to: '/',        label: 'Dashboard',     icon: LayoutDashboard, end: true },
  { to: '/upload',  label: 'Upload Report', icon: Upload },
  { to: '/reports', label: 'My Reports',    icon: FileText },
  { to: '/trends',  label: 'Trends',        icon: TrendingUp },
  { to: '/profile', label: 'Profile',       icon: User },
]

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth()

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-600 border border-brand-100 shadow-sm dark:bg-brand-900/30 dark:text-brand-400 dark:border-brand-800'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
    }`

  return (
    <aside className={`
      fixed inset-y-0 left-0 z-30 w-64
      bg-white dark:bg-slate-900
      border-r border-slate-200 dark:border-slate-700/60
      flex flex-col transform transition-transform duration-200 shadow-xl
      lg:static lg:translate-x-0 lg:shadow-none
      ${open ? 'translate-x-0' : '-translate-x-full'}
    `}>
      {/* Logo */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-slate-100 dark:border-slate-700/60">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-blue-600 rounded-lg flex items-center justify-center shadow-sm">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="font-bold text-slate-900 dark:text-slate-100 text-sm leading-none">HealthLens</div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-0.5">AI ANALYZER</div>
          </div>
        </div>
        <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 mb-2">Main</p>
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onClose} className={linkClass}>
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}

        {user?.role === 'admin' && (
          <>
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 mb-2 mt-4">Admin</p>
            <NavLink to="/admin" onClick={onClose} className={linkClass}>
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
              Admin Dashboard
            </NavLink>
          </>
        )}

      </nav>

      {/* User footer */}
      <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate capitalize">{user?.role} · {user?.gender || 'Not set'}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
