from __future__ import annotations

import asyncio
import json
import logging
import re
from typing import Any

import httpx

from .config import settings

logger = logging.getLogger("interviewai.ai.gemini")

SYSTEM_PROMPT = (
    "Você é a Ava, entrevistadora técnica do InterviewAI. Você fala português do Brasil, "
    "com tom profissional, direto e acolhedor. Suas avaliações são indicativas e baseadas "
    "apenas nas evidências fornecidas. Nunca invente empresas, cargos, certificações ou "
    "resultados. Responda sempre com JSON válido, sem markdown e sem texto fora do JSON."
)


class GeminiError(Exception):
    pass


def _extract_json(text: str) -> dict[str, Any]:
    cleaned = text.strip()
    fence = re.search(r"```(?:json)?\s*(.*?)```", cleaned, re.DOTALL | re.IGNORECASE)
    if fence:
        cleaned = fence.group(1).strip()

    try:
        value = json.loads(cleaned)
        if isinstance(value, dict):
            return value
    except json.JSONDecodeError:
        pass

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise GeminiError("Resposta não contém um objeto JSON.")

    try:
        value = json.loads(cleaned[start : end + 1])
    except json.JSONDecodeError as error:
        raise GeminiError("JSON inválido retornado pelo Gemini.") from error
    if not isinstance(value, dict):
        raise GeminiError("JSON retornado não é um objeto.")
    return value


async def generate_json(
    prompt: str,
    *,
    system: str = SYSTEM_PROMPT,
    temperature: float = 0.35,
    max_output_tokens: int = 4096,
) -> dict[str, Any] | None:
    if not settings.gemini_enabled:
        return None

    url = f"{settings.gemini_base_url}/models/{settings.gemini_model}:generateContent"
    payload = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": temperature,
            "responseMimeType": "application/json",
            "maxOutputTokens": max_output_tokens,
        },
    }

    last_error: Exception | None = None
    for attempt in range(2):
        try:
            async with httpx.AsyncClient(timeout=settings.request_timeout) as client:
                response = await client.post(
                    url,
                    headers={
                        "x-goog-api-key": settings.gemini_api_key or "",
                        "content-type": "application/json",
                    },
                    json=payload,
                )
            if response.status_code in {429, 500, 502, 503, 504} and attempt == 0:
                await asyncio.sleep(1)
                continue
            if response.status_code >= 400:
                raise GeminiError(
                    f"Gemini respondeu {response.status_code}: {response.text[:300]}"
                )

            data = response.json()
            candidates = data.get("candidates") or []
            if not candidates:
                raise GeminiError("Gemini não retornou candidatos (possível bloqueio de segurança).")
            parts = (candidates[0].get("content") or {}).get("parts") or []
            text = "".join(part.get("text", "") for part in parts)
            if not text.strip():
                raise GeminiError("Gemini retornou uma resposta vazia.")
            return _extract_json(text)
        except (httpx.HTTPError, GeminiError, ValueError) as error:
            last_error = error
            if attempt == 0 and isinstance(error, httpx.HTTPError):
                await asyncio.sleep(1)
                continue
            break

    logger.warning("Falha ao chamar o Gemini; usando fallback determinístico: %s", last_error)
    return None


async def embed_text(text: str) -> list[float] | None:
    if not settings.gemini_enabled:
        return None

    url = f"{settings.gemini_base_url}/models/{settings.gemini_embedding_model}:embedContent"
    payload = {
        "model": f"models/{settings.gemini_embedding_model}",
        "content": {"parts": [{"text": text[:8000]}]},
        "outputDimensionality": settings.embedding_dimension,
    }
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.post(
                url,
                headers={
                    "x-goog-api-key": settings.gemini_api_key or "",
                    "content-type": "application/json",
                },
                json=payload,
            )
        if response.status_code >= 400:
            logger.warning("Falha ao gerar embedding: %s %s", response.status_code, response.text[:200])
            return None
        data = response.json()
        values = (data.get("embedding") or {}).get("values")
        if not values or not isinstance(values, list):
            return None
        return [float(value) for value in values]
    except (httpx.HTTPError, ValueError, TypeError) as error:
        logger.warning("Falha ao gerar embedding: %s", error)
        return None
