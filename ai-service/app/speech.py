from __future__ import annotations

import asyncio
import base64
import io
import logging
import wave

import httpx

from .config import settings

logger = logging.getLogger("interviewai.ai.speech")


class SpeechError(Exception):
    pass


def _ensure_wav(data: bytes) -> bytes:
    """Garante um WAV válido mesmo se o modelo devolver PCM sem cabeçalho."""
    if data[:4] == b"RIFF":
        return data

    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(24_000)
        wav.writeframes(data)
    return buffer.getvalue()


def _extract_audio(data: dict) -> str | None:
    for step in data.get("steps") or []:
        if step.get("type") != "model_output":
            continue
        for content in step.get("content") or []:
            if content.get("type") == "audio" and content.get("data"):
                return content["data"]
    return None


async def generate_speech(text: str, *, voice: str | None = None) -> bytes:
    if not settings.gemini_enabled:
        raise SpeechError("Gemini não está configurado para gerar áudio.")

    url = f"{settings.gemini_base_url}/interactions"
    payload = {
        "model": settings.gemini_tts_model,
        "input": [
            {
                "type": "user_input",
                "content": [
                    {
                        "type": "text",
                        "text": text,
                        "annotations": [
                            {"type": "speech_metadata", "style": settings.gemini_tts_style}
                        ],
                    }
                ],
            }
        ],
        "response_format": {"type": "audio", "mime_type": "audio/wav"},
        "generation_config": {
            "speech_config": [{"voice": voice or settings.gemini_tts_voice}]
        },
    }
    headers = {
        "x-goog-api-key": settings.gemini_api_key or "",
        "content-type": "application/json",
    }

    last_error: Exception | None = None
    for attempt in range(2):
        try:
            async with httpx.AsyncClient(timeout=settings.request_timeout) as client:
                response = await client.post(url, headers=headers, json=payload)

            if response.status_code in {429, 500, 502, 503, 504} and attempt == 0:
                await asyncio.sleep(1)
                continue
            if response.status_code >= 400:
                raise SpeechError(
                    f"Gemini TTS respondeu {response.status_code}: {response.text[:300]}"
                )

            data = response.json()
            encoded = _extract_audio(data)
            if not encoded:
                raise SpeechError("Gemini TTS não retornou áudio.")

            try:
                audio = base64.b64decode(encoded)
            except (ValueError, TypeError) as error:
                raise SpeechError("Áudio retornado pelo Gemini TTS é inválido.") from error

            if len(audio) < 44:
                raise SpeechError("Áudio retornado pelo Gemini TTS está vazio.")
            return _ensure_wav(audio)
        except (httpx.HTTPError, SpeechError, ValueError, TypeError) as error:
            last_error = error
            if attempt == 0 and isinstance(error, httpx.HTTPError):
                await asyncio.sleep(1)
                continue
            break

    logger.warning("Falha ao gerar áudio com Gemini TTS: %s", last_error)
    raise SpeechError("Não foi possível gerar o áudio da pergunta.") from last_error
