import {
  AtSign,
  BadgeCheck,
  Briefcase,
  Camera,
  FileText,
  Globe2,
  MapPin,
  Plus,
  Save,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonStyles } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { Field, Input, Textarea } from '@/components/ui/Form'
import { Progress } from '@/components/ui/Progress'
import { useApp } from '@/store/AppContext'
import { scoreTone } from '@/lib/utils'
import { GithubIcon, LinkedinIcon } from '@/components/ui/BrandIcons'

export function ProfilePage() {
  const { user, updateUser, resumes, interviews, toast } = useApp()
  const [draft, setDraft] = useState(user)
  const [skillInput, setSkillInput] = useState('')
  const [saving, setSaving] = useState(false)

  const primary = resumes.find((resume) => resume.isPrimary) ?? resumes[0]
  const suggestions = (primary?.analysis?.skills ?? []).filter((skill) => !draft.skills.includes(skill)).slice(0, 4)
  const completedScores = interviews
    .filter((interview) => interview.status === 'completed')
    .map((interview) => interview.overallScore ?? 0)
  const avg = completedScores.length
    ? Math.round(completedScores.reduce((sum, score) => sum + score, 0) / completedScores.length)
    : 0

  const completeness = Math.min(
    100,
    (draft.name ? 15 : 0) +
      (draft.headline ? 15 : 0) +
      (draft.bio ? 20 : 0) +
      (draft.location ? 10 : 0) +
      (draft.skills.length > 0 ? 20 : 0) +
      (draft.linkedin ? 10 : 0) +
      (primary?.analysis ? 10 : 0),
  )

  const addSkill = () => {
    const value = skillInput.trim()
    if (!value) return
    if (draft.skills.some((skill) => skill.toLowerCase() === value.toLowerCase())) {
      setSkillInput('')
      return
    }
    setDraft((prev) => ({ ...prev, skills: [...prev.skills, value] }))
    setSkillInput('')
  }

  const save = async () => {
    if (draft.name.trim().length < 3) {
      toast({ title: 'Nome inválido', description: 'Informe seu nome completo.', tone: 'error' })
      return
    }
    setSaving(true)
    const result = await updateUser(draft)
    setSaving(false)
    if (!result.ok) {
      toast({ title: 'Não foi possível salvar', description: result.error, tone: 'error' })
      return
    }
    toast({ title: 'Perfil atualizado', description: 'As próximas entrevistas usarão as novas informações.', tone: 'success' })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sua identidade profissional"
        title="Perfil"
        description="Essas informações ajudam a IA a contextualizar experiências e ajustar o tom da entrevista."
        actions={
          <Button onClick={save} loading={saving}>
            <Save className="size-4" /> Salvar alterações
          </Button>
        }
      />

      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface/60 p-5 sm:p-6">
        <div className="glow -right-20 -top-24 size-64 bg-brand/20" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar name={draft.name} size="xl" className="size-16 text-lg shadow-lg shadow-brand/20" />
              <button
                onClick={() => toast({ title: 'Foto de perfil', description: 'Upload de avatar disponível em breve.', tone: 'info' })}
                className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border-2 border-surface bg-surface-3 text-muted transition hover:text-white"
                aria-label="Alterar foto"
              >
                <Camera className="size-3.5" />
              </button>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-semibold tracking-tight text-white">{draft.name}</h2>
                <Badge tone="brand">
                  <BadgeCheck className="size-3" /> Perfil verificado
                </Badge>
              </div>
              <p className="mt-0.5 text-[12.5px] text-slate-300">{draft.headline}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                {draft.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" /> {draft.location}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <AtSign className="size-3" /> {draft.email}
                </span>
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 sm:gap-6">
            {[
              { label: 'Entrevistas', value: interviews.filter((i) => i.status === 'completed').length },
              { label: 'Nota média', value: avg },
              { label: 'Currículos', value: resumes.length },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-display text-xl font-semibold text-white">{stat.value}</p>
                <p className="text-[10px] uppercase tracking-wider text-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <div className="flex items-center gap-2">
            <UserRound className="size-4 text-brand-soft" />
            <h2 className="font-display text-[15px] font-semibold text-slate-100">Informações pessoais</h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nome completo">
              <Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </Field>
            <Field label="E-mail" hint="Gerenciado pela sua conta">
              <Input value={draft.email} disabled className="opacity-60" />
            </Field>
            <Field label="Cargo atual / headline">
              <Input
                value={draft.headline}
                placeholder="Ex.: Desenvolvedor Full Stack"
                onChange={(event) => setDraft({ ...draft, headline: event.target.value })}
              />
            </Field>
            <Field label="Localização">
              <Input
                value={draft.location}
                placeholder="Cidade, país"
                leading={<MapPin className="size-4" />}
                onChange={(event) => setDraft({ ...draft, location: event.target.value })}
              />
            </Field>
            <Field label="Telefone">
              <Input
                value={draft.phone ?? ''}
                placeholder="+55 11 99999-0000"
                onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
              />
            </Field>
            <Field label="Website">
              <Input
                value={draft.website ?? ''}
                placeholder="seusite.dev"
                leading={<Globe2 className="size-4" />}
                onChange={(event) => setDraft({ ...draft, website: event.target.value })}
              />
            </Field>
            <Field label="LinkedIn">
              <Input
                value={draft.linkedin ?? ''}
                placeholder="linkedin.com/in/voce"
                leading={<LinkedinIcon className="size-4" />}
                onChange={(event) => setDraft({ ...draft, linkedin: event.target.value })}
              />
            </Field>
            <Field label="GitHub">
              <Input
                value={draft.github ?? ''}
                placeholder="github.com/voce"
                leading={<GithubIcon className="size-4" />}
                onChange={(event) => setDraft({ ...draft, github: event.target.value })}
              />
            </Field>
          </div>

          <Field label="Sobre você" className="mt-4" hint="Use este espaço para contar seu objetivo e diferenciais.">
            <Textarea
              value={draft.bio}
              rows={4}
              placeholder="Conte brevemente sua trajetória, seus objetivos e o que você gosta de construir."
              onChange={(event) => setDraft({ ...draft, bio: event.target.value })}
            />
          </Field>

          <div className="mt-4">
            <p className="label">Competências</p>
            <div className="flex flex-wrap gap-1.5">
              {draft.skills.map((skill) => (
                <span
                  key={skill}
                  className="group inline-flex items-center gap-1.5 rounded-lg border border-brand/20 bg-brand/[0.08] px-2 py-1 text-[11px] font-medium text-brand-soft"
                >
                  {skill}
                  <button
                    onClick={() => setDraft((prev) => ({ ...prev, skills: prev.skills.filter((item) => item !== skill) }))}
                    className="rounded text-brand-soft/60 transition hover:text-white"
                    aria-label={`Remover ${skill}`}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <Input
                value={skillInput}
                placeholder="Adicionar competência…"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addSkill()
                  }
                }}
                onChange={(event) => setSkillInput(event.target.value)}
                className="max-w-xs"
              />
              <Button variant="secondary" size="md" onClick={addSkill} aria-label="Adicionar competência">
                <Plus className="size-4" />
              </Button>
            </div>
            {suggestions.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[10.5px] text-muted">Sugestões do currículo:</span>
                {suggestions.map((skill) => (
                  <button
                    key={skill}
                    onClick={() => setDraft((prev) => ({ ...prev, skills: [...prev.skills, skill] }))}
                    className="rounded-md border border-dashed border-line-strong px-2 py-0.5 text-[10.5px] text-muted transition hover:border-brand/40 hover:text-brand-soft"
                  >
                    + {skill}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-end border-t border-line pt-4">
            <Button onClick={save} loading={saving}>
              <Save className="size-4" /> Salvar alterações
            </Button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold text-slate-100">Completude do perfil</p>
              <span className="font-display text-sm font-semibold text-brand-soft">{completeness}%</span>
            </div>
            <Progress value={completeness} className="mt-2.5" />
            <div className="mt-3.5 space-y-2">
              {[
                { label: 'Dados básicos', done: Boolean(draft.name && draft.email) },
                { label: 'Headline profissional', done: Boolean(draft.headline) },
                { label: 'Resumo sobre você', done: Boolean(draft.bio) },
                { label: 'Competências adicionadas', done: draft.skills.length > 0 },
                { label: 'Currículo analisado', done: Boolean(primary?.analysis) },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-muted">{item.label}</span>
                  <span
                    className={`flex size-4 items-center justify-center rounded-full border text-[9px] ${
                      item.done ? 'border-ok/30 bg-ok/10 text-ok' : 'border-line text-muted/40'
                    }`}
                  >
                    {item.done ? '✓' : '·'}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-brand-soft" />
              <p className="text-[12.5px] font-semibold text-slate-100">Currículo vinculado</p>
            </div>
            {primary ? (
              <>
                <div className="mt-3 rounded-xl border border-line bg-surface-2/50 p-3">
                  <p className="truncate text-[11.5px] font-medium text-slate-200">{primary.filename}</p>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {primary.analysis?.skills.length ?? 0} competências ·{' '}
                    {primary.isPrimary ? 'principal' : 'secundário'}
                  </p>
                </div>
                <Link to={`/resumes/${primary.id}`} className={buttonStyles('secondary', 'sm', 'mt-3 w-full')}>
                  Ver análise
                </Link>
              </>
            ) : (
              <Link to="/resumes" className={buttonStyles('outline', 'sm', 'mt-3 w-full')}>
                Enviar currículo
              </Link>
            )}
          </Card>

          <Card className="border-brand/15 bg-brand/[0.03]">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-brand-soft" />
              <p className="text-[12.5px] font-semibold text-slate-100">Privacidade</p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Seu currículo e relatórios são privados. Nenhuma informação é compartilhada com recrutadores
              ou empresas sem o seu consentimento.
            </p>
            <Link to="/settings" className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-brand-soft hover:text-white">
              Gerenciar privacidade
            </Link>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <Briefcase className="size-4 text-muted" />
              <p className="text-[12.5px] font-semibold text-slate-100">Vínculo profissional</p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Perfil de demonstração. Dados salvos localmente no navegador.
            </p>
            {completedScores.length > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <Badge tone="ok">{scoreTone(avg).label}</Badge>
                <span className="text-[10.5px] text-muted">média em {completedScores.length} entrevistas</span>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
