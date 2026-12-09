from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


def to_camel(value: str) -> str:
    parts = value.split("_")
    return parts[0] + "".join(part.capitalize() for part in parts[1:])


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="ignore")


Area = Literal[
    "fullstack", "backend", "frontend", "data", "ai", "admin", "accounting", "other"
]
Level = Literal["intern", "junior", "mid", "senior"]
InterviewType = Literal["technical", "behavioral", "mixed"]
QuestionType = Literal["technical", "behavioral"]
Priority = Literal["alta", "média", "baixa"]


class Experience(ApiModel):
    role: str
    company: str
    period: str
    location: str | None = None
    highlights: list[str] = Field(default_factory=list)


class Education(ApiModel):
    degree: str
    school: str
    period: str


class Language(ApiModel):
    name: str
    level: str


class Project(ApiModel):
    name: str
    description: str


class ResumeAnalysis(ApiModel):
    summary: str
    objective: str
    skills: list[str] = Field(default_factory=list)
    soft_skills: list[str] = Field(default_factory=list)
    experiences: list[Experience] = Field(default_factory=list)
    education: list[Education] = Field(default_factory=list)
    languages: list[Language] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)
    projects: list[Project] = Field(default_factory=list)
    gaps: list[str] = Field(default_factory=list)


class ResumeContext(ApiModel):
    filename: str
    analysis: ResumeAnalysis


class InterviewConfig(ApiModel):
    job_title: str
    job_description: str = ""
    area: Area
    level: Level
    type: InterviewType
    duration: Literal[10, 20, 30]
    resume_id: str | None = None


class InterviewContext(ApiModel):
    interview_id: str
    user_id: str | None = None
    candidate_name: str
    config: InterviewConfig
    resume: ResumeContext | None = None


class ChatMessage(ApiModel):
    id: str
    role: Literal["interviewer", "candidate", "system"]
    text: str
    at: str


class QuestionPlan(ApiModel):
    id: str
    text: str
    topic: str
    type: QuestionType
    difficulty: str
    keywords: list[str] = Field(default_factory=list)
    follow_up: str | None = None


class AnswerEvaluation(ApiModel):
    id: str
    question: str
    answer: str
    type: QuestionType
    topic: str
    score: int = Field(ge=0, le=100)
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)
    feedback: str


class StudyTopic(ApiModel):
    topic: str
    priority: Priority
    why: str
    actions: list[str] = Field(default_factory=list)


class InterviewReport(ApiModel):
    overall: int = Field(ge=0, le=100)
    technical: int = Field(ge=0, le=100)
    behavioral: int = Field(ge=0, le=100)
    clarity: int = Field(ge=0, le=100)
    organization: int = Field(ge=0, le=100)
    summary: str
    answered_count: int
    total_questions: int
    strengths: list[str] = Field(default_factory=list)
    improvements: list[str] = Field(default_factory=list)
    study_plan: list[StudyTopic] = Field(default_factory=list)
    evaluations: list[AnswerEvaluation] = Field(default_factory=list)
    generated_at: str


class AnalyzeResponse(ApiModel):
    analysis: ResumeAnalysis


class StartResponse(ApiModel):
    messages: list[str]
    plan: list[QuestionPlan]
    current_question: QuestionPlan


class AnswerRequest(InterviewContext):
    messages: list[ChatMessage] = Field(default_factory=list)
    plan: list[QuestionPlan]
    current_index: int = 0
    current_question: QuestionPlan
    is_follow_up: bool = False
    follow_ups_used: list[str] = Field(default_factory=list)
    answer: str


class AnswerResponse(ApiModel):
    evaluation: AnswerEvaluation
    messages: list[str]
    next_question: QuestionPlan | None = None
    next_index: int
    is_follow_up: bool
    follow_ups_used: list[str]
    finished: bool


class ReportRequest(ApiModel):
    context: InterviewContext
    evaluations: list[AnswerEvaluation] = Field(default_factory=list)
    answered_count: int
    total_questions: int


class ReportResponse(ApiModel):
    report: InterviewReport


class SpeechRequest(ApiModel):
    text: str = Field(min_length=1, max_length=1200)
    voice: str | None = None


class EvaluationNarrative(ApiModel):
    score: int = Field(ge=0, le=100)
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)
    feedback: str


class ReportNarrative(ApiModel):
    summary: str
    strengths: list[str] = Field(default_factory=list)
    improvements: list[str] = Field(default_factory=list)
    study_plan: list[StudyTopic] = Field(default_factory=list)


class PdfText(BaseModel):
    text: str
    pages: int


PERIOD_RE = re.compile(r"(?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)\d{2}|atual|presente)", re.IGNORECASE)
