import type { InterviewType, QuestionPlan, QuestionType } from '@/types'

type Seed = Omit<QuestionPlan, 'id'>

const tech = (
  topic: string,
  difficulty: string,
  text: string,
  keywords: string[],
  followUp?: string,
): Seed => ({ topic, difficulty, text, keywords, followUp, type: 'technical' })

const behavior = (topic: string, text: string, keywords: string[], followUp?: string): Seed => ({
  topic,
  difficulty: 'comportamental',
  text,
  keywords,
  followUp,
  type: 'behavioral',
})

const backend: Seed[] = [
  tech(
    'Spring Boot',
    'intermediária',
    'Explique o que é injeção de dependência no Spring Boot e qual problema ela resolve na prática.',
    ['inversão', 'acoplamento', 'construtor', 'bean', 'container', 'teste', 'injeção'],
    'Como você decide entre injeção por construtor e injeção por campo? Cite uma consequência de cada escolha.',
  ),
  tech(
    'APIs REST',
    'intermediária',
    'Como você garantiria idempotência em um endpoint de criação de pedidos em uma API REST?',
    ['idempotência', 'chave', 'retry', 'duplicidade', 'idempotency-key', 'post', 'put'],
    'E se duas requisições idênticas chegarem ao mesmo tempo em servidores diferentes?',
  ),
  tech(
    'Banco de dados',
    'intermediária',
    'O que é um índice em banco de dados e em quais situações ele pode piorar o desempenho?',
    ['b-tree', 'leitura', 'escrita', 'custo', 'cardinalidade', 'consulta', 'índice'],
    'Como você investigaria uma consulta lenta em produção?',
  ),
  tech(
    'JVM',
    'avançada',
    'Como funciona o garbage collector da JVM e o que pode causar uma pausa longa?',
    ['heap', 'geração', 'coletor', 'g1', 'memória', 'pausa', 'referência'],
  ),
  tech(
    'Segurança',
    'intermediária',
    'Como você implementaria autenticação com JWT de forma segura em uma API?',
    ['token', 'expiração', 'refresh', 'assinatura', 'https', 'cookie', 'revogação'],
    'Como você lidaria com o logout e a revogação de um token antes do vencimento?',
  ),
  tech(
    'Arquitetura',
    'avançada',
    'Quais critérios você usaria para decidir entre um monolito modular e microsserviços?',
    ['complexidade', 'equipe', 'deploy', 'domínio', 'acoplamento', 'observabilidade'],
  ),
  tech(
    'Mensageria',
    'avançada',
    'Como você projetaria um consumidor de fila que precisa processar mensagens sem perder dados?',
    ['ack', 'retry', 'dead-letter', 'idempotência', 'ordem', 'partição'],
  ),
]

const frontendQuestions: Seed[] = [
  tech(
    'React',
    'intermediária',
    'Como funciona o ciclo de vida de um componente React e quando um efeito é executado novamente?',
    ['hook', 'useeffect', 'dependências', 'render', 'montagem', 'cleanup'],
    'Quais cuidados você toma para evitar loops infinitos em useEffect?',
  ),
  tech(
    'Estado',
    'intermediária',
    'Como você decide entre estado local, Context API e uma biblioteca de estado global?',
    ['escopo', 'prop drilling', 'complexidade', 'performance', 'contexto'],
  ),
  tech(
    'Performance',
    'avançada',
    'Uma listagem React está lenta com 10 mil itens. Como você investigaria e resolveria?',
    ['virtualização', 'memo', 'render', 'profiler', 'paginação', 'debounce'],
  ),
  tech(
    'CSS',
    'básica',
    'Explique as diferenças entre Flexbox e Grid e quando você escolhe cada um.',
    ['eixo', 'layout', 'grid', 'flex', 'responsivo', 'dimensão'],
  ),
  tech(
    'Web',
    'intermediária',
    'O que acontece, em alto nível, desde digitar uma URL até a página aparecer na tela?',
    ['dns', 'tcp', 'http', 'html', 'renderização', 'cache', 'tls'],
    'Onde o cache pode interferir nesse caminho?',
  ),
  tech(
    'Acessibilidade',
    'intermediária',
    'Como você garantiria acessibilidade em um modal construído do zero?',
    ['foco', 'aria', 'teclado', 'esc', 'leitor', 'contraste'],
  ),
]

const dataQuestions: Seed[] = [
  tech(
    'SQL',
    'intermediária',
    'Como você encontraria os clientes com maior receita acumulada nos últimos 12 meses?',
    ['group by', 'join', 'sum', 'filtro', 'data', 'having', 'window'],
  ),
  tech(
    'Estatística',
    'intermediária',
    'O que é significância estatística e por que ela não garante relevância prática?',
    ['p-valor', 'amostra', 'efeito', 'hipótese', 'tamanho', 'variância'],
  ),
  tech(
    'Machine Learning',
    'avançada',
    'Como você detectaria e trataria overfitting em um modelo de classificação?',
    ['validação', 'regularização', 'cross-validation', 'overfit', 'métrica', 'feature'],
  ),
  tech(
    'Pandas',
    'básica',
    'Como você lidaria com valores ausentes em um dataset antes de treinar um modelo?',
    ['imputação', 'nulo', 'mediana', 'outlier', 'drop', 'categoria'],
  ),
  tech(
    'Métricas',
    'intermediária',
    'Quando acurácia é uma métrica enganosa? Que alternativas você usaria?',
    ['desbalanceado', 'precisão', 'recall', 'f1', 'roc', 'auc'],
  ),
]

const aiQuestions: Seed[] = [
  tech(
    'RAG',
    'intermediária',
    'Como funciona uma arquitetura de RAG e quais são seus principais pontos de falha?',
    ['embedding', 'recuperação', 'chunk', 'vector', 'contexto', 'reranking', 'alucinação'],
  ),
  tech(
    'Embeddings',
    'intermediária',
    'O que são embeddings e por que a consistência do modelo entre indexação e consulta importa?',
    ['vetor', 'semântica', 'dimensão', 'modelo', 'distância', 'similaridade'],
  ),
  tech(
    'Avaliação de LLM',
    'avançada',
    'Como você avaliaria a qualidade de respostas de um LLM em produção?',
    ['métrica', 'golden set', 'humano', 'rubrica', 'regressão', 'alucinação'],
  ),
  tech(
    'LangGraph',
    'intermediária',
    'Quando faz sentido modelar um fluxo de agentes como grafo com estado em vez de um prompt único?',
    ['estado', 'nó', 'checkpoint', 'controle', 'determinístico', 'ciclo'],
  ),
  tech(
    'Segurança de IA',
    'avançada',
    'Como você protege um agente contra prompt injection vindo de documentos do usuário?',
    ['instrução', 'sanitização', 'permissão', 'contexto', 'validação', 'isolamento'],
  ),
]

const adminQuestions: Seed[] = [
  tech(
    'Gestão de processos',
    'intermediária',
    'Como você mapearia e priorizaria a melhoria de um processo operacional com gargalos?',
    ['fluxo', 'gargalo', 'indicador', 'mapeamento', 'prioridade', 'sipoc'],
  ),
  tech(
    'Indicadores',
    'intermediária',
    'Como definir KPIs que realmente orientem decisões e não apenas relatórios?',
    ['meta', 'mensurável', 'causa', 'vaidade', 'prazo', 'responsável'],
  ),
  tech(
    'Gestão de pessoas',
    'avançada',
    'Como você conduziria uma conversa de feedback com um colaborador de baixa performance?',
    ['escuta', 'evidência', 'plano', 'acompanhamento', 'empatia', 'meta'],
  ),
  tech(
    'Planejamento',
    'básica',
    'Como você estrutura um plano de ação para um projeto de 90 dias?',
    ['escopo', 'marco', 'risco', 'responsável', 'prazo', 'indicador'],
  ),
]

const accountingQuestions: Seed[] = [
  tech(
    'Conciliação',
    'intermediária',
    'Como você conduz uma conciliação contábil e trata diferenças não identificadas?',
    ['razão', 'extrato', 'divergência', 'ajuste', 'auditoria', 'documento'],
  ),
  tech(
    'Regimes',
    'básica',
    'Explique a diferença entre regime de competência e regime de caixa.',
    ['competência', 'caixa', 'receita', 'despesa', 'período', 'reconhecimento'],
  ),
  tech(
    'Fechamento',
    'intermediária',
    'Quais controles você aplicaria para garantir um fechamento mensal confiável?',
    ['checklist', 'provisão', 'reconciliação', 'prazo', 'revisão', 'controle'],
  ),
  tech(
    'Análise',
    'avançada',
    'Como você analisaria uma queda de margem bruta em três meses consecutivos?',
    ['custo', 'preço', 'mix', 'volume', 'variação', 'margem'],
  ),
]

const genericQuestions: Seed[] = [
  tech(
    'Resolução de problemas',
    'intermediária',
    'Conte sobre um problema complexo que você resolveu recentemente e como chegou à solução.',
    ['contexto', 'análise', 'alternativa', 'resultado', 'aprendizado', 'decisão'],
  ),
  tech(
    'Organização',
    'básica',
    'Como você organiza suas prioridades quando tem mais tarefas do que tempo disponível?',
    ['prioridade', 'impacto', 'prazo', 'planejamento', 'delegação', 'comunicação'],
  ),
  tech(
    'Colaboração',
    'intermediária',
    'Como você trabalha com pessoas que têm estilos de comunicação muito diferentes do seu?',
    ['escuta', 'adaptação', 'alinhamento', 'expectativa', 'feedback'],
  ),
  tech(
    'Melhoria contínua',
    'intermediária',
    'Descreva uma melhoria que você propôs e o impacto que ela gerou.',
    ['processo', 'métrica', 'impacto', 'proposta', 'adoção', 'resultado'],
  ),
]

const behavioral: Seed[] = [
  behavior(
    'Projetos',
    'Conte sobre um projeto de que você se orgulha. Qual foi seu papel e qual foi o resultado concreto?',
    ['contexto', 'papel', 'ação', 'resultado', 'equipe', 'impacto'],
    'Qual foi a parte mais difícil desse projeto e o que você faria diferente hoje?',
  ),
  behavior(
    'Conflitos',
    'Descreva uma situação de conflito com um colega ou liderança e como você lidou com ela.',
    ['escuta', 'conflito', 'acordo', 'comunicação', 'respeito', 'resultado'],
  ),
  behavior(
    'Prazos',
    'Conte sobre uma vez em que o prazo estava impossível. O que você fez?',
    ['prioridade', 'escopo', 'comunicação', 'negociação', 'risco', 'entrega'],
  ),
  behavior(
    'Erros',
    'Fale sobre um erro relevante que você cometeu. Como percebeu e o que mudou depois?',
    ['responsabilidade', 'aprendizado', 'correção', 'processo', 'transparência'],
  ),
  behavior(
    'Aprendizado',
    'Como você aprendeu uma tecnologia ou competência nova nos últimos seis meses?',
    ['prática', 'estudo', 'projeto', 'documentação', 'aplicação', 'rotina'],
  ),
  behavior(
    'Feedback',
    'Qual foi o feedback mais difícil que você já recebeu? Como reagiu?',
    ['escuta', 'mudança', 'autoconhecimento', 'ação', 'acompanhamento'],
  ),
  behavior(
    'Priorização',
    'Como você decide o que não fazer quando tudo parece urgente?',
    ['impacto', 'urgência', 'alinhamento', 'delegação', 'comunicação'],
  ),
  behavior(
    'Motivação',
    'O que te motiva no trabalho e que tipo de ambiente te faz performar melhor?',
    ['desafio', 'aprendizado', 'propósito', 'autonomia', 'colaboração', 'cultura'],
  ),
]

const pools: Record<string, Seed[]> = {
  backend,
  frontend: frontendQuestions,
  data: dataQuestions,
  ai: aiQuestions,
  admin: adminQuestions,
  accounting: accountingQuestions,
  other: genericQuestions,
}

function interleave(a: Seed[], b: Seed[]) {
  const out: Seed[] = []
  const max = Math.max(a.length, b.length)
  for (let i = 0; i < max; i++) {
    if (a[i]) out.push(a[i])
    if (b[i]) out.push(b[i])
  }
  return out
}

function levelDifficultyShift(level: string): (seed: Seed) => Seed {
  return (seed) => {
    if (seed.type !== 'technical') return seed
    if (level === 'intern' || level === 'junior') {
      return { ...seed, difficulty: seed.difficulty === 'avançada' ? 'intermediária' : seed.difficulty }
    }
    if (level === 'senior') {
      return { ...seed, difficulty: seed.difficulty === 'básica' ? 'intermediária' : seed.difficulty }
    }
    return seed
  }
}

export function buildPlan(
  area: string,
  type: InterviewType,
  level: string,
  total: number,
): QuestionPlan[] {
  const technical = area === 'fullstack' ? interleave(backend, frontendQuestions) : (pools[area] ?? genericQuestions)
  const turnIntoPlan = (seed: Seed, type: QuestionType, index: number): QuestionPlan => ({
    ...seed,
    type,
    id: `q-${Date.now()}-${index}`,
  })

  let seeds: Seed[]
  if (type === 'technical') seeds = technical.map(levelDifficultyShift(level))
  else if (type === 'behavioral') seeds = behavioral
  else seeds = interleave(technical.map(levelDifficultyShift(level)), behavioral)

  const unique = seeds.filter((seed, index, arr) => arr.findIndex((s) => s.text === seed.text) === index)
  return unique.slice(0, total).map((seed, i) => turnIntoPlan(seed, seed.type, i))
}
