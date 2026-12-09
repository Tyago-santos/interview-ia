import { QUESTIONS_BY_DURATION, levelLabel, typeLabel } from '@/lib/constants'
import { buildPlan } from '@/lib/questions'
import { buildReport, evaluateAnswer, scoreAnswer } from '@/lib/report'
import type {
  ChatMessage,
  Interview,
  InterviewConfig,
  QuestionPlan,
  ResumeAnalysis,
} from '@/types'

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`

const message = (role: ChatMessage['role'], text: string): ChatMessage => ({
  id: uid(),
  role,
  text,
  at: new Date().toISOString(),
})

export const INTERVIEWER = {
  name: 'Ava',
  role: 'Entrevistadora de IA',
  initials: 'AV',
}

export function startInterview(
  config: InterviewConfig,
  opts: { userName: string; resume?: ResumeAnalysis },
): Interview {
  const total = QUESTIONS_BY_DURATION[config.duration]
  const plan = buildPlan(config.area, config.type, config.level, total)
  const firstName = opts.userName.split(' ')[0]
  const resumeMention = opts.resume?.skills?.length
    ? ` Vi no seu currículo experiência com ${opts.resume.skills.slice(0, 3).join(', ')} — vou usar isso como ponto de partida.`
    : ''

  const first = plan[0]
  const now = new Date().toISOString()

  return {
    id: uid(),
    jobTitle: config.jobTitle || `Vaga em ${config.area}`,
    jobDescription: config.jobDescription,
    area: config.area,
    level: config.level,
    type: config.type,
    duration: config.duration,
    status: 'in_progress',
    startedAt: now,
    resumeId: config.resumeId,
    messages: [
      message(
        'interviewer',
        `Olá, ${firstName}! Sou a Ava, entrevistadora de IA do InterviewAI.`,
      ),
      message(
        'interviewer',
        `Hoje vou conduzir uma entrevista ${typeLabel(config.type).toLowerCase()} de ${config.duration} minutos para a vaga de ${config.jobTitle || config.area}, nível ${levelLabel(config.level)}.${resumeMention}`,
      ),
      message(
        'interviewer',
        'Funciona assim: eu faço uma pergunta por vez e ajusto o roteiro conforme suas respostas. Se algo chamar atenção, aprofundo antes de seguir. Você pode encerrar quando quiser — o progresso fica salvo automaticamente.',
      ),
      message('interviewer', `Vamos começar.\n\n${first.text}`),
    ],
    plan,
    currentIndex: 0,
    currentQuestion: first,
    isFollowUp: false,
    followUpsUsed: [],
    evaluations: [],
  }
}

function ackFor(score: number, matched: string[], topic: string, isFollowUp: boolean) {
  if (score >= 80) {
    return `Isso mesmo. ${matched.length ? `Você trouxe ${matched.slice(0, 2).join(' e ')} com propriedade.` : 'Você explicou com segurança.'} Vamos avançar.`
  }
  if (score >= 62) {
    return `Boa, obrigado. Registrei seu ponto sobre ${topic} e vou seguir para o próximo tema.`
  }
  if (isFollowUp) {
    return 'Obrigado por detalhar. Vou registrar essa resposta e seguir para o próximo tema.'
  }
  return 'Obrigado pela resposta. Vou puxar um pouco mais esse fio antes de seguir.'
}

export function answerInterview(interview: Interview, answerText: string): Interview {
  const current = interview.currentQuestion
  if (!current) return interview

  const answer = answerText.trim()
  const evaluation = evaluateAnswer(current, answer)
  const { matched } = scoreAnswer(current, answer)

  const next: Interview = {
    ...interview,
    messages: [...interview.messages, message('candidate', answer)],
    evaluations: [...interview.evaluations, evaluation],
  }

  const isLastMainQuestion = interview.currentIndex >= interview.plan.length - 1
  const canFollowUp =
    Boolean(current.followUp) &&
    !interview.isFollowUp &&
    !interview.followUpsUsed.includes(current.topic) &&
    evaluation.score < 64 &&
    !isLastMainQuestion

  if (canFollowUp) {
    const followUp: QuestionPlan = {
      ...current,
      id: `${current.id}-fu`,
      text: current.followUp!,
      difficulty: current.difficulty === 'básica' ? 'intermediária' : 'avançada',
    }
    next.messages.push(message('interviewer', ackFor(evaluation.score, matched, current.topic, true)))
    next.messages.push(message('interviewer', followUp.text))
    next.currentQuestion = followUp
    next.isFollowUp = true
    next.followUpsUsed = [...interview.followUpsUsed, current.topic]
    return next
  }

  const nextIndex = interview.currentIndex + 1
  const nextQuestion = interview.plan[nextIndex] ?? null

  if (nextQuestion) {
    next.messages.push(message('interviewer', ackFor(evaluation.score, matched, current.topic, false)))
    next.messages.push(message('interviewer', nextQuestion.text))
    next.currentQuestion = nextQuestion
    next.currentIndex = nextIndex
    next.isFollowUp = false
    return next
  }

  const report = buildReport(next.evaluations, interview.plan.length)
  next.messages.push(
    message(
      'interviewer',
      `Encerramos por aqui! Obrigado pelo tempo e pelas respostas — você concluiu ${next.evaluations.length} ${next.evaluations.length === 1 ? 'pergunta' : 'perguntas'}. Estou consolidando sua avaliação e o relatório já está disponível.`,
    ),
  )
  next.status = 'completed'
  next.finishedAt = new Date().toISOString()
  next.overallScore = report.overall
  next.report = report
  next.currentQuestion = null
  next.finishedAnnounced = true
  return next
}

export function finishInterviewEarly(interview: Interview): Interview {
  const report = buildReport(interview.evaluations, interview.plan.length)
  return {
    ...interview,
    messages: [
      ...interview.messages,
      message(
        'interviewer',
        'Sem problemas — encerramos aqui. Vou consolidar o que foi respondido até agora e gerar seu relatório parcial.',
      ),
    ],
    status: 'completed',
    finishedAt: new Date().toISOString(),
    overallScore: report.overall,
    report,
    currentQuestion: null,
    finishedAnnounced: true,
  }
}
