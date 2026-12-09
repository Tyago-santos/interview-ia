import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { ResumesPage } from '@/pages/resumes/ResumesPage'
import { ResumeAnalysisPage } from '@/pages/resumes/ResumeAnalysisPage'
import { NewInterviewPage } from '@/pages/interviews/NewInterviewPage'
import { InterviewRoomPage } from '@/pages/interviews/InterviewRoomPage'
import { ReportPage } from '@/pages/reports/ReportPage'
import { HistoryPage } from '@/pages/history/HistoryPage'
import { ProfilePage } from '@/pages/profile/ProfilePage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { Logo } from '@/components/ui/Logo'
import { buttonStyles } from '@/components/ui/Button'

function NotFoundPage() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div className="bg-grid absolute inset-0 opacity-50" />
      <div className="glow left-1/2 top-1/3 size-72 -translate-x-1/2 bg-brand/20" />
      <div className="relative">
        <Logo className="justify-center" />
        <p className="mt-10 font-display text-7xl font-semibold tracking-tight text-white/10">404</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
          Página não encontrada
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
          O endereço que você tentou acessar não existe ou foi movido.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <Link to="/" className={buttonStyles('primary', 'md')}>
            <Compass className="size-4" /> Ir para o dashboard
          </Link>
          <button
            onClick={() => window.history.back()}
            className={buttonStyles('secondary', 'md')}
          >
            <ArrowLeft className="size-4" /> Voltar
          </button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/resumes" element={<ResumesPage />} />
        <Route path="/resumes/:id" element={<ResumeAnalysisPage />} />
        <Route path="/interviews" element={<Navigate to="/history" replace />} />
        <Route path="/interviews/new" element={<NewInterviewPage />} />
        <Route path="/interviews/:id/room" element={<InterviewRoomPage />} />
        <Route path="/interviews/:id/report" element={<ReportPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
