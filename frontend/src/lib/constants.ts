import type { AreaKey, Duration, InterviewType, LevelKey } from '@/types'

export const AREAS: Array<{ key: AreaKey; label: string; short: string }> = [
  { key: 'fullstack', label: 'Desenvolvimento Full Stack', short: 'Full Stack' },
  { key: 'backend', label: 'Backend', short: 'Backend' },
  { key: 'frontend', label: 'Frontend', short: 'Frontend' },
  { key: 'data', label: 'Ciência de Dados', short: 'Dados' },
  { key: 'ai', label: 'Inteligência Artificial', short: 'IA' },
  { key: 'admin', label: 'Administração', short: 'Administração' },
  { key: 'accounting', label: 'Contabilidade', short: 'Contabilidade' },
  { key: 'other', label: 'Outras áreas', short: 'Outra' },
]

export const LEVELS: Array<{ key: LevelKey; label: string; hint: string }> = [
  { key: 'intern', label: 'Estágio', hint: 'Primeiras experiências' },
  { key: 'junior', label: 'Júnior', hint: 'Até 2 anos de carreira' },
  { key: 'mid', label: 'Pleno', hint: 'Autonomia e profundidade' },
  { key: 'senior', label: 'Sênior', hint: 'Liderança técnica' },
]

export const TYPES: Array<{ key: InterviewType; label: string; hint: string }> = [
  { key: 'technical', label: 'Técnica', hint: 'Conceitos, prática e resolução de problemas' },
  { key: 'behavioral', label: 'Comportamental', hint: 'Histórias, soft skills e cultura' },
  { key: 'mixed', label: 'Mista', hint: 'Equilíbrio entre técnica e comportamento' },
]

export const DURATIONS: Array<{ value: Duration; label: string; questions: number }> = [
  { value: 10, label: '10 minutos', questions: 4 },
  { value: 20, label: '20 minutos', questions: 6 },
  { value: 30, label: '30 minutos', questions: 8 },
]

export const areaLabel = (key: AreaKey) => AREAS.find((a) => a.key === key)?.short ?? key
export const levelLabel = (key: LevelKey) => LEVELS.find((l) => l.key === key)?.label ?? key
export const typeLabel = (key: InterviewType) => TYPES.find((t) => t.key === key)?.label ?? key

export const QUESTIONS_BY_DURATION: Record<Duration, number> = { 10: 4, 20: 6, 30: 8 }
