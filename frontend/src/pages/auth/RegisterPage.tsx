import { Check, Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Form'
import { useApp } from '@/store/AppContext'
import { cn } from '@/lib/utils'

const perks = [
  'Análise do currículo com IA',
  'Entrevistas que se adaptam às suas respostas',
  'Relatório com evidências e plano de estudo',
]

export function RegisterPage() {
  const { authenticated, register, toast } = useApp()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [terms, setTerms] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const strength = useMemo(() => {
    let score = 0
    if (password.length >= 8) score++
    if (/[A-Z]/.test(password)) score++
    if (/\d/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++
    return score
  }, [password])

  if (authenticated) return <Navigate to="/" replace />

  const strengthMeta = [
    { label: 'Muito fraca', color: 'bg-rose-400' },
    { label: 'Fraca', color: 'bg-orange-400' },
    { label: 'Razoável', color: 'bg-amber-400' },
    { label: 'Boa', color: 'bg-emerald-400' },
    { label: 'Forte', color: 'bg-cyan-400' },
  ][strength]

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (name.trim().length < 3) next.name = 'Informe seu nome completo.'
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Informe um e-mail válido.'
    if (password.length < 8) next.password = 'Use pelo menos 8 caracteres.'
    if (!terms) next.terms = 'Você precisa aceitar os termos para continuar.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    const result = await register({ name: name.trim(), email, password })
    if (!result.ok) {
      setLoading(false)
      toast({ title: 'Não foi possível criar a conta', description: result.error, tone: 'error' })
      return
    }
    toast({
      title: 'Conta criada com sucesso',
      description: 'Agora envie seu currículo para começar.',
      tone: 'success',
    })
    navigate('/')
  }

  return (
    <AuthLayout>
      <div className="anim-in">
        <h1 className="font-display text-[26px] font-semibold tracking-tight text-white">
          Crie sua conta gratuita
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Comece a treinar com entrevistas personalizadas em menos de 2 minutos.
        </p>

        <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
          <Field label="Nome completo" htmlFor="name" error={errors.name}>
            <Input
              id="name"
              autoComplete="name"
              placeholder="Seu nome"
              leading={<UserRound className="size-4" />}
              value={name}
              invalid={Boolean(errors.name)}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>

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
              autoComplete="new-password"
              placeholder="Mínimo de 8 caracteres"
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

          {password.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map((index) => (
                  <span
                    key={index}
                    className={cn(
                      'h-1 flex-1 rounded-full transition-colors',
                      index < strength ? strengthMeta.color : 'bg-white/10',
                    )}
                  />
                ))}
              </div>
              <span className="text-[10.5px] text-muted">{strengthMeta.label}</span>
            </div>
          )}

          <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-[12px] leading-relaxed text-muted">
            <input
              type="checkbox"
              checked={terms}
              onChange={(e) => setTerms(e.target.checked)}
              className="mt-0.5 size-3.5 rounded border-white/20 bg-white/5 accent-[#0d9488]"
            />
            <span>
              Concordo com os{' '}
              <button
                type="button"
                onClick={() => toast({ title: 'Termos de uso', description: 'Documento disponível na versão final.', tone: 'info' })}
                className="font-medium text-brand-soft hover:text-white"
              >
                Termos de uso
              </button>{' '}
              e a{' '}
              <button
                type="button"
                onClick={() => toast({ title: 'Política de privacidade', description: 'Tratamento de dados conforme a LGPD.', tone: 'info' })}
                className="font-medium text-brand-soft hover:text-white"
              >
                Política de privacidade
              </button>
              .
            </span>
          </label>
          {errors.terms && <p className="text-xs text-rose-300">{errors.terms}</p>}

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Criar minha conta
          </Button>
        </form>

        <ul className="mt-6 space-y-2">
          {perks.map((perk) => (
            <li key={perk} className="flex items-center gap-2.5 text-[12.5px] text-muted">
              <span className="flex size-4 items-center justify-center rounded-full bg-ok/15 text-emerald-300">
                <Check className="size-2.5" strokeWidth={3} />
              </span>
              {perk}
            </li>
          ))}
        </ul>

        <p className="mt-6 text-center text-[13px] text-muted">
          Já tem uma conta?{' '}
          <Link to="/login" className="font-medium text-brand-soft transition hover:text-white">
            Entrar
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
