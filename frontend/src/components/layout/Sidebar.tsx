import {
  ArrowUpRight,
  ChevronRight,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { NavLink, Link } from 'react-router-dom'
import { useApp } from '@/store/AppContext'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from '@/components/ui/Logo'
import { Progress } from '@/components/ui/Progress'

const mainNav = [
  { to: '/', label: 'Visão geral', icon: LayoutDashboard, end: true },
  { to: '/resumes', label: 'Currículos', icon: FileText },
  { to: '/history', label: 'Histórico', icon: History },
]

const accountNav = [
  { to: '/profile', label: 'Perfil profissional', icon: UserRound },
  { to: '/settings', label: 'Configurações', icon: Settings },
]

function NavItem({
  to,
  label,
  icon: Icon,
  end,
  onNavigate,
}: {
  to: string
  label: string
  icon: typeof LayoutDashboard
  end?: boolean
  onNavigate?: () => void
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all duration-200',
          isActive
            ? 'bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
            : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-gradient-to-b from-brand-soft to-brand" />
          )}
          <Icon
            className={cn(
              'size-[18px] transition-colors',
              isActive ? 'text-brand-soft' : 'text-muted group-hover:text-slate-300',
            )}
            strokeWidth={isActive ? 2.1 : 1.8}
          />
          {label}
        </>
      )}
    </NavLink>
  )
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { logout, user } = useApp()

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col border-r border-line bg-surface/85 backdrop-blur-2xl transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Logo />
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted transition hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Fechar menu"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="px-4 pb-4">
          <Link
            to="/interviews/new"
            onClick={onClose}
            className="group relative flex w-full items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-brand to-cyan-700 px-3.5 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-brand/20 transition hover:brightness-110"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="size-4" />
              Nova entrevista
            </span>
            <ArrowUpRight className="size-4 opacity-70 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
          <div className="space-y-1">
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted/60">
              Principal
            </p>
            {mainNav.map((item) => (
              <NavItem key={item.to} {...item} onNavigate={onClose} />
            ))}
          </div>
          <div className="space-y-1">
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted/60">
              Conta
            </p>
            {accountNav.map((item) => (
              <NavItem key={item.to} {...item} onNavigate={onClose} />
            ))}
          </div>
        </nav>

        <div className="shrink-0 space-y-3 border-t border-line p-4">
          <div className="rounded-xl border border-line bg-gradient-to-br from-brand/[0.12] to-transparent p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold text-slate-100">Preparação semanal</p>
              <span className="text-[11px] font-medium text-brand-soft">3/5</span>
            </div>
            <Progress value={60} className="mt-2.5" />
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Mais 2 entrevistas para bater sua meta da semana.
            </p>
          </div>

          <Link
            to="/profile"
            onClick={onClose}
            className="group flex items-center gap-2.5 rounded-xl border border-line bg-white/[0.02] p-2 transition hover:border-line-strong hover:bg-white/[0.05]"
          >
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-slate-100">{user.name}</p>
              <p className="truncate text-[10px] text-muted">Plano Free · ver perfil</p>
            </div>
            <ChevronRight className="size-3.5 text-muted/60 transition group-hover:text-brand-soft" />
          </Link>

          <div className="flex items-center justify-between px-1">
            <p className="text-[10px] text-muted/50">InterviewAI · MVP v1.0</p>
            <button
              onClick={logout}
              className="rounded-md p-1 text-muted/60 transition hover:bg-white/5 hover:text-rose-300"
              aria-label="Sair da conta"
              title="Sair da conta"
            >
              <LogOut className="size-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
