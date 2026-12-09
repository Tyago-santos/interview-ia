from __future__ import annotations

import re
from datetime import datetime, timezone

from .question_bank import QUESTIONS_BY_DURATION
from .schemas import (
    AnswerEvaluation,
    Education,
    Experience,
    InterviewReport,
    Language,
    Project,
    Project as ProjectModel,
    QuestionPlan,
    ResumeAnalysis,
    StudyTopic,
)
from .text import clip, normalize, strip_accents, unique

AREA_EXPECTATIONS = {
    "fullstack": ["Java", "Spring Boot", "React", "TypeScript", "SQL", "Docker", "AWS"],
    "backend": ["Java", "Spring Boot", "APIs REST", "PostgreSQL", "Docker", "AWS", "Testes automatizados"],
    "frontend": ["React", "TypeScript", "JavaScript", "CSS", "Testes automatizados", "Next.js"],
    "data": ["Python", "SQL", "Pandas", "Machine Learning", "Estatística", "Power BI"],
    "ai": ["Python", "LLM", "RAG", "Embeddings", "Pinecone", "LangChain"],
    "admin": ["Gestão de processos", "KPIs", "Excel", "Planejamento", "Gestão de pessoas"],
    "accounting": ["Contabilidade", "Conciliação", "IFRS", "Excel", "Auditoria"],
    "other": ["Comunicação", "Organização", "Resolução de problemas", "Trabalho em equipe"],
}

SKILL_PATTERNS = [
    "Spring Boot",
    "Spring Data JPA",
    "Node.js",
    "Next.js",
    "React",
    "React Native",
    "TypeScript",
    "JavaScript",
    "Java",
    "Kotlin",
    "Python",
    "Django",
    "FastAPI",
    "Flask",
    "Go",
    "Rust",
    "C#",
    ".NET",
    "PHP",
    "Laravel",
    "Ruby",
    "Rails",
    "Angular",
    "Vue",
    "Tailwind CSS",
    "HTML",
    "CSS",
    "Sass",
    "GraphQL",
    "REST",
    "APIs REST",
    "Microsserviços",
    "AWS",
    "Azure",
    "Google Cloud",
    "Docker",
    "Kubernetes",
    "Terraform",
    "CI/CD",
    "GitHub Actions",
    "Jenkins",
    "PostgreSQL",
    "MySQL",
    "MongoDB",
    "Redis",
    "Oracle",
    "SQL Server",
    "SQLite",
    "Elasticsearch",
    "Kafka",
    "RabbitMQ",
    "JUnit",
    "Jest",
    "Cypress",
    "Playwright",
    "Testes automatizados",
    "TDD",
    "Scrum",
    "Kanban",
    "Git",
    "Linux",
    "Pandas",
    "NumPy",
    "Scikit-learn",
    "TensorFlow",
    "PyTorch",
    "Machine Learning",
    "Deep Learning",
    "LLM",
    "RAG",
    "Embeddings",
    "Pinecone",
    "LangChain",
    "LangGraph",
    "Power BI",
    "Tableau",
    "Excel",
    "Spark",
    "Airflow",
    "dbt",
    "Estatística",
    "Contabilidade",
    "Conciliação",
    "IFRS",
    "Auditoria",
    "Gestão de processos",
    "KPIs",
    "Planejamento",
    "Gestão de pessoas",
]

SOFT_SKILL_PATTERNS = [
    "Comunicação",
    "Liderança",
    "Colaboração",
    "Trabalho em equipe",
    "Proatividade",
    "Resolução de problemas",
    "Pensamento crítico",
    "Adaptabilidade",
    "Empatia",
    "Organização",
    "Aprendizado contínuo",
    "Negociação",
    "Mentoria",
]

ROLE_RE = re.compile(
    r"desenvolvedor|desenvolvedora|engenheiro|engenheira|analista|estagiário|estagiária|estagiario|estagiaria|"
    r"designer|gerente|coordenador|coordenadora|consultor|consultora|assistente|especialista|tech lead|product manager",
    re.IGNORECASE,
)
EDU_RE = re.compile(
    r"universidade|faculdade|instituto|usp|unip|fiap|senac|puc|universit|escola superior|college|university",
    re.IGNORECASE,
)
PERIOD_RE = re.compile(
    r"(?P<period>(?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)\d{2}|atual|presente|o momento))",
    re.IGNORECASE,
)
METRIC_RE = re.compile(r"\d+\s*(?:%|ms|s\b|min|h\b|mil|milh|usuários|clientes|requests|rps|k\b)", re.IGNORECASE)
STRUCTURE_WORDS = [
    "porque",
    "então",
    "primeiro",
    "depois",
    "resultado",
    "impacto",
    "decidi",
    "implementei",
    "liderei",
    "consegui",
    "aprendi",
]


def _clean_line(line: str) -> str:
    return re.sub(r"^[\-•●▪◦*·\s]+", "", line).strip()


def _sentences(text: str, limit: int = 2) -> str:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return clip(" ".join(parts[:limit]), 480)


def _expectations_for(area: str | None) -> list[str]:
    return AREA_EXPECTATIONS.get(area or "other", AREA_EXPECTATIONS["other"])


def analyze_resume_text(text: str) -> ResumeAnalysis:
    lines = [_clean_line(line) for line in text.splitlines() if line.strip()]
    normalized_text = normalize(text)

    skills = [skill for skill in SKILL_PATTERNS if normalize(skill) in normalized_text]
    soft_skills = [skill for skill in SOFT_SKILL_PATTERNS if normalize(skill) in normalized_text]

    experiences: list[Experience] = []
    used_periods: set[str] = set()
    for index, line in enumerate(lines):
        match = PERIOD_RE.search(line)
        if not match or EDU_RE.search(line):
            continue
        period = match.group("period")
        if period in used_periods:
            continue
        used_periods.add(period)

        context = lines[max(0, index - 3) : index + 1]
        role_line = next((item for item in reversed(context) if ROLE_RE.search(item)), "")
        if not role_line:
            role_line = lines[index - 1] if index > 0 else "Experiência profissional"
        role = _clean_line(PERIOD_RE.sub("", role_line)).strip(" -–—|") or "Experiência profissional"

        company = ""
        for candidate in reversed(context):
            if candidate == role_line or PERIOD_RE.search(candidate) or ROLE_RE.search(candidate):
                continue
            if 3 <= len(candidate) <= 80:
                company = _clean_line(candidate).strip(" -–—|")
                break
        if not company:
            company = "Empresa não informada"

        highlights: list[str] = []
        for next_line in lines[index + 1 : index + 5]:
            if PERIOD_RE.search(next_line) or ROLE_RE.search(next_line) or EDU_RE.search(next_line):
                break
            if 20 <= len(next_line) <= 220:
                highlights.append(clip(next_line, 180))
            if len(highlights) == 3:
                break
        if not highlights:
            description = " ".join(context)
            if len(description) > 30:
                highlights.append(clip(description, 180))

        experiences.append(
            Experience(role=role, company=company, period=period, highlights=highlights)
        )
        if len(experiences) == 4:
            break

    education: list[Education] = []
    for index, line in enumerate(lines):
        if not EDU_RE.search(line):
            continue
        period_match = PERIOD_RE.search(line)
        period = period_match.group("period") if period_match else ""
        degree = _clean_line(PERIOD_RE.sub("", line)).strip(" -–—|")
        if not period and index + 1 < len(lines) and PERIOD_RE.search(lines[index + 1]):
            period = PERIOD_RE.search(lines[index + 1]).group("period")  # type: ignore[union-attr]
        school = degree
        if index > 0 and not EDU_RE.search(lines[index - 1]):
            candidate = lines[index - 1]
            if len(candidate) < 90:
                school = candidate
        education.append(Education(degree=degree, school=school, period=period or "Período não informado"))
        if len(education) == 2:
            break

    certifications: list[str] = []
    for line in lines:
        normalized = normalize(line)
        if any(token in normalized for token in ["certific", "certified", "aws", "azure", "google cloud", "scrum", "pmi", "oracle", "cisco"]):
            if 4 <= len(line) <= 140:
                certifications.append(clip(line, 120))
    certifications = unique(certifications)[:5]

    languages: list[Language] = []
    language_levels = {
        "português": "Nativo",
        "portugues": "Nativo",
        "inglês": "Avançado",
        "ingles": "Avançado",
        "espanhol": "Intermediário",
        "alemão": "Intermediário",
        "alemao": "Intermediário",
        "francês": "Intermediário",
        "frances": "Intermediário",
    }
    for line in lines:
        normalized = normalize(line)
        for name, default_level in language_levels.items():
            if name not in normalized:
                continue
            level = default_level
            for candidate in ["nativo", "fluente", "avançado", "avancado", "intermediário", "intermediario", "básico", "basico", "c1", "c2", "b2", "b1"]:
                if candidate in normalized:
                    level = candidate.replace("avancado", "avançado").replace("intermediario", "intermediário").replace("basico", "básico").title()
                    break
            languages.append(Language(name=name.title(), level=level))
            break
    languages = languages[:3]

    projects: list[Project] = []
    for index, line in enumerate(lines):
        normalized = normalize(line)
        if normalized in {"projetos", "projetos pessoais", "portfolio", "portfólio"}:
            for offset in range(1, 5):
                if index + offset >= len(lines):
                    break
                candidate = lines[index + offset]
                if normalize(candidate) in {"experiência", "experiencia", "formação", "formacao", "habilidades", "competencias"}:
                    break
                if len(candidate) < 3:
                    continue
                description = lines[index + offset + 1] if index + offset + 1 < len(lines) else ""
                projects.append(Project(name=clip(candidate, 60), description=clip(description or candidate, 200)))
                if len(projects) == 3:
                    break
        if len(projects) == 3:
            break

    objective = ""
    for index, line in enumerate(lines):
        if normalize(line) in {"objetivo", "objetivo profissional"} and index + 1 < len(lines):
            objective = clip(lines[index + 1], 260)
            break
    if not objective:
        for line in lines[:12]:
            if normalize(line).startswith("objetivo"):
                objective = clip(re.sub(r"(?i)^objetivo( profissional)?[:\s]*", "", line), 260)
                break

    role_hint = next((line for line in lines[:15] if ROLE_RE.search(line)), "")
    if not objective:
        objective = (
            f"Atuar como {clip(_clean_line(PERIOD_RE.sub('', role_hint)), 80)}"
            if role_hint
            else "Atuar na área de tecnologia com foco em resultados e aprendizado contínuo."
        )

    header = " ".join(line for line in lines[:8] if not PERIOD_RE.search(line) and not EDU_RE.search(line))
    summary_source = header or " ".join(lines[:6])
    summary = _sentences(summary_source) if summary_source else "Currículo recebido para análise."
    if len(summary) < 60 and len(lines) > 2:
        summary = clip(" ".join(lines[:6]), 480)

    expected = _expectations_for(None)
    detected_normalized = normalize(" ".join(skills))
    gaps = [skill for skill in expected if normalize(skill) not in detected_normalized]
    gaps.extend(["Testes automatizados", "Métricas de impacto", "Arquitetura orientada a eventos"])
    gaps = unique(gaps)[:4]

    if not skills:
        skills = [skill for skill in expected if normalize(skill) in normalized_text][:6]

    return ResumeAnalysis(
        summary=summary,
        objective=objective,
        skills=unique(skills)[:16],
        soft_skills=unique(soft_skills)[:8],
        experiences=experiences,
        education=education,
        languages=languages,
        certifications=certifications,
        projects=projects,
        gaps=gaps,
    )


def score_answer(question: QuestionPlan, answer: str) -> tuple[int, list[str], int]:
    normalized_answer = normalize(answer)
    words = re.findall(r"\w+", answer)
    word_count = len(words)
    matched = [keyword for keyword in question.keywords if normalize(keyword) in normalized_answer]
    keyword_ratio = len(matched) / max(1, len(question.keywords))

    score = 40
    score += min(26, int(word_count * 0.35))
    score += round(keyword_ratio * 20)
    if METRIC_RE.search(answer):
        score += 8
    if sum(1 for word in STRUCTURE_WORDS if word in normalized_answer) >= 2:
        score += 6
    if word_count < 5:
        score = min(score, 35)
    elif word_count < 20:
        score = min(score, 55)
    score = max(20, min(96, score))
    return score, matched, word_count


def evaluate_answer(question: QuestionPlan, answer: str) -> AnswerEvaluation:
    score, matched, word_count = score_answer(question, answer)
    normalized_answer = normalize(answer)

    strengths: list[str] = []
    if matched:
        strengths.append(f"Domínio conceitual de {question.topic}")
    if METRIC_RE.search(answer):
        strengths.append("Uso de exemplos e resultados concretos")
    if word_count >= 50:
        strengths.append("Comunicação clara e objetiva")
    if sum(1 for word in STRUCTURE_WORDS if word in normalized_answer) >= 2:
        strengths.append("Raciocínio estruturado")
    strengths = unique(strengths)[:3]

    weaknesses: list[str] = []
    if word_count < 40:
        weaknesses.append("Resposta curta para a profundidade esperada")
    if not METRIC_RE.search(answer):
        weaknesses.append("Faltou conectar a resposta a resultados ou métricas")
    if question.type == "technical" and not any(
        token in normalized_answer for token in ["trade-off", "alternativa", "porém", "porem", "custo", "desvantagem"]
    ):
        weaknesses.append("Poderia explorar trade-offs e cenários alternativos")
    if question.type == "behavioral" and not any(
        token in normalized_answer for token in ["situação", "situacao", "tarefa", "ação", "acao", "resultado"]
    ):
        weaknesses.append("Estruture a resposta em situação, ação e resultado (STAR)")
    if not weaknesses:
        weaknesses.append("Aprofunde com exemplos específicos do seu dia a dia")
    weaknesses = unique(weaknesses)[:3]

    if score >= 80:
        feedback = (
            f"Resposta forte para {question.topic}. Você demonstrou domínio do conceito e conectou a teoria com a prática."
        )
    elif score >= 64:
        feedback = (
            f"Boa resposta sobre {question.topic}. O raciocínio está correto, mas ainda pode ganhar profundidade com exemplos e consequências."
        )
    elif score >= 45:
        feedback = (
            f"Resposta parcial sobre {question.topic}. Você trouxe o essencial, porém faltou detalhar decisões, trade-offs ou resultados."
        )
    else:
        feedback = (
            f"Resposta ainda superficial sobre {question.topic}. Estruture melhor o conceito, cite um exemplo real e explique o impacto."
        )
    if matched:
        feedback += f" Pontos identificados: {', '.join(matched[:3])}."

    return AnswerEvaluation(
        id=f"eval-{question.id}",
        question=question.text,
        answer=answer,
        type=question.type,
        topic=question.topic,
        score=score,
        strengths=strengths,
        weaknesses=weaknesses,
        feedback=feedback,
    )


def transition_message(score: int, topic: str, is_follow_up: bool) -> str:
    if score >= 80:
        return f"Isso mesmo. Você trouxe pontos consistentes sobre {topic}. Vamos avançar."
    if score >= 62:
        return f"Boa, obrigado. Registrei seu ponto sobre {topic} e vou seguir para o próximo tema."
    if is_follow_up:
        return "Obrigado por detalhar. Vou registrar essa resposta e seguir para o próximo tema."
    return "Obrigado pela resposta. Vou puxar um pouco mais esse fio antes de seguir."


def _priority_for(score: float) -> str:
    if score < 60:
        return "alta"
    if score < 75:
        return "média"
    return "baixa"


def _study_topic(topic: str, average: float, question_type: str) -> StudyTopic:
    if question_type == "technical":
        actions = [
            f"Revise os fundamentos de {topic} e resuma os pontos principais em um mapa mental.",
            f"Implemente um exemplo pequeno de {topic} em um projeto pessoal.",
            "Resolva exercícios práticos e compare sua solução com referências.",
        ]
    else:
        actions = [
            "Estruture uma história no formato situação, ação e resultado (STAR).",
            "Treine a resposta em voz alta, cronometrando cerca de dois minutos.",
            "Peça feedback sobre clareza e objetividade da sua narrativa.",
        ]
    return StudyTopic(
        topic=topic,
        priority=_priority_for(average),  # type: ignore[arg-type]
        why=f"Seu desempenho neste tema ficou em {round(average)}%. É um ponto com espaço claro de evolução para o nível que você está mirando.",
        actions=actions,
    )


def clamp(value: float, minimum: int = 0, maximum: int = 100) -> int:
    return max(minimum, min(maximum, round(value)))


def build_report(
    evaluations: list[AnswerEvaluation],
    total_questions: int,
) -> InterviewReport:
    if not evaluations:
        return InterviewReport(
            overall=0,
            technical=0,
            behavioral=0,
            clarity=0,
            organization=0,
            summary="A entrevista não teve respostas registradas, então não há evidências suficientes para uma avaliação.",
            answered_count=0,
            total_questions=total_questions,
            strengths=[],
            improvements=["Responda ao menos uma pergunta para gerar um relatório com evidências."],
            study_plan=[],
            evaluations=[],
            generated_at=datetime.now(timezone.utc).isoformat(),
        )

    overall = clamp(sum(item.score for item in evaluations) / len(evaluations))
    technical_items = [item for item in evaluations if item.type == "technical"]
    behavioral_items = [item for item in evaluations if item.type == "behavioral"]
    technical = clamp(sum(item.score for item in technical_items) / len(technical_items)) if technical_items else overall
    behavioral = clamp(sum(item.score for item in behavioral_items) / len(behavioral_items)) if behavioral_items else overall

    word_counts = [len(re.findall(r"\w+", item.answer)) for item in evaluations]
    average_words = sum(word_counts) / len(word_counts)
    structure_hits = sum(
        1 for item in evaluations if sum(1 for word in STRUCTURE_WORDS if word in normalize(item.answer)) >= 2
    )
    clarity = clamp(overall + (6 if average_words >= 70 else 0) - (6 if average_words < 35 else 0))
    organization = clamp(overall - 3 + round((structure_hits / len(evaluations)) * 7))

    by_topic: dict[str, list[AnswerEvaluation]] = {}
    for item in evaluations:
        by_topic.setdefault(item.topic, []).append(item)
    ranked = sorted(
        ((topic, sum(item.score for item in items) / len(items), items[0].type) for topic, items in by_topic.items()),
        key=lambda item: item[1],
        reverse=True,
    )

    best_topic, _, _ = ranked[0]
    worst_topic, _, _ = ranked[-1]
    if len(ranked) == 1:
        summary = (
            f"Você concluiu {len(evaluations)} de {total_questions} perguntas previstas, com foco em {best_topic}. "
            "Como o recorte é curto, use este resultado como ponto de partida: na próxima simulação, avance pelos "
            "demais temas e traga exemplos concretos com decisões e resultados."
        )
    else:
        summary = (
            f"Você concluiu {len(evaluations)} de {total_questions} perguntas previstas e demonstrou mais segurança em "
            f"{best_topic}. O ponto que mais limitou o resultado foi {worst_topic}. No geral, as respostas mostram base "
            "consistente — o próximo passo é transformar conceito em evidência: exemplos concretos, decisões e resultados."
        )

    strengths = unique([strength for item in evaluations for strength in item.strengths])[:5]
    improvements = unique([weakness for item in evaluations for weakness in item.weaknesses])[:5]
    if len(strengths) < 2:
        strengths.append("Disponibilidade para refinar a narrativa com prática guiada")
    if len(improvements) < 2:
        improvements.append("Traga exemplos mais concretos com métricas de impacto")

    plan_items = [(topic, average, question_type) for topic, average, question_type in ranked if average < 82]
    if not plan_items:
        plan_items = [ranked[-1]]
    study_plan = [_study_topic(topic, average, question_type) for topic, average, question_type in plan_items[-4:]]
    study_plan.reverse()

    return InterviewReport(
        overall=overall,
        technical=technical,
        behavioral=behavioral,
        clarity=clarity,
        organization=organization,
        summary=summary,
        answered_count=len(evaluations),
        total_questions=total_questions,
        strengths=strengths,
        improvements=improvements,
        study_plan=study_plan,
        evaluations=evaluations,
        generated_at=datetime.now(timezone.utc).isoformat(),
    )


def introduction_messages(
    candidate_name: str,
    config,
    resume: ResumeAnalysis | None,
) -> list[str]:
    first_name = (candidate_name or "candidato").split(" ")[0]
    type_label = {"technical": "técnica", "behavioral": "comportamental", "mixed": "mista"}[config.type]
    level_label = {
        "intern": "estágio",
        "junior": "júnior",
        "mid": "pleno",
        "senior": "sênior",
    }[config.level]
    resume_mention = ""
    if resume and resume.skills:
        resume_mention = (
            f" Vi no seu currículo experiência com {', '.join(resume.skills[:3])} — vou usar isso como ponto de partida."
        )
    return [
        f"Olá, {first_name}! Sou a Ava, entrevistadora de IA do InterviewAI.",
        f"Hoje vou conduzir uma entrevista {type_label} de {config.duration} minutos para a vaga de "
        f"{config.job_title}, nível {level_label}.{resume_mention}",
        "Funciona assim: eu faço uma pergunta por vez e ajusto o roteiro conforme suas respostas. Se algo chamar "
        "atenção, aprofundo antes de seguir. Você pode encerrar quando quiser — o progresso fica salvo automaticamente.",
    ]


def next_step(
    plan: list[QuestionPlan],
    current_index: int,
    current_question: QuestionPlan,
    is_follow_up: bool,
    follow_ups_used: list[str],
    score: int,
) -> tuple[QuestionPlan | None, int, bool, list[str]]:
    can_follow_up = (
        bool(current_question.follow_up)
        and not is_follow_up
        and current_question.topic not in follow_ups_used
        and score < 64
        and current_index < len(plan) - 1
    )

    if can_follow_up:
        follow_up = current_question.model_copy(
            update={
                "id": f"{current_question.id}-fu",
                "text": current_question.follow_up,
                "difficulty": "avançada" if current_question.difficulty != "básica" else "intermediária",
                "follow_up": None,
            }
        )
        return follow_up, current_index, True, [*follow_ups_used, current_question.topic]

    next_index = current_index + 1
    next_question = plan[next_index] if next_index < len(plan) else None
    return next_question, next_index, False, follow_ups_used


def difficulty_shift_for_follow_up(question: QuestionPlan) -> QuestionPlan:
    return question.model_copy(
        update={"difficulty": "avançada" if question.difficulty != "básica" else "intermediária"}
    )
