import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  BookOpenCheck,
  Camera,
  ClipboardList,
  FileWarning,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorPlay,
  Moon,
  Settings,
  Sun,
  ShieldAlert,
  User,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import type { Role } from '../types'

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  roles: Role[]
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'faculty', 'student'] },
  { to: '/admin/students', label: 'Students', icon: Users, roles: ['admin'] },
  { to: '/admin/faculty', label: 'Faculty', icon: GraduationCap, roles: ['admin'] },
  { to: '/admin/examinations', label: 'Examinations', icon: BookOpenCheck, roles: ['admin'] },
  { to: '/monitoring', label: 'Live Monitoring', icon: MonitorPlay, roles: ['admin'] },
  { to: '/monitoring/faculty', label: 'Live Monitoring', icon: MonitorPlay, roles: ['faculty'] },
  { to: '/admin/ai-reports', label: 'AI Reports', icon: ShieldAlert, roles: ['admin'] },
  { to: '/admin/trust-analytics', label: 'Trust Analytics', icon: BarChart3, roles: ['admin'] },
  { to: '/admin/settings', label: 'Settings', icon: Settings, roles: ['admin'] },
  { to: '/faculty/exams/new', label: 'Create Exam', icon: ClipboardList, roles: ['faculty'] },
  { to: '/faculty/schedule', label: 'Schedule', icon: BookOpenCheck, roles: ['faculty'] },
  { to: '/faculty/students', label: 'Students', icon: Users, roles: ['faculty'] },
  { to: '/faculty/reports', label: 'Suspicious Reports', icon: FileWarning, roles: ['faculty'] },
  { to: '/faculty/results', label: 'Results & Analytics', icon: BarChart3, roles: ['faculty'] },
  { to: '/student/profile', label: 'Profile', icon: User, roles: ['student'] },
  { to: '/student/face-registration', label: 'Face Registration', icon: Camera, roles: ['student'] },
  { to: '/student/exams', label: 'My Examinations', icon: BookOpenCheck, roles: ['student'] },
  { to: '/student/results', label: 'Results', icon: ClipboardList, roles: ['student'] },
  { to: '/student/history', label: 'History', icon: History, roles: ['student'] },
]

const ROLE_HOME: Record<Role, string> = {
  admin: '/admin/dashboard',
  faculty: '/faculty/dashboard',
  student: '/student/dashboard',
}

export default function AppLayout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const items = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role))

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5 dark:border-slate-700">
        <GraduationCap className="h-6 w-6 text-primary-600" />
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">ExamAI</span>
        <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
          <X className="h-5 w-5 text-slate-500" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-3 dark:border-slate-700">
        <div className="mb-2 px-3 py-2">
          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{user?.name}</p>
          <p className="text-xs capitalize text-slate-500 dark:text-slate-400">{user?.role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-slate-200 bg-white lg:block dark:border-slate-700 dark:bg-slate-900">
        {sidebar}
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-60 bg-white dark:bg-slate-900">{sidebar}</aside>
        </div>
      )}

      <div className="flex flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur dark:border-slate-700 dark:bg-slate-900/80">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5 text-slate-600 dark:text-slate-300" />
          </button>
          <div className="flex-1" />
          <button
            onClick={toggleTheme}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </header>
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export { ROLE_HOME }
