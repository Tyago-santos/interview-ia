import type {
  AnswerEvaluation,
  InterviewReport,
  QuestionPlan,
  StudyTopic,
} from '@/types'
import { clamp } from '@/lib/utils'

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

const STRUCTURE_MARKERS = [
  'porque',
  'exemplo',
  'por isso',
  'portanto',
  'primeiro',
  'segundo',
  'na pratica',
  'quando',
  'entao',
  'implementei',
  'utilizei',
  'resultado',
  'consequencia',
  'trade-off',
  'tradeoff',
]

export function scoreAnswer(question: QuestionPlan, answer: string) {
  const text = normalize(answer)
  const length = answer.trim().length
  let score = 42

  if (length > 380) score += 14
  else if (length > 220) score += 11
  else if (length > 120) score += 7
  else if (length > 50) score += 2
  else score -= 14

  const matched = question.keywords.filter((keyword) => text.includes(normalize(keyword)))
  score += Math.min(matched.length, 4) * 7

  const structureHits = STRUCTURE_MARKERS.filter((marker) => text.includes(marker)).length
  score += Math.min(structureHits, 3) * 3

  if (/\d/.test(answer)) score += 3

  return {
    score: Math.round(clamp(score, 28, 96)),
    matched,
    structureHits,
  }
}

function pickStrengths(score: number, matched: string[], structureHits: number, topic: string) {
  const strengths: string[] = []
  if (matched.length >= 2) strengths.push(`Domínio dos conceitos de ${topic}`)
  if (structureHits >= 1) strengths.push('Estrutura clara, com justificativas')
  if (structureHits >= 2) strengths.push('Boa conexão entre teoria e prática')
  if (score >= 80) strengths.push('Segurança ao explicar o raciocínio')
  if (strengths.length === 0) strengths.push('Resposta objetiva e direta')
  return strengths.slice(0, 3)
}

function pickWeaknesses(
  score: number,
  matched: string[],
  length: number,
  topic: string,
  type: string,
) {
  const weaknesses: string[] = []
  if (length < 130) weaknesses.push('Resposta curta, com pouca profundidade')
  if (matched.length < 2) weaknesses.push(`Poucos conceitos-chave de ${topic} citados`)
  if (type === 'behavioral' && matched.length < 3)
    weaknesses.push('Narrativa sem resultado concreto (contexto → ação → resultado)')
  if (score < 65) weaknesses.push('Faltou um exemplo prático para sustentar o argumento')
  if (weaknesses.length === 0) weaknesses.push('Poderia explorar trade-offs e cenários alternativos')
  return weaknesses.slice(0, 3)
}

function buildFeedback(score: number, topic: string, matched: string[]) {
  if (score >= 82) {
    return `Resposta muito boa. Você cobriu ${matched.length ? matched.slice(0, 2).join(' e ') : 'os pontos centrais'} e conectou com a prática, o que demonstra domínio de ${topic}.`
  }
  if (score >= 65) {
    return `Boa resposta. Você trouxe os pontos centrais de ${topic}, mas um exemplo concreto do seu dia a dia deixaria a argumentação mais convincente.`
  }
  if (score >= 50) {
    return `A resposta ficou no nível conceitual. Em ${topic}, entrevistadores costumam buscar decisões, trade-offs e evidências de aplicação real.`
  }
  return `A resposta ainda está superficial para ${topic}. Vale estruturar melhor o conceito, citar um exemplo e explicar o impacto da decisão.`
}

export function evaluateAnswer(question: QuestionPlan, answer: string): AnswerEvaluation {
  const { score, matched, structureHits } = scoreAnswer(question, answer)
  return {
    id: `eval-${question.id}`,
    question: question.text,
    answer,
    type: question.type,
    topic: question.topic,
    score,
    strengths: pickStrengths(score, matched, structureHits, question.topic),
    weaknesses: pickWeaknesses(score, matched, answer.length, question.topic, question.type),
    feedback: buildFeedback(score, question.topic, matched),
  }
}

const PLAN_LIBRARY: Record<string, string[]> = {
  default: [
    'Revise o conceito e escreva uma explicação de 2 minutos em voz alta.',
    'Prepare um exemplo real (contexto, decisão e resultado) para usar em entrevistas.',
    'Pratique responder à pergunta com a técnica STAR (situação, tarefa, ação, resultado).',
  ],
  technical: [
    'Estude a documentação oficial e resuma os pontos principais em um mapa mental.',
    'Implemente um exemplo pequeno do conceito em um projeto pessoal.',
    'Resolva 3 exercícios práticos e compare sua solução com referências.',
  ],
}

function studyTopic(topic: string, score: number, type: string): StudyTopic {
  const priority: StudyTopic['priority'] = score < 55 ? 'alta' : score < 72 ? 'média' : 'baixa'
  return {
    topic,
    priority,
    why: `Seu desempenho neste tema ficou em ${Math.round(score)}%. É um ponto com espaço claro de evolução para o nível que você está mirando.`,
    actions:
      type === 'technical'
        ? PLAN_LIBRARY.technical
        : [
            'Monte 3 histórias reais usando a estrutura STAR.',
            'Grave sua resposta e avalie clareza, objetividade e resultado.',
            'Peça feedback a alguém com experiência em processos seletivos.',
          ],
  }
}

export function buildReport(
  evaluations: AnswerEvaluation[],
  totalQuestions: number,
  options?: { generatedAt?: string },
): InterviewReport {
  const scores = evaluations.map((e) => e.score)
  const overall = Math.round(scores.reduce((sum, s) => sum + s, 0) / Math.max(scores.length, 1))
  const technicalEvals = evaluations.filter((e) => e.type === 'technical')
  const behavioralEvals = evaluations.filter((e) => e.type === 'behavioral')
  const avg = (list: AnswerEvaluation[], fallback: number) =>
    list.length ? Math.round(list.reduce((sum, e) => sum + e.score, 0) / list.length) : fallback

  const technical = avg(technicalEvals, overall)
  const behavioral = avg(behavioralEvals, overall)
  const structureBonus = evaluations.filter((e) => e.strengths.join(' ').includes('Estrutura')).length
  const clarity = Math.round(clamp(overall * 0.97 + structureBonus * 1.5, 20, 98))
  const organization = Math.round(
    clamp(overall * 0.95 + Math.min(evaluations.length, 4) * 1.2, 20, 98),
  )

  const byTopic = new Map<string, { total: number; count: number; type: string }>()
  evaluations.forEach((e) => {
    const current = byTopic.get(e.topic) ?? { total: 0, count: 0, type: e.type }
    byTopic.set(e.topic, { total: current.total + e.score, count: current.count + 1, type: e.type })
  })
  const ranked = [...byTopic.entries()]
    .map(([topic, v]) => ({ topic, avg: v.total / v.count, type: v.type }))
    .sort((a, b) => b.avg - a.avg)

  const strengths = [...new Set(evaluations.flatMap((e) => e.strengths))].slice(0, 5)
  const improvements = [...new Set(evaluations.flatMap((e) => e.weaknesses))].slice(0, 5)

  const studyPlan = ranked
    .filter((item) => item.avg < 82)
    .slice(-4)
    .reverse()
    .map((item) => studyTopic(item.topic, item.avg, item.type))

  if (studyPlan.length === 0 && ranked.length > 0) {
    studyPlan.push(studyTopic(ranked[ranked.length - 1].topic, ranked[ranked.length - 1].avg, ranked[ranked.length - 1].type))
  }

  const best = ranked[0]
  const worst = ranked[ranked.length - 1]
  const summary =
    evaluations.length === 0
      ? 'A entrevista não teve respostas registradas, então não há evidências suficientes para uma avaliação.'
      : ranked.length === 1
        ? `Você concluiu ${evaluations.length} de ${totalQuestions} perguntas previstas, com foco em ${best.topic}. Como o recorte é curto, use este resultado como ponto de partida: na próxima simulação, avance pelos demais temas e traga exemplos concretos com decisões e resultados.`
        : `Você concluiu ${evaluations.length} de ${totalQuestions} perguntas previstas e demonstrou mais segurança em ${best.topic}. O ponto que mais limitou o resultado foi ${worst.topic}. No geral, as respostas mostram base consistente — o próximo passo é transformar conceito em evidência: exemplos concretos, decisões e resultados.`

  return {
    overall,
    technical,
    behavioral,
    clarity,
    organization,
    summary,
    answeredCount: evaluations.length,
    totalQuestions,
    strengths:
      strengths.length >= 3
        ? strengths
        : [...strengths, 'Comunicação clara', 'Postura colaborativa'].slice(0, 4),
    improvements:
      improvements.length >= 3
        ? improvements
        : [...improvements, 'Trazer exemplos mais concretos'].slice(0, 4),
    studyPlan,
    evaluations,
    generatedAt: options?.generatedAt ?? new Date().toISOString(),
  }
}
