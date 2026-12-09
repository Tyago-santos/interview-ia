export type AreaKey =
  | 'fullstack'
  | 'backend'
  | 'frontend'
  | 'data'
  | 'ai'
  | 'admin'
  | 'accounting'
  | 'other'

export type LevelKey = 'intern' | 'junior' | 'mid' | 'senior'
export type InterviewType = 'technical' | 'behavioral' | 'mixed'
export type Duration = 10 | 20 | 30
export type QuestionType = 'technical' | 'behavioral'
export type ResumeStatus = 'processed' | 'processing' | 'failed'
export type InterviewStatus = 'completed' | 'in_progress'

export interface User {
  id: string
  name: string
  email: string
  headline: string
  location: string
  bio: string
  phone?: string
  linkedin?: string
  github?: string
  website?: string
  skills: string[]
}

export interface Experience {
  role: string
  company: string
  period: string
  location?: string
  highlights: string[]
}

export interface Education {
  degree: string
  school: string
  period: string
}

export interface ResumeAnalysis {
  summary: string
  objective: string
  skills: string[]
  softSkills: string[]
  experiences: Experience[]
  education: Education[]
  languages: Array<{ name: string; level: string }>
  certifications: string[]
  projects: Array<{ name: string; description: string }>
  gaps: string[]
}

export interface Resume {
  id: string
  filename: string
  sizeKb: number
  createdAt: string
  status: ResumeStatus
  isPrimary: boolean
  analysis?: ResumeAnalysis
  error?: string
}

export interface ChatMessage {
  id: string
  role: 'interviewer' | 'candidate' | 'system'
  text: string
  at: string
}

export interface QuestionPlan {
  id: string
  text: string
  topic: string
  type: QuestionType
  difficulty: string
  keywords: string[]
  followUp?: string
}

export interface AnswerEvaluation {
  id: string
  question: string
  answer: string
  type: QuestionType
  topic: string
  score: number
  strengths: string[]
  weaknesses: string[]
  feedback: string
}

export interface StudyTopic {
  topic: string
  priority: 'alta' | 'média' | 'baixa'
  why: string
  actions: string[]
}

export interface InterviewReport {
  overall: number
  technical: number
  behavioral: number
  clarity: number
  organization: number
  summary: string
  answeredCount: number
  totalQuestions: number
  strengths: string[]
  improvements: string[]
  studyPlan: StudyTopic[]
  evaluations: AnswerEvaluation[]
  generatedAt: string
}

export interface Interview {
  id: string
  jobTitle: string
  jobDescription?: string
  area: AreaKey
  level: LevelKey
  type: InterviewType
  duration: Duration
  status: InterviewStatus
  startedAt: string
  finishedAt?: string
  overallScore?: number
  resumeId?: string
  messages: ChatMessage[]
  plan: QuestionPlan[]
  currentIndex: number
  currentQuestion: QuestionPlan | null
  isFollowUp: boolean
  followUpsUsed: string[]
  evaluations: AnswerEvaluation[]
  report?: InterviewReport
  finishedAnnounced?: boolean
}

export interface InterviewSummary {
  id: string
  jobTitle: string
  area: AreaKey
  level: LevelKey
  type: InterviewType
  duration: Duration
  status: InterviewStatus
  startedAt: string
  finishedAt?: string
  overallScore?: number
  answeredCount: number
}

export interface InterviewConfig {
  jobTitle: string
  jobDescription: string
  area: AreaKey
  level: LevelKey
  type: InterviewType
  duration: Duration
  resumeId?: string
}
