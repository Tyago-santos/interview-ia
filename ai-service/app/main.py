from __future__ import annotations

import asyncio
import logging

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    FastAPI,
    File,
    Form,
    HTTPException,
    Response,
    UploadFile,
)

from .config import settings
from .pdf import PdfExtractionError, extract_pdf_text
from .rag import index_resume
from .schemas import (
    AnalyzeResponse,
    AnswerRequest,
    AnswerResponse,
    InterviewContext,
    ReportRequest,
    ReportResponse,
    SpeechRequest,
    StartResponse,
)
from .security import require_internal_secret
from .services import analyze_resume, answer_interview, generate_report, start_interview
from .speech import SpeechError, generate_speech

logging.basicConfig(
    level=logging.INFO if settings.environment != "test" else logging.WARNING,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("interviewai.ai")

app = FastAPI(
    title="InterviewAI AI Service",
    version="1.0.0",
    docs_url="/docs" if settings.environment != "production" else None,
    redoc_url=None,
    openapi_url="/openapi.json" if settings.environment != "production" else None,
)

ai_router = APIRouter(prefix="/ai", dependencies=[Depends(require_internal_secret)])


@app.get("/")
async def root() -> dict:
    return {
        "name": "InterviewAI AI Service",
        "version": "1.0.0",
        "status": "ok",
        "gemini": settings.gemini_enabled,
        "pinecone": settings.pinecone_enabled,
    }


@app.get("/health")
async def health() -> dict:
    return {
        "status": "ok",
        "service": "interviewai-ai",
        "gemini": settings.gemini_enabled,
        "pinecone": settings.pinecone_enabled,
        "model": settings.gemini_model if settings.gemini_enabled else "fallback",
        "tts": settings.gemini_tts_model if settings.gemini_enabled else "fallback",
    }


@ai_router.post("/resumes/analyze", response_model=AnalyzeResponse)
async def analyze_resume_endpoint(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    user_id: str = Form(..., alias="userId"),
    resume_id: str | None = Form(default=None, alias="resumeId"),
) -> AnalyzeResponse:
    data = await file.read()
    if len(data) > settings.max_pdf_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"O arquivo excede o limite de {settings.max_pdf_bytes // (1024 * 1024)} MB.",
        )

    try:
        pdf = await asyncio.to_thread(extract_pdf_text, data, file.filename or "curriculo.pdf")
    except PdfExtractionError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

    filename = file.filename or "curriculo.pdf"
    response = await analyze_resume(
        text=pdf.text,
        filename=filename,
        user_id=user_id,
        resume_id=resume_id,
    )
    background_tasks.add_task(
        index_resume,
        user_id=user_id,
        resume_id=resume_id,
        filename=filename,
        text=pdf.text,
    )
    return response


@ai_router.post("/interviews/start", response_model=StartResponse)
async def start_interview_endpoint(request: InterviewContext) -> StartResponse:
    return await start_interview(request)


@ai_router.post("/interviews/answer", response_model=AnswerResponse)
async def answer_interview_endpoint(request: AnswerRequest) -> AnswerResponse:
    return await answer_interview(request)


@ai_router.post("/interviews/report", response_model=ReportResponse)
async def report_endpoint(request: ReportRequest) -> ReportResponse:
    return await generate_report(request)


@ai_router.post("/speech")
async def speech_endpoint(request: SpeechRequest) -> Response:
    try:
        audio = await generate_speech(request.text, voice=request.voice)
    except SpeechError as error:
        logger.warning("Falha ao gerar áudio da pergunta: %s", error)
        raise HTTPException(
            status_code=503,
            detail="Não foi possível gerar o áudio da pergunta.",
        ) from error

    return Response(
        content=audio,
        media_type="audio/wav",
        headers={"Cache-Control": "private, max-age=3600"},
    )


app.include_router(ai_router)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request, error: Exception):
    logger.exception("Erro não tratado no serviço de IA", exc_info=error)
    from fastapi.responses import JSONResponse

    return JSONResponse(status_code=500, content={"detail": "Erro interno no serviço de IA."})
