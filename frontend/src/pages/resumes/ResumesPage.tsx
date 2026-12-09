import {
  ArrowRight,
  BrainCircuit,
  Check,
  CheckCircle2,
  FileText,
  FileUp,
  Loader2,
  ScanText,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonStyles } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { useApp } from '@/store/AppContext'
import { cn, formatDate } from '@/lib/utils'

const steps = [
  { icon: UploadCloud, title: 'Upload seguro', text: 'O PDF fica privado no Supabase Storage.' },
  { icon: ScanText, title: 'Extração de texto', text: 'Lemos o conteúdo e dividimos em trechos.' },
  { icon: BrainCircuit, title: 'Análise com IA', text: 'Competências, experiências e lacunas.' },
  { icon: Sparkles, title: 'Contexto para entrevistas', text: 'Embeddings indexados no Pinecone.' },
]

export function ResumesPage() {
  const { resumes, addResume, deleteResume, setPrimaryResume, toast } = useApp()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    const result = addResume(file)
    if (!result.ok) {
      toast({ title: 'Não foi possível enviar', description: result.error, tone: 'error' })
      return
    }
    setUploading(file.name)
    toast({
      title: 'Currículo enviado',
      description: 'Estamos extraindo o texto e analisando com IA.',
      tone: 'info',
    })
    setTimeout(() => {
      setUploading(null)
      navigate(`/resumes/${result.id}`)
    }, 700)
  }

  const primary = resumes.find((resume) => resume.isPrimary) ?? resumes[0]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Base de conhecimento"
        title="Currículos"
        description="Envie seu currículo em PDF para que a IA entenda seu histórico e personalize cada entrevista."
        actions={
          <Button onClick={() => inputRef.current?.click()}>
            <FileUp className="size-4" />
            Enviar currículo
          </Button>
        }
      />
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(event) => {
          handleFiles(event.target.files)
          event.target.value = ''
        }}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          {primary && (
            <div className="anim-in relative overflow-hidden rounded-2xl border border-brand/25 bg-gradient-to-br from-brand/[0.13] via-surface to-surface p-5 sm:p-6">
              <div className="glow -right-16 -top-20 size-56 bg-brand/25" />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-brand/25 to-cyan-800/20 text-brand-soft">
                    <FileText className="size-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base font-semibold text-white">{primary.filename}</h2>
                      <Badge tone="brand" dot>
                        Principal
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11.5px] text-muted">
                      {primary.sizeKb} KB · enviado em {formatDate(primary.createdAt)} ·{' '}
                      {primary.analysis?.skills.length ?? 0} competências
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {primary.analysis?.skills.slice(0, 5).map((skill) => (
                        <span key={skill} className="rounded-md border border-line bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link to={`/resumes/${primary.id}`} className={buttonStyles('primary', 'sm')}>
                    Ver análise <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          <Card className="p-0">
            <div className="flex items-center justify-between px-5 pb-3 pt-5 sm:px-6">
              <div>
                <h3 className="font-display text-[15px] font-semibold text-slate-100">Seus documentos</h3>
                <p className="mt-0.5 text-[12px] text-muted">
                  {resumes.length} {resumes.length === 1 ? 'currículo enviado' : 'currículos enviados'}
                </p>
              </div>
              <Badge tone="neutral">PDF · até 10 MB</Badge>
            </div>

            {resumes.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="Nenhum currículo enviado"
                description="Envie um PDF para liberar a análise com IA e entrevistas personalizadas."
                action={<Button onClick={() => inputRef.current?.click()}>Enviar meu currículo</Button>}
              />
            ) : (
              <div className="divide-y divide-line">
                {resumes.map((resume) => (
                  <div
                    key={resume.id}
                    className="group flex flex-col gap-3 px-5 py-4 transition hover:bg-white/[0.02] sm:flex-row sm:items-center sm:px-6"
                  >
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-xl border',
                        resume.isPrimary
                          ? 'border-brand/25 bg-brand/10 text-brand-soft'
                          : 'border-line bg-white/[0.03] text-muted',
                      )}
                    >
                      <FileText className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/resumes/${resume.id}`}
                          className="truncate text-[13px] font-medium text-slate-100 transition hover:text-brand-soft"
                        >
                          {resume.filename}
                        </Link>
                        {resume.isPrimary && <Badge tone="brand">Principal</Badge>}
                        <Badge tone={resume.status === 'processed' ? 'ok' : resume.status === 'processing' ? 'warn' : 'danger'} dot>
                          {resume.status === 'processed' ? 'Analisado' : resume.status === 'processing' ? 'Processando' : 'Falhou'}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {resume.sizeKb} KB · {formatDate(resume.createdAt)}
                        {resume.analysis ? ` · ${resume.analysis.experiences.length} experiências` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {!resume.isPrimary && resume.status === 'processed' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPrimaryResume(resume.id)}
                          title="Definir como principal"
                        >
                          <Star className="size-3.5" /> Tornar principal
                        </Button>
                      )}
                      <Link to={`/resumes/${resume.id}`} className={buttonStyles('secondary', 'sm')}>
                        Abrir
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted hover:text-rose-300"
                        aria-label="Excluir currículo"
                        onClick={() => setDeleteTarget(resume.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-display text-[15px] font-semibold text-slate-100">Enviar novo currículo</h3>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              A IA lê o PDF e transforma em contexto para suas entrevistas. O arquivo fica privado.
            </p>

            <div
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setDragging(false)
                handleFiles(event.dataTransfer.files)
              }}
              onClick={() => inputRef.current?.click()}
              className={cn(
                'mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition',
                dragging
                  ? 'border-brand/60 bg-brand/10'
                  : 'border-line-strong bg-white/[0.02] hover:border-brand/40 hover:bg-brand/[0.04]',
              )}
            >
              {uploading ? (
                <>
                  <Loader2 className="size-7 animate-spin text-brand-soft" />
                  <p className="mt-3 max-w-full truncate text-[12px] font-medium text-slate-200">{uploading}</p>
                  <p className="mt-1 text-[10.5px] text-muted">Preparando análise…</p>
                </>
              ) : (
                <>
                  <span className="flex size-11 items-center justify-center rounded-xl border border-line-strong bg-white/[0.04] text-brand-soft">
                    <UploadCloud className="size-5" />
                  </span>
                  <p className="mt-3 text-[12.5px] font-medium text-slate-200">
                    Arraste seu PDF ou <span className="text-brand-soft">clique para escolher</span>
                  </p>
                  <p className="mt-1 text-[10.5px] text-muted">Somente PDF · máximo de 10 MB</p>
                </>
              )}
            </div>

            <div className="mt-4 space-y-2">
              {['Arquivo privado e criptografado', 'Você pode excluir a qualquer momento', 'Vetores removidos junto com o currículo'].map(
                (item) => (
                  <p key={item} className="flex items-center gap-2 text-[11px] text-muted">
                    <Check className="size-3.5 text-ok" /> {item}
                  </p>
                ),
              )}
            </div>
          </Card>

          <Card>
            <h3 className="font-display text-[15px] font-semibold text-slate-100">Como funciona</h3>
            <div className="mt-4 space-y-4">
              {steps.map((step, index) => (
                <div key={step.title} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className="flex size-8 items-center justify-center rounded-lg border border-line bg-white/[0.04] text-brand-soft">
                      <step.icon className="size-3.5" />
                    </span>
                    {index < steps.length - 1 && <span className="mt-1 h-full w-px bg-line" />}
                  </div>
                  <div className="pb-1">
                    <p className="text-[12.5px] font-medium text-slate-200">{step.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteResume(deleteTarget)
        }}
        title="Excluir este currículo?"
        description="O arquivo e os vetores associados serão removidos. Entrevistas já realizadas continuam no histórico."
        confirmLabel="Excluir currículo"
      />
    </div>
  )
}
