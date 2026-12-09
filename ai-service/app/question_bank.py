from __future__ import annotations

import uuid

from .schemas import InterviewConfig, QuestionPlan, ResumeAnalysis
from .text import normalize

QUESTIONS_BY_DURATION = {10: 4, 20: 6, 30: 8}


def _tech(topic: str, difficulty: str, text: str, keywords: list[str], follow_up: str | None = None) -> dict:
    return {
        "topic": topic,
        "difficulty": difficulty,
        "text": text,
        "keywords": keywords,
        "follow_up": follow_up,
        "type": "technical",
    }


def _behavior(topic: str, text: str, keywords: list[str], follow_up: str | None = None) -> dict:
    return {
        "topic": topic,
        "difficulty": "comportamental",
        "text": text,
        "keywords": keywords,
        "follow_up": follow_up,
        "type": "behavioral",
    }


BACKEND = [
    _tech(
        "Spring Boot",
        "intermediária",
        "Explique o que é injeção de dependência no Spring Boot e qual problema ela resolve na prática.",
        ["inversão", "acoplamento", "construtor", "bean", "container", "teste", "injeção"],
        "Como você decide entre injeção por construtor e injeção por campo? Cite uma consequência de cada escolha.",
    ),
    _tech(
        "APIs REST",
        "intermediária",
        "Como você garantiria idempotência em um endpoint de criação de pedidos em uma API REST?",
        ["idempotência", "chave", "retry", "duplicidade", "idempotency-key", "post", "put"],
        "E se duas requisições idênticas chegarem ao mesmo tempo em servidores diferentes?",
    ),
    _tech(
        "Banco de dados",
        "intermediária",
        "O que é um índice em banco de dados e em quais situações ele pode piorar o desempenho?",
        ["b-tree", "leitura", "escrita", "custo", "cardinalidade", "consulta", "índice"],
        "Como você investigaria uma consulta lenta em produção?",
    ),
    _tech(
        "JVM",
        "avançada",
        "Como funciona o garbage collector da JVM e o que pode causar uma pausa longa?",
        ["heap", "geração", "coletor", "g1", "memória", "pausa", "referência"],
    ),
    _tech(
        "Segurança",
        "intermediária",
        "Como você implementaria autenticação com JWT de forma segura em uma API?",
        ["token", "expiração", "refresh", "assinatura", "https", "cookie", "revogação"],
        "Como você lidaria com o logout e a revogação de um token antes do vencimento?",
    ),
    _tech(
        "Arquitetura",
        "avançada",
        "Quais critérios você usaria para decidir entre um monolito modular e microsserviços?",
        ["complexidade", "equipe", "deploy", "domínio", "acoplamento", "observabilidade"],
    ),
    _tech(
        "Mensageria",
        "avançada",
        "Como você projetaria um consumidor de fila que precisa processar mensagens sem perder dados?",
        ["ack", "retry", "dead-letter", "idempotência", "ordem", "partição"],
    ),
]

FRONTEND = [
    _tech(
        "React",
        "intermediária",
        "Como funciona o ciclo de vida de um componente React e quando um efeito é executado novamente?",
        ["hook", "useeffect", "dependências", "render", "montagem", "cleanup"],
        "Quais cuidados você toma para evitar loops infinitos em useEffect?",
    ),
    _tech(
        "Estado",
        "intermediária",
        "Como você decide entre estado local, Context API e uma biblioteca de estado global?",
        ["escopo", "prop drilling", "complexidade", "performance", "contexto"],
    ),
    _tech(
        "Performance",
        "avançada",
        "Uma listagem React está lenta com 10 mil itens. Como você investigaria e resolveria?",
        ["virtualização", "memo", "render", "profiler", "paginação", "debounce"],
    ),
    _tech(
        "CSS",
        "básica",
        "Explique as diferenças entre Flexbox e Grid e quando você escolhe cada um.",
        ["eixo", "layout", "grid", "flex", "responsivo", "dimensão"],
    ),
    _tech(
        "Web",
        "intermediária",
        "O que acontece, em alto nível, desde digitar uma URL até a página aparecer na tela?",
        ["dns", "tcp", "http", "html", "renderização", "cache", "tls"],
        "Onde o cache pode interferir nesse caminho?",
    ),
    _tech(
        "Acessibilidade",
        "intermediária",
        "Como você garantiria acessibilidade em um modal construído do zero?",
        ["foco", "aria", "teclado", "esc", "leitor", "contraste"],
    ),
]

DATA = [
    _tech(
        "SQL",
        "intermediária",
        "Como você encontraria os clientes com maior receita acumulada nos últimos 12 meses?",
        ["group by", "join", "sum", "filtro", "data", "having", "window"],
    ),
    _tech(
        "Estatística",
        "intermediária",
        "O que é significância estatística e por que ela não garante relevância prática?",
        ["p-valor", "amostra", "efeito", "hipótese", "tamanho", "variância"],
    ),
    _tech(
        "Machine Learning",
        "avançada",
        "Como você detectaria e trataria overfitting em um modelo de classificação?",
        ["validação", "regularização", "cross-validation", "overfit", "métrica", "feature"],
    ),
    _tech(
        "Pandas",
        "básica",
        "Como você lidaria com valores ausentes em um dataset antes de treinar um modelo?",
        ["imputação", "nulo", "mediana", "outlier", "drop", "categoria"],
    ),
    _tech(
        "Métricas",
        "intermediária",
        "Quando acurácia é uma métrica enganosa? Que alternativas você usaria?",
        ["desbalanceado", "precisão", "recall", "f1", "roc", "auc"],
    ),
]

AI = [
    _tech(
        "RAG",
        "intermediária",
        "Como funciona uma arquitetura de RAG e quais são seus principais pontos de falha?",
        ["embedding", "recuperação", "chunk", "vector", "contexto", "reranking", "alucinação"],
    ),
    _tech(
        "Embeddings",
        "intermediária",
        "O que são embeddings e por que a consistência do modelo entre indexação e consulta importa?",
        ["vetor", "semântica", "dimensão", "modelo", "distância", "similaridade"],
    ),
    _tech(
        "Avaliação de LLM",
        "avançada",
        "Como você avaliaria a qualidade de respostas de um LLM em produção?",
        ["métrica", "golden set", "humano", "rubrica", "regressão", "alucinação"],
    ),
    _tech(
        "LangGraph",
        "intermediária",
        "Quando faz sentido modelar um fluxo de agentes como grafo com estado em vez de um prompt único?",
        ["estado", "nó", "checkpoint", "controle", "determinístico", "ciclo"],
    ),
    _tech(
        "Segurança de IA",
        "avançada",
        "Como você protege um agente contra prompt injection vindo de documentos do usuário?",
        ["instrução", "sanitização", "permissão", "contexto", "validação", "isolamento"],
    ),
]

ADMIN = [
    _tech(
        "Gestão de processos",
        "intermediária",
        "Como você mapearia e priorizaria a melhoria de um processo operacional com gargalos?",
        ["fluxo", "gargalo", "indicador", "mapeamento", "prioridade", "sipoc"],
    ),
    _tech(
        "Indicadores",
        "intermediária",
        "Como definir KPIs que realmente orientem decisões e não apenas relatórios?",
        ["meta", "mensurável", "causa", "vaidade", "prazo", "responsável"],
    ),
    _tech(
        "Gestão de pessoas",
        "avançada",
        "Como você conduziria uma conversa de feedback com um colaborador de baixa performance?",
        ["escuta", "evidência", "plano", "acompanhamento", "empatia", "meta"],
    ),
    _tech(
        "Planejamento",
        "básica",
        "Como você estrutura um plano de ação para um projeto de 90 dias?",
        ["escopo", "marco", "risco", "responsável", "prazo", "indicador"],
    ),
]

ACCOUNTING = [
    _tech(
        "Conciliação",
        "intermediária",
        "Como você conduz uma conciliação contábil e trata diferenças não identificadas?",
        ["razão", "extrato", "divergência", "ajuste", "auditoria", "documento"],
    ),
    _tech(
        "Regimes",
        "básica",
        "Explique a diferença entre regime de competência e regime de caixa.",
        ["competência", "caixa", "receita", "despesa", "período", "reconhecimento"],
    ),
    _tech(
        "Fechamento",
        "intermediária",
        "Quais controles você aplicaria para garantir um fechamento mensal confiável?",
        ["checklist", "provisão", "reconciliação", "prazo", "revisão", "controle"],
    ),
    _tech(
        "Análise",
        "avançada",
        "Como você analisaria uma queda de margem bruta em três meses consecutivos?",
        ["custo", "preço", "mix", "volume", "variação", "margem"],
    ),
]

GENERIC = [
    _tech(
        "Resolução de problemas",
        "intermediária",
        "Conte sobre um problema complexo que você resolveu recentemente e como chegou à solução.",
        ["contexto", "análise", "alternativa", "resultado", "aprendizado", "decisão"],
    ),
    _tech(
        "Organização",
        "básica",
        "Como você organiza suas prioridades quando tem mais tarefas do que tempo disponível?",
        ["prioridade", "impacto", "prazo", "planejamento", "delegação", "comunicação"],
    ),
    _tech(
        "Colaboração",
        "intermediária",
        "Como você trabalha com pessoas que têm estilos de comunicação muito diferentes do seu?",
        ["escuta", "adaptação", "alinhamento", "expectativa", "feedback"],
    ),
    _tech(
        "Melhoria contínua",
        "intermediária",
        "Descreva uma melhoria que você propôs e o impacto que ela gerou.",
        ["processo", "métrica", "impacto", "proposta", "adoção", "resultado"],
    ),
]

BEHAVIORAL = [
    _behavior(
        "Projetos",
        "Conte sobre um projeto de que você se orgulha. Qual foi seu papel e qual foi o resultado concreto?",
        ["contexto", "papel", "ação", "resultado", "equipe", "impacto"],
        "Qual foi a parte mais difícil desse projeto e o que você faria diferente hoje?",
    ),
    _behavior(
        "Conflitos",
        "Descreva uma situação de conflito com um colega ou liderança e como você lidou com ela.",
        ["escuta", "conflito", "acordo", "comunicação", "respeito", "resultado"],
    ),
    _behavior(
        "Prazos",
        "Conte sobre uma vez em que o prazo estava impossível. O que você fez?",
        ["prioridade", "escopo", "comunicação", "negociação", "risco", "entrega"],
    ),
    _behavior(
        "Erros",
        "Fale sobre um erro relevante que você cometeu. Como percebeu e o que mudou depois?",
        ["responsabilidade", "aprendizado", "correção", "processo", "transparência"],
    ),
    _behavior(
        "Aprendizado",
        "Como você aprendeu uma tecnologia ou competência nova nos últimos seis meses?",
        ["prática", "estudo", "projeto", "documentação", "aplicação", "rotina"],
    ),
    _behavior(
        "Feedback",
        "Qual foi o feedback mais difícil que você já recebeu? Como reagiu?",
        ["escuta", "mudança", "autoconhecimento", "ação", "acompanhamento"],
    ),
    _behavior(
        "Priorização",
        "Como você decide o que não fazer quando tudo parece urgente?",
        ["impacto", "urgência", "alinhamento", "delegação", "comunicação"],
    ),
    _behavior(
        "Motivação",
        "O que te motiva no trabalho e que tipo de ambiente te faz performar melhor?",
        ["desafio", "aprendizado", "propósito", "autonomia", "colaboração", "cultura"],
    ),
]

POOLS = {
    "backend": BACKEND,
    "frontend": FRONTEND,
    "data": DATA,
    "ai": AI,
    "admin": ADMIN,
    "accounting": ACCOUNTING,
    "other": GENERIC,
}


def _interleave(first: list[dict], second: list[dict]) -> list[dict]:
    output: list[dict] = []
    for index in range(max(len(first), len(second))):
        if index < len(first):
            output.append(first[index])
        if index < len(second):
            output.append(second[index])
    return output


def _level_shift(seed: dict, level: str) -> dict:
    if seed["type"] != "technical":
        return seed
    if level in {"intern", "junior"} and seed["difficulty"] == "avançada":
        return {**seed, "difficulty": "intermediária"}
    if level == "senior" and seed["difficulty"] == "básica":
        return {**seed, "difficulty": "intermediária"}
    return seed


def _relevance(seed: dict, skills: list[str], job_text: str) -> int:
    haystack = normalize(" ".join([seed["topic"], *seed["keywords"]]))
    score = 0
    for skill in skills:
        normalized = normalize(skill)
        if normalized and (normalized in haystack or any(part in haystack for part in normalized.split())):
            score += 3
    for token in normalize(job_text).split():
        if len(token) > 3 and token in haystack:
            score += 1
    return score


def build_plan(config: InterviewConfig, resume: ResumeAnalysis | None) -> list[QuestionPlan]:
    total = QUESTIONS_BY_DURATION[config.duration]
    skills = resume.skills if resume else []
    job_text = f"{config.job_title} {config.job_description}"

    if config.area == "fullstack":
        technical_pool = _interleave(BACKEND, FRONTEND)
    else:
        technical_pool = POOLS.get(config.area, GENERIC)

    technical_pool = [_level_shift(seed, config.level) for seed in technical_pool]
    technical_sorted = sorted(
        technical_pool,
        key=lambda seed: _relevance(seed, skills, job_text),
        reverse=True,
    )

    if len(technical_sorted) < total:
        extra = [seed for seed in GENERIC if seed["text"] not in {item["text"] for item in technical_sorted}]
        technical_sorted.extend(extra)

    if config.type == "technical":
        seeds = technical_sorted
    elif config.type == "behavioral":
        seeds = BEHAVIORAL
    else:
        seeds = _interleave(technical_sorted, BEHAVIORAL)

    unique_seeds: list[dict] = []
    seen: set[str] = set()
    for seed in seeds:
        if seed["text"] in seen:
            continue
        seen.add(seed["text"])
        unique_seeds.append(seed)

    return [
        QuestionPlan(
            id=f"q-{uuid.uuid4()}",
            text=seed["text"],
            topic=seed["topic"],
            type=seed["type"],
            difficulty=seed["difficulty"],
            keywords=seed["keywords"],
            follow_up=seed.get("follow_up"),
        )
        for seed in unique_seeds[:total]
    ]
