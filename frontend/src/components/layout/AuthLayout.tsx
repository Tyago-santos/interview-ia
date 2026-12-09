import { Quote, Sparkles, TrendingUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { Logo } from '@/components/ui/Logo'
import { Avatar } from '@/components/ui/Avatar'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10 sm:py-8">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
        <p className="text-center text-[11px] text-muted/50">
          © 2026 InterviewAI · Seus dados são tratados conforme a LGPD
        </p>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-line bg-surface/40 lg:flex lg:flex-col lg:justify-center lg:px-14 xl:px-20">
        <div className="bg-grid absolute inset-0 opacity-60" />
        <div className="glow -left-20 top-10 size-[380px] bg-brand/25" />
        <div className="glow bottom-0 right-0 size-[320px] bg-sand/10" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-[460px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-[11px] font-medium text-brand-soft">
            <Sparkles className="size-3.5" />
            Entrevistas que evoluem com você
          </span>

          <h2 className="mt-6 font-display text-[34px] font-semibold leading-[1.15] tracking-tight text-white">
            Chegue mais preparado.
            <br />
            <span className="text-gradient">Converse com uma IA que adapta</span> a entrevista à sua
            história.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
            Currículo analisado, perguntas personalizadas e feedback com evidências — para você treinar
            até a confiança virar naturalidade.
          </p>

          <div className="anim-in relative mt-8 rounded-2xl border border-line-strong bg-surface/80 p-4 shadow-2xl shadow-black/40 backdrop-blur-xl">
            <div className="flex items-center gap-3 border-b border-line pb-3">
              <Avatar name="Ava" size="sm" gradient={1} />
              <div className="flex-1">
                <p className="text-[12.5px] font-semibold text-slate-100">Ava · Entrevistadora IA</p>
                <p className="flex items-center gap-1.5 text-[10.5px] text-muted">
                  <span className="size-1.5 rounded-full bg-ok" />
                  Entrevista técnica · Full Stack Pleno
                </p>
              </div>
              <span className="rounded-full border border-line bg-white/[0.04] px-2 py-0.5 text-[10px] text-muted">
                ao vivo
              </span>
            </div>
            <div className="space-y-3 pt-3">
              <div className="flex gap-2.5">
                <Avatar name="Ava" size="sm" gradient={1} className="size-7 text-[9px]" />
                <p className="max-w-[85%] rounded-2xl rounded-tl-md border border-line bg-white/[0.04] px-3 py-2 text-[12px] leading-relaxed text-slate-300">
                  Vi que você trabalhou com Spring Boot. Como aplicaria injeção de dependência em um
                  cenário real?
                </p>
              </div>
              <div className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-tr-md bg-gradient-to-br from-brand/80 to-cyan-800/80 px-3 py-2 text-[12px] leading-relaxed text-white">
                  Usaria injeção por construtor para deixar as dependências explícitas e facilitar os
                  testes…
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <Avatar name="Ava" size="sm" gradient={1} className="size-7 text-[9px]" />
                <span className="flex items-center gap-1 rounded-2xl rounded-tl-md border border-line bg-white/[0.04] px-3 py-2.5">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="typing-dot size-1.5 rounded-full bg-brand-soft"
                      style={{ animationDelay: `${i * 0.16}s` }}
                    />
                  ))}
                </span>
                <span className="flex items-center gap-1 text-[10px] text-brand-soft/80">
                  <Sparkles className="size-3" /> adaptando próxima pergunta
                </span>
              </div>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-3 gap-3">
            {[
              { value: '+12 mil', label: 'entrevistas simuladas' },
              { value: '86%', label: 'sentem mais confiança' },
              { value: '4.9/5', label: 'avaliação média' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-line bg-white/[0.03] px-3 py-2.5">
                <p className="font-display text-lg font-semibold text-white">{stat.value}</p>
                <p className="mt-0.5 text-[10.5px] leading-tight text-muted">{stat.label}</p>
              </div>
            ))}
          </div>

          <figure className="mt-7 border-t border-line pt-5">
            <Quote className="size-4 text-brand/60" />
            <blockquote className="mt-2 text-[13px] leading-relaxed text-slate-300">
              “Treinei três vezes antes da entrevista final. O feedback mostrou exatamente onde eu
              estava sendo vaga — e isso mudou minhas respostas.”
            </blockquote>
            <figcaption className="mt-2.5 flex items-center gap-2 text-[11px] text-muted">
              <Avatar name="Mariana Souza" size="sm" gradient={2} className="size-6 text-[9px]" />
              Mariana S. · contratada como Desenvolvedora Júnior
              <TrendingUp className="ml-auto size-3.5 text-ok" />
            </figcaption>
          </figure>
        </div>
      </aside>
    </div>
  )
}
