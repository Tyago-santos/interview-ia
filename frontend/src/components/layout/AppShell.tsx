import { Menu } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Logo } from '@/components/ui/Logo'
import { useApp } from '@/store/AppContext'

export function AppShell() {
  const { authenticated, ready } = useApp()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    setSidebarOpen(false)
  }, [location.pathname])

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted">
          <div className="size-8 animate-spin rounded-full border-2 border-line-strong border-t-brand" />
          <p className="text-[12px]">Restaurando sessão…</p>
        </div>
      </div>
    )
  }

  if (!authenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return (
    <div className="min-h-dvh">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-h-dvh flex-col lg:pl-[268px]">
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-canvas/85 px-4 backdrop-blur-xl lg:hidden">
          <Logo />
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-muted transition hover:bg-white/5 hover:text-white"
            aria-label="Abrir menu"
          >
            <Menu className="size-5" />
          </button>
        </div>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>

        <footer className="no-print border-t border-line/60 px-4 py-4 text-center text-[11px] text-muted/50 sm:px-8">
          InterviewAI · Simulação com IA para preparação de entrevistas. Avaliações são indicativas e não
          garantem aprovação em processos seletivos.
        </footer>
      </div>
    </div>
  )
}
