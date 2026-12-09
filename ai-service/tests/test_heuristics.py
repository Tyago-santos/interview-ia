#!/usr/bin/env python3
"""Smoke test para o serviço de IA — roda sem dependências externas."""

import asyncio
from app.heuristics import (
    analyze_resume_text,
    build_report,
    evaluate_answer,
    next_step,
    transition_message,
)
from app.question_bank import build_plan, QUESTIONS_BY_DURATION
from app.schemas import InterviewConfig, InterviewType


SAMPLE_RESUME = """
Lucas Almeida
Desenvolvedor Full Stack | São Paulo, SP
lucas.almeida@email.com | linkedin.com/in/lucas-almeida

RESUMO
Desenvolvedor com 5 anos de experiência em aplicações web escaláveis, foco em backend Java e frontend React.
Líder técnico de migração para microsserviços na Nuvem Labs.

OBJETIVO
Atuar como desenvolvedor pleno/sênior em times de produto, com autonomia técnica e foco em qualidade.

EXPERIÊNCIA
Desenvolvedor Full Stack — Nuvem Labs — 2023 — atual
- Migrou monolito Spring Boot para microsserviços, reduzindo latência p99 em 38%.
- Implementou CI/CD com GitHub Actions, deploy em Kubernetes (AWS EKS).
- Mentorou 3 estagiários em práticas de código limpo e testes.

Analista de Sistemas Júnior — TechFlow — 2020 — 2023
- Manutenção de APIs REST em Java 11 e Spring Boot.
- Otimizou consultas SQL, diminuindo tempo de resposta de 1.2s para 180ms.
- Participou de code reviews e definição de padrões de arquitetura.

FORMAÇÃO
Bacharelado em Ciência da Computação — USP — 2016 — 2020

CERTIFICAÇÕES
AWS Certified Cloud Practitioner — 2022

HABILIDADES
Java, Spring Boot, React, TypeScript, PostgreSQL, Docker, AWS, Kubernetes, CI/CD, Testes automatizados, SQL

IDIOMAS
Português — Nativo
Inglês — Avançado
"""

SAMPLE_JOB = """
Vaga: Desenvolvedor Full Stack Pleno
Empresa: TechCorp
Descrição: Buscamos desenvolvedor com experiência em Java/Spring Boot e React/TypeScript.
Vai atuar em squad de produto, com foco em qualidade, testes e arquitetura limpa.
Requisitos: Spring Boot, React, TypeScript, PostgreSQL, Docker, testes automatizados.
"""


async def main():
    print("🔍 Testando análise de currículo…")
    analysis = analyze_resume_text(SAMPLE_RESUME)
    print(f"   ✅ Resumo: {analysis.summary[:80]}…")
    print(f"   ✅ Skills: {analysis.skills[:8]}")
    print(f"   ✅ Experiências: {len(analysis.experiences)}")
    print(f"   ✅ Gaps: {analysis.gaps[:4]}")

    print("\n🔍 Testando plano de entrevista (mixed, 20min)…")
    config = InterviewConfig(
        job_title="Desenvolvedor Full Stack Pleno",
        job_description=SAMPLE_JOB,
        area="fullstack",
        level="mid",
        type="mixed",
        duration=20,
    )
    plan = build_plan(config, analysis)
    print(f"   ✅ Total perguntas: {len(plan)} (esperado {QUESTIONS_BY_DURATION[20]})")
    print(f"   ✅ Primeira: [{plan[0].type}] {plan[0].topic} — {plan[0].text[:60]}…")
    for i, q in enumerate(plan[:3]):
        print(f"   Q{i+1}: [{q.type}] {q.topic} (follow-up: {'sim' if q.follow_up else 'não'})")

    print("\n🔍 Testando avaliação de resposta…")
    q1 = plan[0]
    evaluation = evaluate_answer(q1, "Injeção de dependência permite que o container forneça as dependências, reduzindo acoplamento e facilitando testes.")
    print(f"   ✅ Nota: {evaluation.score} | Tipo: {evaluation.type}")
    print(f"   Fortes: {evaluation.strengths}")
    print(f"   Fracos: {evaluation.weaknesses}")
    print(f"   Feedback: {evaluation.feedback}")

    print("\n🔍 Testando fluxo adaptativo (follow-up)…")
    next_q, idx, is_fu, used = next_step(plan, 0, q1, False, [], 55)
    print(f"   Follow-up? {is_fu} → próxima: {next_q.topic if next_q else 'fim'} | idx={idx} | used={used}")

    print("\n🔍 Testando transição…")
    print(f"   Nota 80: {transition_message(80, 'Spring Boot', False)}")
    print(f"   Nota 60, follow-up: {transition_message(60, 'Spring Boot', True)}")
    print(f"   Nota 40: {transition_message(40, 'Spring Boot', False)}")

    print("\n🔍 Testando relatório final…")
    eval2 = evaluate_answer(plan[1], "No projeto DevMetrics liderei a migração, reduzi latência em 38% com cache e async.")
    report = build_report([evaluation, eval2], len(plan))
    print(f"   ✅ Overall: {report.overall} | Tech: {report.technical} | Beh: {report.behavioral}")
    print(f"   Clareza: {report.clarity} | Org: {report.organization}")
    print(f"   Resumo: {report.summary[:100]}…")
    print(f"   Plano de estudos: {len(report.study_plan)} itens")
    for item in report.study_plan:
        print(f"     - {item.topic} ({item.priority}): {item.why[:60]}…")

    print("\n✅ Todos os testes de heurística passaram!")


if __name__ == "__main__":
    asyncio.run(main())
