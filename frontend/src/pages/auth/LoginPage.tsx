import { Eye, EyeOff, Lock, Mail, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Form'
import { LinkedinIcon } from '@/components/ui/BrandIcons'
import { USE_MOCKS } from '@/lib/api'
import { useApp } from '@/store/AppContext'

export function LoginPage() {
  const { authenticated, login, toast } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  if (authenticated) return <Navigate to="/" replace />

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const next: typeof errors = {}
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Informe um e-mail válido.'
    if (password.length < 6) next.password = 'A senha deve ter pelo menos 6 caracteres.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    const result = await login(email, password)
    if (!result.ok) {
      setLoading(false)
      toast({ title: 'Não foi possível entrar', description: result.error, tone: 'error' })
      return
    }
    toast({ title: 'Bem-vindo de volta!', description: 'Sua preparação continua de onde parou.', tone: 'success' })
    navigate('/')
  }

  const demoLogin = async () => {
    setLoading(true)
    const result = await login('lucas.almeida@email.com', 'demo1234')
    setLoading(false)
    if (!result.ok) {
      toast({ title: 'Conta de demonstração indisponível', description: result.error, tone: 'error' })
      return
    }
    toast({ title: 'Conta de demonstração carregada', tone: 'success' })
    navigate('/')
  }

  return (
    <AuthLayout>
      <div className="anim-in">
        <h1 className="font-display text-[26px] font-semibold tracking-tight text-white">
          Bem-vindo de volta
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Entre para continuar sua preparação e revisar seus resultados.
        </p>

        {location.state?.from && (
          <p className="mt-4 rounded-lg border border-brand/20 bg-brand/5 px-3 py-2 text-xs text-brand-soft">
            Faça login para acessar essa página.
          </p>
        )}

        <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
          <Field label="E-mail" htmlFor="email" error={errors.email}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="voce@email.com"
              leading={<Mail className="size-4" />}
              value={email}
              invalid={Boolean(errors.email)}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>

          <Field label="Senha" htmlFor="password" error={errors.password}>
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Sua senha"
              leading={<Lock className="size-4" />}
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-muted transition hover:text-slate-200"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              }
              value={password}
              invalid={Boolean(errors.password)}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          <div className="flex items-center justify-between pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-muted">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="size-3.5 rounded border-white/20 bg-white/5 accent-[#0d9488]"
              />
              Manter conectado
            </label>
            <button
              type="button"
              onClick={() => toast({ title: 'Recuperação de senha', description: 'Disponível na próxima versão do MVP.', tone: 'info' })}
              className="text-[12.5px] font-medium text-brand-soft transition hover:text-white"
            >
              Esqueci minha senha
            </button>
          </div>

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Entrar na plataforma
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-line" />
          <span className="text-[10px] uppercase tracking-widest text-muted/60">ou continue com</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="secondary"
            onClick={() => toast({ title: 'Login com Google', description: 'Integração OAuth disponível em breve.', tone: 'info' })}
          >
            <svg viewBox="0 0 48 48" className="size-4" aria-hidden>
              <path
                fill="#FFC107"
                d="M43.6 20.1H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z"
              />
              <path
                fill="#FF3D00"
                d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
              />
              <path
                fill="#4CAF50"
                d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
              />
              <path
                fill="#1976D2"
                d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"
              />
            </svg>
            Google
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast({ title: 'Login com LinkedIn', description: 'Integração OAuth disponível em breve.', tone: 'info' })}
          >
            <LinkedinIcon className="size-4 text-[#8ab4f8]" />
            LinkedIn
          </Button>
        </div>

        {USE_MOCKS && (
          <button
            onClick={demoLogin}
            className="group mt-4 flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-brand/30 bg-brand/[0.06] px-3.5 py-2.5 text-left transition hover:border-brand/50 hover:bg-brand/10"
          >
            <span className="flex items-center gap-2.5">
              <span className="flex size-7 items-center justify-center rounded-lg bg-brand/15 text-brand-soft">
                <Sparkles className="size-3.5" />
              </span>
              <span>
                <span className="block text-[12px] font-medium text-slate-200">Explorar conta de demonstração</span>
                <span className="block text-[10.5px] text-muted">Currículo, histórico e relatório prontos</span>
              </span>
            </span>
            <span className="text-[11px] font-medium text-brand-soft transition group-hover:text-white">Entrar →</span>
          </button>
        )}

        <p className="mt-7 text-center text-[13px] text-muted">
          Ainda não tem uma conta?{' '}
          <Link to="/register" className="font-medium text-brand-soft transition hover:text-white">
            Criar conta gratuita
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
