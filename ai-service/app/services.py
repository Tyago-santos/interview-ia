from __future__ import annotations

import logging
import uuid

from .gemini import generate_json
from .heuristics import (
    analyze_resume_text,
    build_report,
    evaluate_answer,
    introduction_messages,
    next_step,
    transition_message,
)
from .question_bank import build_plan
from .rag import retrieve
from .schemas import (
    AnswerEvaluation,
    AnswerRequest,
    AnswerResponse,
    AnalyzeResponse,
    EvaluationNarrative,
    InterviewContext,
    InterviewReport,
    ReportNarrative,
    ReportRequest,
    ReportResponse,
    ResumeAnalysis,
    StartResponse,
)
from .text import unique

logger = logging.getLogger("interviewai.ai.services")

ANALYSIS_PROMPT = """Analise o currículo abaixo e devolva APENAS um JSON com este formato:
{{
  "summary": "resumo profissional em 2 a 3 frases",
  "objective": "objetivo profissional declarado ou inferido com cautela",
  "skills": ["competências técnicas"],
  "softSkills": ["competências comportamentais"],
  "experiences": [{{"role": "cargo", "company": "empresa", "period": "período", "location": "local ou null", "highlights": ["conquista ou responsabilidade"]}}],
  "education": [{{"degree": "curso", "school": "instituição", "period": "período"}}],
  "languages": [{{"name": "idioma", "level": "nível"}}],
  "certifications": ["certificação"],
  "projects": [{{"name": "projeto", "description": "descrição curta"}}],
  "gaps": ["lacuna relevante para o mercado da área"]
}}

Regras:
- Não invente empresas, cargos, certificações, datas ou resultados.
- Se uma informação não estiver no texto, use lista vazia (ou null em location).
- Escreva em português do Brasil.
- Gaps devem ser competências que não aparecem no currículo e que costumam ser exigidas na área.
- Destaques devem ser objetivos, sem adjetivos genéricos.

Arquivo: {filename}
Currículo:
---
{text}
---"""


EVALUATION_PROMPT = """Avalie a resposta de entrevista abaixo. Devolva APENAS JSON:
{{
  "score": 0,
  "strengths": ["ponto forte objetivo"],
  "weaknesses": ["ponto a melhorar objetivo"],
  "feedback": "feedback direto em 2 a 3 frases, em português do Brasil"
}}

Critérios:
- A nota é indicativa e deve refletir a qualidade da resposta, não a simpatia.
- Considere clareza, estrutura, domínio do tema, exemplos concretos e consciência de trade-offs.
- Não invente fatos sobre o candidato.
- Se a resposta for curta ou vaga, a nota deve ser baixa e o feedback deve dizer o que faltou.
- Use a faixa completa de 0 a 100; 50 significa resposta mediana.

Contexto da vaga: {job_title} ({level}), área {area}, entrevista {interview_type}.
Currículo (resumo): {resume_summary}
Competências do currículo: {resume_skills}
{retrieved_context}
Pergunta ({question_type}, tema {topic}, dificuldade {difficulty}): {question}
Resposta do candidato:
---
{answer}
---"""


REPORT_PROMPT = """Gere a narrativa final de um relatório de entrevista simulada. Devolva APENAS JSON:
{{
  "summary": "síntese em 2 a 4 frases",
  "strengths": ["ponto forte"],
  "improvements": ["ponto a melhorar"],
  "studyPlan": [
    {{"topic": "tema", "priority": "alta|média|baixa", "why": "justificativa curta", "actions": ["ação concreta"]}}
  ]
}}

Regras:
- Português do Brasil, tom profissional e direto.
- Baseie-se apenas nas avaliações fornecidas.
- O resumo deve citar o tema de maior domínio e o principal gap, quando existirem.
- Não prometa aprovação nem dê nota; as notas são calculadas pelo sistema.
- Máximo de 4 itens no plano de estudos.
- "priority" deve ser exatamente "alta", "média" ou "baixa".

Vaga: {job_title} ({level}), área {area}, entrevista {interview_type}.
Currículo (resumo): {resume_summary}
Respondidas: {answered_count} de {total_questions}.
Avaliações:
{evaluations}
"""


def _resume_summary(context: InterviewContext) -> str:
    if not context.resume:
        return "Não informado."
    return context.resume.analysis.summary or "Não informado."


def _resume_skills(context: InterviewContext) -> str:
    if not context.resume:
        return "Não informado."
    return ", ".join(context.resume.analysis.skills[:12]) or "Não informado."


async def analyze_resume(
    *,
    text: str,
    filename: str,
    user_id: str,
    resume_id: str | None,
) -> AnalyzeResponse:
    heuristic = analyze_resume_text(text)

    data = await generate_json(
        ANALYSIS_PROMPT.format(filename=filename, text=text[:45_000]),
        temperature=0.2,
        max_output_tokens=4096,
    )
    if data:
        try:
            data.setdefault("summary", heuristic.summary)
            data.setdefault("objective", heuristic.objective)
            analysis = ResumeAnalysis.model_validate(data)
            analysis = analysis.model_copy(
                update={
                    "skills": unique([*analysis.skills, *heuristic.skills])[:20],
                    "soft_skills": unique([*analysis.soft_skills, *heuristic.soft_skills])[:10],
                    "experiences": analysis.experiences or heuristic.experiences,
                    "education": analysis.education or heuristic.education,
                    "certifications": unique([*analysis.certifications, *heuristic.certifications])[:8],
                    "gaps": analysis.gaps or heuristic.gaps,
                }
            )
            return AnalyzeResponse(analysis=analysis)
        except Exception as error:  # noqa: BLE001 - qualquer falha cai no fallback
            logger.warning("Análise do Gemini inválida; usando heurística: %s", error)

    return AnalyzeResponse(analysis=heuristic)


async def start_interview(context: InterviewContext) -> StartResponse:
    resume = context.resume.analysis if context.resume else None
    plan = build_plan(context.config, resume)
    if not plan:
        raise RuntimeError("Não foi possível montar o plano de entrevista.")

    messages = introduction_messages(context.candidate_name, context.config, resume)
    return StartResponse(messages=messages, plan=plan, current_question=plan[0])


async def _ai_evaluation(
    context: InterviewContext,
    question,
    answer: str,
) -> AnswerEvaluation:
    heuristic = evaluate_answer(question, answer)
    if not context.resume and not answer:
        return heuristic

    user_id = getattr(context, "user_id", None)
    retrieved = await retrieve(
        user_id,
        f"{question.topic} {question.text} {answer[:500]}",
        top_k=3,
    ) if user_id else []
    retrieved_context = ""
    if retrieved:
        excerpts = "\n".join(f"- {chunk[:600]}" for chunk in retrieved)
        retrieved_context = f"Trechos relevantes do currículo (use apenas para contextualizar):\n{excerpts}\n"

    data = await generate_json(
        EVALUATION_PROMPT.format(
            job_title=context.config.job_title,
            level=context.config.level,
            area=context.config.area,
            interview_type=context.config.type,
            resume_summary=_resume_summary(context),
            resume_skills=_resume_skills(context),
            retrieved_context=retrieved_context,
            question_type=question.type,
            topic=question.topic,
            difficulty=question.difficulty,
            question=question.text,
            answer=answer,
        ),
        temperature=0.25,
        max_output_tokens=1200,
    )

    if not data:
        return heuristic

    try:
        narrative = EvaluationNarrative.model_validate(data)
    except Exception as error:  # noqa: BLE001
        logger.warning("Avaliação do Gemini inválida; usando heurística: %s", error)
        return heuristic

    return AnswerEvaluation(
        id=f"eval-{uuid.uuid4()}",
        question=question.text,
        answer=answer,
        type=question.type,
        topic=question.topic,
        score=narrative.score,
        strengths=narrative.strengths or heuristic.strengths,
        weaknesses=narrative.weaknesses or heuristic.weaknesses,
        feedback=narrative.feedback or heuristic.feedback,
    )


async def answer_interview(request: AnswerRequest) -> AnswerResponse:
    evaluation = await _ai_evaluation(request, request.current_question, request.answer)
    next_question, next_index, is_follow_up, follow_ups_used = next_step(
        request.plan,
        request.current_index,
        request.current_question,
        request.is_follow_up,
        request.follow_ups_used,
        evaluation.score,
    )

    finished = next_question is None
    candidates = sum(1 for message in request.messages if message.role == "candidate") + 1

    if finished:
        message = (
            f"Encerramos por aqui! Obrigado pelo tempo e pelas respostas. "
            f"Consolidei {candidates} {'resposta' if candidates == 1 else 'respostas'} e "
            f"seu relatório será gerado em seguida."
        )
    else:
        message = transition_message(
            evaluation.score,
            request.current_question.topic,
            request.is_follow_up,
        )

    return AnswerResponse(
        evaluation=evaluation,
        messages=[message],
        next_question=next_question,
        next_index=next_index,
        is_follow_up=is_follow_up,
        follow_ups_used=follow_ups_used,
        finished=finished,
    )


async def generate_report(request: ReportRequest) -> ReportResponse:
    base = build_report(request.evaluations, request.total_questions)

    if not request.evaluations:
        return ReportResponse(report=base)

    evaluations_text = "\n".join(
        f"- Tema: {item.topic} | Tipo: {item.type} | Nota: {item.score} | "
        f"Fortes: {', '.join(item.strengths[:2]) or '—'} | "
        f"Fracos: {', '.join(item.weaknesses[:2]) or '—'} | Feedback: {item.feedback}"
        for item in request.evaluations
    )

    data = await generate_json(
        REPORT_PROMPT.format(
            job_title=request.context.config.job_title,
            level=request.context.config.level,
            area=request.context.config.area,
            interview_type=request.context.config.type,
            resume_summary=_resume_summary(request.context),
            answered_count=len(request.evaluations),
            total_questions=request.total_questions,
            evaluations=evaluations_text,
        ),
        temperature=0.4,
        max_output_tokens=2500,
    )

    if not data:
        return ReportResponse(report=base)

    try:
        narrative = ReportNarrative.model_validate(data)
    except Exception as error:  # noqa: BLE001
        logger.warning("Relatório do Gemini inválido; usando heurística: %s", error)
        return ReportResponse(report=base)

    report = base.model_copy(
        update={
            "summary": narrative.summary or base.summary,
            "strengths": narrative.strengths or base.strengths,
            "improvements": narrative.improvements or base.improvements,
            "study_plan": narrative.study_plan or base.study_plan,
        }
    )
    return ReportResponse(report=InterviewReport.model_validate(report.model_dump()))
