import { buildReport } from '@/lib/report'
import { buildPlan } from '@/lib/questions'
import type {
  AnswerEvaluation,
  Interview,
  InterviewType,
  LevelKey,
  AreaKey,
  Resume,
  ResumeAnalysis,
  User,
} from '@/types'

export const demoUser: User = {
  id: 'usr-001',
  name: 'Lucas Almeida',
  email: 'lucas.almeida@email.com',
  headline: 'Desenvolvedor Full Stack',
  location: 'São Paulo, Brasil',
  phone: '+55 11 98888-1234',
  bio: 'Desenvolvedor Full Stack com 4 anos de experiência construindo produtos digitais com Java, Spring Boot e React. Gosto de resolver problemas de ponta a ponta, com foco em qualidade e impacto para o usuário.',
  linkedin: 'linkedin.com/in/lucasalmeida',
  github: 'github.com/lucasalmeida',
  website: 'lucasalmeida.dev',
  skills: ['Java', 'Spring Boot', 'React', 'TypeScript', 'Node.js', 'PostgreSQL', 'AWS', 'Docker'],
}

const analysis: ResumeAnalysis = {
  summary:
    'Desenvolvedor Full Stack com 4 anos de experiência construindo aplicações web com Java, Spring Boot e React. Forte base em APIs REST, modelagem relacional e cloud (AWS). Atuação recente em squads ágeis, liderando entregas de integrações críticas e mentoria de pessoas desenvolvedoras júnior.',
  objective: 'Atuar como Desenvolvedor Full Stack Pleno em produtos de alto impacto.',
  skills: [
    'Java',
    'Spring Boot',
    'Spring Data JPA',
    'React',
    'TypeScript',
    'Node.js',
    'PostgreSQL',
    'Redis',
    'Docker',
    'AWS',
    'Git',
    'JUnit',
    'Jest',
    'Tailwind CSS',
  ],
  softSkills: ['Comunicação', 'Colaboração', 'Pensamento crítico', 'Aprendizado contínuo'],
  experiences: [
    {
      role: 'Desenvolvedor Full Stack',
      company: 'Nuvem Labs',
      period: '2023 — atual',
      location: 'São Paulo · Remoto',
      highlights: [
        'Liderou a migração de um monólito para microsserviços com Spring Boot e PostgreSQL, reduzindo a latência das APIs em 38%.',
        'Desenvolveu um dashboard em React + TypeScript utilizado por mais de 12 mil clientes.',
        'Implementou pipelines de CI/CD com GitHub Actions e testes automatizados (JUnit e Jest).',
      ],
    },
    {
      role: 'Desenvolvedor Backend Júnior',
      company: 'DataCore',
      period: '2021 — 2023',
      location: 'São Paulo',
      highlights: [
        'Construiu APIs REST com Java, Spring Data JPA e Redis para um produto de gestão financeira.',
        'Otimizou consultas SQL, reduzindo o tempo médio de resposta de 800 ms para 210 ms.',
        'Participou da criação do padrão de code review do time.',
      ],
    },
    {
      role: 'Estagiário de Desenvolvimento',
      company: 'Startup Orbit',
      period: '2020 — 2021',
      location: 'São Paulo',
      highlights: [
        'Apoiou o desenvolvimento de funcionalidades no front-end com React.',
        'Automatizou rotinas de suporte com scripts em Node.js.',
      ],
    },
  ],
  education: [
    {
      degree: 'Bacharelado em Ciência da Computação',
      school: 'Universidade de São Paulo (USP)',
      period: '2018 — 2022',
    },
  ],
  languages: [
    { name: 'Português', level: 'Nativo' },
    { name: 'Inglês', level: 'Avançado (C1)' },
  ],
  certifications: ['AWS Certified Cloud Practitioner — 2024', 'Oracle Java SE 11 Developer — 2022'],
  projects: [
    {
      name: 'DevMetrics',
      description: 'Dashboard open source que consolida métricas de repositórios via API do GitHub.',
    },
    {
      name: 'Entrevista Simulator',
      description: 'Protótipo de simulação de entrevistas usando LLM e busca semântica.',
    },
  ],
  gaps: ['Kubernetes em produção', 'Testes de carga', 'Arquitetura orientada a eventos'],
}

export const demoResumes: Resume[] = [
  {
    id: 'res-001',
    filename: 'lucas-almeida-cv.pdf',
    sizeKb: 248,
    createdAt: '2026-11-28T10:12:00.000Z',
    status: 'processed',
    isPrimary: true,
    analysis,
  },
  {
    id: 'res-002',
    filename: 'curriculo-2025.pdf',
    sizeKb: 190,
    createdAt: '2026-05-14T15:40:00.000Z',
    status: 'processed',
    analysis: {
      ...analysis,
      summary:
        'Versão anterior do currículo, com foco em backend Java. Ainda sem experiências de liderança e sem projetos recentes de full stack.',
      skills: ['Java', 'Spring Boot', 'PostgreSQL', 'Docker', 'Git'],
      experiences: analysis.experiences.slice(1),
      certifications: [],
    },
  },
]

const HIGH_TECH =
  'Na prática, eu penso nesse tema em três dimensões: conceito, contexto de uso e trade-offs. Em um projeto recente, utilizei esse conhecimento para reduzir o acoplamento entre serviços e ganhar previsibilidade nos testes. Por isso, antes de decidir, comparo alternativas e mensuro o impacto — por exemplo, tempo de resposta e custo de manutenção. O resultado foi uma solução mais simples de evoluir, com 30% menos retrabalho para o time.'
const MID_TECH =
  'Entendo esse conceito como um conjunto de boas práticas para manter o código organizado e facilitar a manutenção. Já utilizei em projetos da faculdade e no trabalho, principalmente quando precisei integrar partes diferentes do sistema. Acho que o principal benefício é reduzir o acoplamento, mas ainda preciso praticar mais os cenários de decisão.'
const LOW_TECH =
  'Acho que esse tema serve para organizar melhor o projeto e evitar problemas. Já ouvi falar bastante nas aulas, mas nunca aprofundei muito. Na prática, costumo seguir o padrão que o time já usa e pesquisar quando aparece alguma dúvida.'

const HIGH_BEHAVIOR =
  'Em 2024 eu liderei a migração de parte do monólito para microsserviços. O contexto era um time pequeno e um prazo apertado de oito semanas. Eu organizei o trabalho em entregas pequenas, alinhei as expectativas com produto e criei um checklist de testes. Como resultado, reduzimos a latência em 38% e conseguimos entregar sem incidentes críticos. O que faria diferente hoje é envolver o time de suporte mais cedo.'
const MID_BEHAVIOR =
  'No meu último projeto, eu fiquei responsável por uma integração importante com um parceiro. Tive algumas dificuldades de comunicação no começo, mas alinhei as expectativas em reuniões rápidas e consegui entregar o que estava planejado. Aprendi que documentar as decisões ajuda bastante, embora ainda queira melhorar a parte de negociação de prazos.'
const LOW_BEHAVIOR =
  'Já passei por uma situação parecida no trabalho. Tentei resolver conversando com as pessoas envolvidas e seguindo o que o time decidiu. No fim deu certo, mas não tenho muitos detalhes para contar porque faz um tempo. Acho que o mais importante foi manter a calma.'

function sampleAnswer(score: number, type: string) {
  if (type === 'behavioral') return score >= 78 ? HIGH_BEHAVIOR : score >= 62 ? MID_BEHAVIOR : LOW_BEHAVIOR
  return score >= 78 ? HIGH_TECH : score >= 62 ? MID_TECH : LOW_TECH
}

function feedbackFor(score: number, topic: string) {
  if (score >= 82)
    return `Resposta muito boa. Você explicou ${topic} com segurança, trouxe um exemplo concreto e conectou com o resultado.`
  if (score >= 65)
    return `Boa resposta. Os pontos centrais de ${topic} estão corretos, mas faltou um exemplo mais próximo da sua experiência real.`
  return `A resposta ficou superficial em ${topic}. Vale estruturar o conceito, citar um exemplo e explicar a decisão tomada.`
}

function evaluationFor(
  question: string,
  topic: string,
  type: AnswerEvaluation['type'],
  score: number,
): AnswerEvaluation {
  const strong = score >= 78
  const medium = score >= 62
  return {
    id: `ev-${topic}-${score}-${Math.random().toString(36).slice(2, 7)}`,
    question,
    answer: sampleAnswer(score, type),
    type,
    topic,
    score,
    strengths: strong
      ? [`Domínio dos conceitos de ${topic}`, 'Estrutura clara, com justificativas', 'Boa conexão entre teoria e prática']
      : medium
        ? ['Boa contextualização', 'Comunicação clara']
        : ['Objetividade', 'Transparência sobre o que não domina'],
    weaknesses: strong
      ? ['Poderia explorar trade-offs e cenários alternativos']
      : medium
        ? ['Faltou um exemplo prático com resultado concreto', 'Pouca profundidade nos trade-offs']
        : [
            `Poucos conceitos-chave de ${topic} citados`,
            'Resposta curta, com pouca profundidade',
            'Faltou um exemplo prático para sustentar o argumento',
          ],
    feedback: feedbackFor(score, topic),
  }
}

interface HistorySeed {
  id: string
  jobTitle: string
  area: AreaKey
  level: LevelKey
  type: InterviewType
  duration: 10 | 20 | 30
  date: string
  scores: number[]
}

const historySeeds: HistorySeed[] = [
  {
    id: 'int-2026-12-05',
    jobTitle: 'Desenvolvedor Full Stack Pleno',
    area: 'fullstack',
    level: 'mid',
    type: 'mixed',
    duration: 30,
    date: '2026-12-05T14:30:00.000Z',
    scores: [88, 84, 82, 90, 86, 88, 85, 84],
  },
  {
    id: 'int-2026-11-27',
    jobTitle: 'Engenheiro de Software Backend',
    area: 'backend',
    level: 'mid',
    type: 'technical',
    duration: 20,
    date: '2026-11-27T09:10:00.000Z',
    scores: [80, 76, 74, 80, 79, 79],
  },
  {
    id: 'int-2026-11-19',
    jobTitle: 'Desenvolvedor Frontend Júnior',
    area: 'frontend',
    level: 'junior',
    type: 'behavioral',
    duration: 10,
    date: '2026-11-19T19:45:00.000Z',
    scores: [75, 70, 68, 74],
  },
  {
    id: 'int-2026-11-11',
    jobTitle: 'Desenvolvedor Full Stack Pleno',
    area: 'fullstack',
    level: 'mid',
    type: 'technical',
    duration: 20,
    date: '2026-11-11T16:00:00.000Z',
    scores: [72, 65, 68, 70, 71, 67],
  },
  {
    id: 'int-2026-10-30',
    jobTitle: 'Analista de Dados',
    area: 'data',
    level: 'intern',
    type: 'mixed',
    duration: 10,
    date: '2026-10-30T11:20:00.000Z',
    scores: [64, 58, 62, 60],
  },
]

function makeHistory(seed: HistorySeed): Interview {
  const plan = buildPlan(seed.area, seed.type, seed.level, seed.scores.length)
  const evals = seed.scores.map((score, index) => {
    const question = plan[index] ?? plan[0]
    return evaluationFor(question.text, question.topic, question.type, score)
  })
  const report = buildReport(evals, plan.length, { generatedAt: seed.date })
  const started = new Date(new Date(seed.date).getTime() - 25 * 60 * 1000).toISOString()

  const messages: Interview['messages'] = [
    {
      id: `${seed.id}-m0`,
      role: 'interviewer',
      text: `Olá, Lucas! Sou a Ava, entrevistadora de IA do InterviewAI.`,
      at: started,
    },
    {
      id: `${seed.id}-m1`,
      role: 'interviewer',
      text: `Hoje vou conduzir uma entrevista ${seed.type === 'mixed' ? 'mista' : seed.type === 'technical' ? 'técnica' : 'comportamental'} para a vaga de ${seed.jobTitle}.`,
      at: started,
    },
  ]

  evals.forEach((evaluation, index) => {
    const at = new Date(new Date(started).getTime() + (index + 1) * 3 * 60 * 1000).toISOString()
    messages.push({
      id: `${seed.id}-q${index}`,
      role: 'interviewer',
      text: evaluation.question,
      at,
    })
    messages.push({
      id: `${seed.id}-a${index}`,
      role: 'candidate',
      text: evaluation.answer,
      at,
    })
  })

  messages.push({
    id: `${seed.id}-end`,
    role: 'interviewer',
    text: 'Encerramos por aqui! Obrigado pelo tempo e pelas respostas. Seu relatório está disponível.',
    at: seed.date,
  })

  return {
    id: seed.id,
    jobTitle: seed.jobTitle,
    area: seed.area,
    level: seed.level,
    type: seed.type,
    duration: seed.duration,
    status: 'completed',
    startedAt: started,
    finishedAt: seed.date,
    overallScore: report.overall,
    resumeId: 'res-001',
    messages,
    plan,
    currentIndex: plan.length - 1,
    currentQuestion: null,
    isFollowUp: false,
    followUpsUsed: [],
    evaluations: evals,
    report,
    finishedAnnounced: true,
  }
}

function makeInProgress(): Interview {
  const plan = buildPlan('backend', 'technical', 'mid', 6)
  const started = '2026-12-07T18:20:00.000Z'
  const firstAnswer =
    'Injeção de dependência é quando o container do Spring fornece as dependências de uma classe em vez de ela instanciar tudo sozinha. Isso reduz o acoplamento e facilita testes, porque eu posso injetar mocks. Costumo usar injeção por construtor para deixar as dependências explícitas.'
  const partial = evaluationFor(plan[0].text, plan[0].topic, plan[0].type, 82)
  partial.answer = firstAnswer

  return {
    id: 'int-in-progress',
    jobTitle: 'Engenheiro de Software Backend',
    area: 'backend',
    level: 'mid',
    type: 'technical',
    duration: 20,
    status: 'in_progress',
    startedAt: started,
    resumeId: 'res-001',
    messages: [
      {
        id: 'ip-m0',
        role: 'interviewer',
        text: 'Olá, Lucas! Sou a Ava, entrevistadora de IA do InterviewAI.',
        at: started,
      },
      {
        id: 'ip-m1',
        role: 'interviewer',
        text: 'Hoje vou conduzir uma entrevista técnica de 20 minutos para a vaga de Engenheiro de Software Backend, nível Pleno. Vamos começar.',
        at: started,
      },
      { id: 'ip-q1', role: 'interviewer', text: plan[0].text, at: started },
      { id: 'ip-a1', role: 'candidate', text: firstAnswer, at: started },
      {
        id: 'ip-m2',
        role: 'interviewer',
        text: 'Isso mesmo. Você trouxe acoplamento e testes com propriedade. Vamos avançar.',
        at: new Date(new Date(started).getTime() + 3 * 60 * 1000).toISOString(),
      },
      {
        id: 'ip-q2',
        role: 'interviewer',
        text: plan[1].text,
        at: new Date(new Date(started).getTime() + 3 * 60 * 1000).toISOString(),
      },
    ],
    plan,
    currentIndex: 1,
    currentQuestion: plan[1],
    isFollowUp: false,
    followUpsUsed: [],
    evaluations: [partial],
  }
}

export const demoInterviews: Interview[] = [...historySeeds.map(makeHistory), makeInProgress()].sort(
  (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
)

export const recommendations = [
  {
    id: 'rec-1',
    title: 'Aprofunde arquitetura orientada a eventos',
    reason: 'Aparece na descrição de vagas Pleno e ainda não há evidência no seu currículo.',
    tag: 'Lacuna identificada',
    minutes: 45,
    tone: 'warn' as const,
  },
  {
    id: 'rec-2',
    title: 'Pratique respostas com a técnica STAR',
    reason: 'Suas respostas comportamentais ganharam profundidade quando usaram contexto → ação → resultado.',
    tag: 'Comportamental',
    minutes: 20,
    tone: 'brand' as const,
  },
  {
    id: 'rec-3',
    title: 'Revise idempotência em APIs REST',
    reason: 'Tema recorrente em entrevistas técnicas e conectado às suas experiências com Spring Boot.',
    tag: 'Técnica',
    minutes: 30,
    tone: 'info' as const,
  },
]
