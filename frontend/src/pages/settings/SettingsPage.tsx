import {
  Bell,
  ChevronRight,
  CreditCard,
  Database,
  Download,
  Globe2,
  KeyRound,
  Lock,
  LogOut,
  Palette,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Form'
import { Modal, ConfirmDialog } from '@/components/ui/Modal'
import { useApp } from '@/store/AppContext'
import { cn } from '@/lib/utils'

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-5 w-9 shrink-0 rounded-full border transition-colors',
        checked ? 'border-brand/50 bg-brand/70' : 'border-line-strong bg-white/10',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 size-3.5 rounded-full bg-white shadow transition-all',
          checked ? 'left-[18px]' : 'left-0.5',
        )}
      />
    </button>
  )
}

function Row({
  icon: Icon,
  title,
  description,
  action,
  children,
}: {
  icon: typeof Bell
  title: string
  description?: string
  action?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3 py-3.5">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-muted">
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-medium text-slate-200">{title}</p>
        {description && <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{description}</p>}
        {children}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function SettingsPage() {
  const { user, logout, toast } = useApp()
  const navigate = useNavigate()
  const [twoFactor, setTwoFactor] = useState(false)
  const [notifyReport, setNotifyReport] = useState(true)
  const [notifyTips, setNotifyTips] = useState(true)
  const [notifyProduct, setNotifyProduct] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [passwords, setPasswords] = useState({ current: '', next: '' })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Conta e preferências"
        title="Configurações"
        description="Gerencie segurança, notificações e seus dados na plataforma."
        actions={
          <Badge tone="brand">
            <Sparkles className="size-3" /> Plano Free
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-0">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-[14px] font-semibold text-slate-100">Conta</h2>
            <p className="text-[10.5px] text-muted">Informações de acesso e assinatura</p>
          </div>
          <div className="divide-y divide-line px-5">
            <Row icon={KeyRound} title={user.email} description="E-mail de acesso à conta" action={<Badge tone="ok">Verificado</Badge>} />
            <Row
              icon={CreditCard}
              title="Plano Free"
              description="3 entrevistas por mês · relatórios completos"
              action={
                <Button variant="soft" size="sm" onClick={() => toast({ title: 'Planos', description: 'Upgrade disponível na versão final do MVP.', tone: 'info' })}>
                  Ver planos <ChevronRight className="size-3" />
                </Button>
              }
            />
            <Row icon={LogOut} title="Sair de todos os dispositivos" description="Encerra sessões ativas em outros navegadores">
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 text-rose-300/90 hover:bg-danger/10 hover:text-rose-200"
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
              >
                Sair agora
              </Button>
            </Row>
          </div>
        </Card>

        <Card className="p-0">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-[14px] font-semibold text-slate-100">Segurança</h2>
            <p className="text-[10.5px] text-muted">Proteção da conta e dos seus documentos</p>
          </div>
          <div className="divide-y divide-line px-5">
            <Row icon={Lock} title="Senha" description="Última alteração há 3 meses">
              <Button variant="secondary" size="sm" className="mt-2" onClick={() => setPasswordOpen(true)}>
                Alterar senha
              </Button>
            </Row>
            <Row
              icon={ShieldCheck}
              title="Autenticação em dois fatores"
              description="Adicione uma camada extra de proteção ao entrar"
              action={<Toggle checked={twoFactor} onChange={setTwoFactor} label="Autenticação em dois fatores" />}
            />
            <Row
              icon={Shield}
              title="Sessões ativas"
              description="1 dispositivo · este navegador"
              action={<Badge tone="neutral">Atual</Badge>}
            />
            <Row
              icon={Database}
              title="Armazenamento privado"
              description="Arquivos acessíveis apenas via URLs assinadas"
              action={<Badge tone="ok" dot>Ativo</Badge>}
            />
          </div>
        </Card>

        <Card className="p-0">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-[14px] font-semibold text-slate-100">Notificações</h2>
            <p className="text-[10.5px] text-muted">Escolha o que você quer receber</p>
          </div>
          <div className="divide-y divide-line px-5">
            <Row
              icon={Bell}
              title="Relatórios de entrevista"
              description="Avisar quando um relatório estiver pronto"
              action={<Toggle checked={notifyReport} onChange={setNotifyReport} label="Relatórios" />}
            />
            <Row
              icon={Sparkles}
              title="Recomendações de estudo"
              description="Dicas personalizadas com base nas suas lacunas"
              action={<Toggle checked={notifyTips} onChange={setNotifyTips} label="Recomendações" />}
            />
            <Row
              icon={Bell}
              title="Novidades do produto"
              description="Recursos novos e melhorias da plataforma"
              action={<Toggle checked={notifyProduct} onChange={setNotifyProduct} label="Novidades" />}
            />
            <Row
              icon={Globe2}
              title="Idioma da interface"
              description="Português (Brasil)"
              action={
                <select className="h-8 rounded-lg border border-line bg-surface-2 px-2 text-[11px] text-slate-300 outline-none">
                  <option>Português (BR)</option>
                  <option>English (US)</option>
                  <option>Español</option>
                </select>
              }
            />
          </div>
        </Card>

        <Card className="p-0">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-[14px] font-semibold text-slate-100">Aparência e dados</h2>
            <p className="text-[10.5px] text-muted">Tema, exportação e privacidade</p>
          </div>
          <div className="divide-y divide-line px-5">
            <Row
              icon={Palette}
              title="Tema"
              description="Tema escuro otimizado para longas sessões"
              action={<Badge tone="brand">Escuro</Badge>}
            />
            <Row
              icon={Download}
              title="Exportar meus dados"
              description="Currículos, entrevistas e relatórios em JSON"
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toast({ title: 'Exportação solicitada', description: 'Em produção, você receberia um link por e-mail.', tone: 'info' })}
                >
                  Exportar
                </Button>
              }
            />
            <Row
              icon={Trash2}
              title="Excluir conta e dados"
              description="Remove currículos, vetores e todo o histórico permanentemente"
              action={
                <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                  Excluir
                </Button>
              }
            />
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center gap-2">
          <Database className="size-4 text-brand-soft" />
          <h2 className="font-display text-[14px] font-semibold text-slate-100">Integrações do ambiente</h2>
          <span className="ml-auto text-[10px] text-muted">status de demonstração</span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: 'Gemini', role: 'Modelo de linguagem', tone: 'ok' as const },
            { name: 'Pinecone', role: 'Busca vetorial', tone: 'ok' as const },
            { name: 'PostgreSQL', role: 'Dados estruturados', tone: 'ok' as const },
            { name: 'Supabase Storage', role: 'Arquivos privados', tone: 'ok' as const },
          ].map((integration) => (
            <div key={integration.name} className="rounded-xl border border-line bg-surface-2/50 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-medium text-slate-200">{integration.name}</p>
                <span className="size-1.5 rounded-full bg-ok" />
              </div>
              <p className="mt-0.5 text-[10px] text-muted">{integration.role}</p>
              <p className="mt-2 text-[9.5px] uppercase tracking-wider text-ok/80">conectado</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted/60">
          Chaves e segredos permanecem no backend. O frontend nunca acessa diretamente os provedores de IA
          ou o armazenamento privado.
        </p>
      </Card>

      <Modal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Alterar senha"
        description="Use uma senha forte com pelo menos 8 caracteres, números e símbolos."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setPasswordOpen(false)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (passwords.next.length < 8) {
                  toast({ title: 'Senha muito curta', description: 'Use pelo menos 8 caracteres.', tone: 'error' })
                  return
                }
                setPasswordOpen(false)
                setPasswords({ current: '', next: '' })
                toast({ title: 'Senha atualizada', tone: 'success' })
              }}
            >
              Salvar nova senha
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Field label="Senha atual">
            <Input
              type="password"
              value={passwords.current}
              placeholder="••••••••"
              onChange={(event) => setPasswords({ ...passwords, current: event.target.value })}
            />
          </Field>
          <Field label="Nova senha" hint="Mínimo de 8 caracteres.">
            <Input
              type="password"
              value={passwords.next}
              placeholder="••••••••"
              onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          logout()
          navigate('/login')
          toast({ title: 'Conta excluída', description: 'Todos os dados locais foram removidos desta sessão.', tone: 'info' })
        }}
        title="Excluir sua conta?"
        description="Currículos, vetores no Pinecone, entrevistas e relatórios serão removidos permanentemente. Esta ação não pode ser desfeita."
        confirmLabel="Excluir permanentemente"
      />

      <p className="px-1 text-center text-[10px] text-muted/50">
        InterviewAI MVP v1.0 · Frontend em React + TypeScript · Dados de demonstração armazenados localmente
      </p>
    </div>
  )
}
