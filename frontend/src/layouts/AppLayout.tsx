import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  BookOpenCheck,
  Camera,
  CheckCheck,
  ClipboardList,
  FileWarning,
  GraduationCap,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MonitorPlay,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldAlert,
  User,
  Users,
  X,
} from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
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
  { to: '/faculty/questions', label: 'Questions', icon: ListChecks, roles: ['faculty'] },
  { to: '/faculty/schedule', label: 'Schedule', icon: BookOpenCheck, roles: ['faculty'] },
  { to: '/faculty/students', label: 'Students', icon: Users, roles: ['faculty'] },
  { to: '/faculty/reports', label: 'Suspicious Reports', icon: FileWarning, roles: ['faculty'] },
  { to: '/faculty/results', label: 'Results & Analytics', icon: BarChart3, roles: ['faculty'] },
  { to: '/student/face-registration', label: 'Face Registration', icon: Camera, roles: ['student'] },
  { to: '/student/exams', label: 'My Examinations', icon: BookOpenCheck, roles: ['student'] },
  { to: '/student/results', label: 'Results', icon: ClipboardList, roles: ['student'] },
  { to: '/student/history', label: 'History', icon: History, roles: ['student'] },
  { to: '/student/profile', label: 'Profile', icon: User, roles: ['student'] },
]

const ROLE_HOME: Record<Role, string> = {
  admin: '/admin/dashboard',
  faculty: '/faculty/dashboard',
  student: '/student/dashboard',
}

const PAGE_TITLES: [RegExp, string][] = [
  [/^\/admin\/dashboard/, 'Dashboard'],
  [/^\/admin\/students/, 'Students'],
  [/^\/admin\/faculty/, 'Faculty'],
  [/^\/admin\/examinations/, 'Examinations'],
  [/^\/monitoring\/faculty/, 'Live Monitoring'],
  [/^\/monitoring/, 'Live Monitoring'],
  [/^\/admin\/ai-reports/, 'AI Reports'],
  [/^\/admin\/trust-analytics/, 'Trust Analytics'],
  [/^\/admin\/settings/, 'Settings'],
  [/^\/faculty\/dashboard/, 'Dashboard'],
  [/^\/faculty\/exams\/new/, 'Create Exam'],
  [/^\/faculty\/exams\/[^/]+\/questions/, 'Questions'],
  [/^\/faculty\/questions/, 'Questions'],
  [/^\/faculty\/schedule/, 'Schedule'],
  [/^\/faculty\/students/, 'Students'],
  [/^\/faculty\/reports/, 'Suspicious Reports'],
  [/^\/faculty\/results/, 'Results & Analytics'],
  [/^\/student\/dashboard/, 'Dashboard'],
  [/^\/student\/profile/, 'Profile'],
  [/^\/student\/face-registration/, 'Face Registration'],
  [/^\/student\/exams\/[^/]+\/take/, 'Exam in Progress'],
  [/^\/student\/exams\/[^/]+\/verify/, 'Face Verification'],
  [/^\/student\/exams\/[^/]+\/instructions/, 'Exam Instructions'],
  [/^\/student\/exams/, 'My Examinations'],
  [/^\/student\/results/, 'Results'],
  [/^\/student\/history/, 'History'],
]

function pageTitle(pathname: string): string {
  for (const [pattern, title] of PAGE_TITLES) {
    if (pattern.test(pathname)) return title
  }
  return 'Dashboard'
}

const ROLE_BG: Record<Role, string> = {
  admin: 'bg-gradient-to-b from-primary-50/80 via-white to-white',
  faculty: 'bg-gradient-to-b from-violet-50/80 via-white to-white',
  student: 'bg-gradient-to-b from-cyan-50/70 via-white to-white',
}

interface AppNotification {
  id: string
  title: string
  message: string
  read: boolean
  created_at: string
}

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [notifOpen, setNotifOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)

  const unreadCount = notifications.filter((n) => !n.read).length

  useEffect(() => {
    api.get<AppNotification[]>('/notifications/mine').then((r) => setNotifications(r.data)).catch(() => {})
    const t = setInterval(() => {
      api.get<AppNotification[]>('/notifications/mine').then((r) => setNotifications(r.data)).catch(() => {})
    }, 30000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const markRead = async (id: string) => {
    setNotifications((ns) => ns.map((n) => (n.id === id ? { ...n, read: true } : n)))
    try {
      await api.post(`/notifications/${id}/read`)
    } catch {}
  }

  const markAllRead = async () => {
    setNotifications((ns) => ns.map((n) => ({ ...n, read: true })))
    try {
      await api.post('/notifications/read-all')
    } catch {}
  }

  const items = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role))

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const renderSidebar = (mini: boolean) => (
    <div className="flex h-full flex-col">
      <div className={`flex h-16 items-center border-b border-white/10 ${mini ? 'justify-center px-2' : 'gap-2 px-5'}`}>
        <GraduationCap className="h-6 w-6 shrink-0 text-primary-400" />
        {!mini && <span className="text-sm font-semibold text-white">ExamAI</span>}
        <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
          <X className="h-5 w-5 text-slate-400" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden p-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to === '/dashboard' && user ? ROLE_HOME[user.role] : item.to}
            onClick={() => setSidebarOpen(false)}
            title={mini ? item.label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center rounded-lg py-2 text-sm font-medium transition-all duration-200 ${
                mini ? 'justify-center px-0' : 'gap-3 px-3'
              } ${
                isActive
                  ? 'bg-gradient-to-r from-primary-500/30 to-violet-500/20 text-white shadow-sm ring-1 ring-white/15 before:absolute before:left-0 before:top-1/2 before:h-6 before:w-1 before:-translate-y-1/2 before:rounded-r-full before:bg-gradient-to-b before:from-primary-300 before:to-violet-300'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!mini && item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        {mini ? (
          <button
            onClick={handleLogout}
            title="Sign out"
            className="flex w-full items-center justify-center rounded-lg py-2 text-slate-400 transition-colors hover:bg-red-500/15 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        ) : (
          <>
            <div className="mb-2 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-violet-600 text-xs font-bold text-white shadow-md">
                {user?.name?.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                <p className="text-[11px] font-medium capitalize text-primary-300">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-all hover:bg-red-500/15 hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-white dark:bg-slate-950">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-slate-800 bg-gradient-to-b from-slate-900 via-slate-800 to-primary-950 transition-[width] duration-300 ease-in-out lg:block ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-60 bg-gradient-to-b from-slate-900 via-slate-800 to-primary-950 transition-transform duration-300">
            {renderSidebar(false)}
          </aside>
        </div>
      )}

      <div
        className={`flex flex-1 flex-col transition-[padding] duration-300 ease-in-out ${
          collapsed ? 'lg:pl-16' : 'lg:pl-60'
        } ${user ? ROLE_BG[user.role] : 'bg-white'}`}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur dark:border-slate-700 dark:bg-slate-900/80">
          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            className="hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:block dark:text-slate-300 dark:hover:bg-slate-800"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>

          {/* Current page name */}
          <div className="hidden items-center gap-2 sm:flex">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {pageTitle(location.pathname)}
            </span>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            </span>
          </div>

          <div className="flex-1" />

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotifOpen((o) => !o)}
              className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Notifications"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Notifications</p>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline dark:text-primary-400"
                    >
                      <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No notifications yet
                    </p>
                  ) : (
                    notifications.slice(0, 15).map((n) => (
                      <button
                        key={n.id}
                        onClick={() => markRead(n.id)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                          n.read ? 'opacity-60' : ''
                        }`}
                      >
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-slate-300 dark:bg-slate-600' : 'bg-primary-500'}`} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {n.title}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500 dark:text-slate-400">
                            {n.message}
                          </span>
                          <span className="mt-1 block text-[11px] text-slate-400">
                            {new Date(n.created_at).toLocaleString()}
                          </span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User chip */}
          <div className="hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 dark:border-slate-700 dark:bg-slate-800/60 sm:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-violet-600 text-xs font-bold text-white">
              {user?.name?.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase() ?? 'U'}
            </span>
            <span className="leading-tight">
              <span className="block max-w-28 truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                {user?.name}
              </span>
              <span className="block text-[11px] capitalize text-slate-500 dark:text-slate-400">{user?.role}</span>
            </span>
          </div>

        </header>
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export { ROLE_HOME }
