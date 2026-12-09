from __future__ import annotations

import asyncio
import logging
from typing import Any

from pinecone import PineconeAsyncio

from .config import settings

logger = logging.getLogger("interviewai.ai.rag")

MAX_CHUNKS = 12
CHUNK_SIZE = 1400
CHUNK_OVERLAP = 180


# Cliente assíncrono reutilizado (lazy init)
_async_client: PineconeAsyncio | None = None
_index_cache: Any = None


def _get_async_client() -> PineconeAsyncio:
    global _async_client
    if _async_client is None:
        _async_client = PineconeAsyncio(api_key=settings.pinecone_api_key)
    return _async_client


async def _get_index() -> Any:
    """Retorna o índice configurado (lazy init assíncrono)."""
    global _index_cache
    if _index_cache is None:
        client = _get_async_client()
        _index_cache = await client.index(host=settings.pinecone_host)
    return _index_cache


def _host_from_settings() -> str | None:
    if not settings.pinecone_host:
        return None
    host = settings.pinecone_host
    if host.startswith("https://"):
        host = host[len("https://") :]
    elif host.startswith("http://"):
        host = host[len("http://") :]
    return host.rstrip("/")


def chunk_text(text: str) -> list[str]:
    words = text.split()
    if not words:
        return []
    chunks: list[str] = []
    current: list[str] = []
    current_length = 0

    for word in words:
        current.append(word)
        current_length += len(word) + 1
        if current_length >= CHUNK_SIZE:
            chunks.append(" ".join(current))
            keep: list[str] = []
            kept = 0
            for candidate in reversed(current):
                kept += len(candidate) + 1
                if kept > CHUNK_OVERLAP:
                    break
                keep.insert(0, candidate)
            current = keep
            current_length = sum(len(item) + 1 for item in current)

    if current and (not chunks or len(" ".join(current)) > 80):
        chunks.append(" ".join(current))
    return chunks[:MAX_CHUNKS]


async def index_resume(
    *,
    user_id: str,
    resume_id: str | None,
    filename: str,
    text: str,
) -> None:
    if not settings.pinecone_enabled:
        return

    host = _host_from_settings()
    if not host:
        return

    chunks = chunk_text(text)
    if not chunks:
        return

    # Embeddings via Gemini (mantém seu modelo atual)
    from .gemini import embed_text

    semaphore = asyncio.Semaphore(4)

    async def embed(chunk: str) -> list[float] | None:
        async with semaphore:
            return await embed_text(chunk)

    embeddings = await asyncio.gather(*(embed(chunk) for chunk in chunks))
    vectors: list[dict[str, Any]] = []
    for index, (chunk, values) in enumerate(zip(chunks, embeddings, strict=False)):
        if not values:
            continue
        vectors.append(
            {
                "id": f"{resume_id or 'resume'}:{index}",
                "values": values,
                "metadata": {
                    "userId": user_id,
                    "resumeId": resume_id or "",
                    "filename": filename[:180],
                    "chunk": index,
                    "text": chunk,
                },
            }
        )

    if not vectors:
        return

    try:
        idx = await _get_index()
        await idx.upsert(vectors=vectors, namespace=user_id)
        logger.info("Indexados %d chunks do currículo %s (user=%s)", len(vectors), resume_id, user_id)
    except Exception as error:
        logger.warning("Pinecone upsert falhou: %s", error)


async def retrieve(user_id: str, query: str, top_k: int = 4) -> list[str]:
    if not settings.pinecone_enabled:
        return []
    host = _host_from_settings()
    if not host or not query.strip():
        return []

    from .gemini import embed_text

    vector = await embed_text(query)
    if not vector:
        return []

    try:
        idx = await _get_index()
        response = await idx.query(
            vector=vector,
            top_k=top_k,
            include_metadata=True,
            namespace=user_id,
        )
        matches = (response.matches or [])[:top_k]
        chunks: list[str] = []
        for match in matches:
            metadata = match.metadata or {}
            text = metadata.get("text")
            if isinstance(text, str) and text.strip():
                chunks.append(text.strip())
        return chunks
    except Exception as error:
        logger.warning("Pinecone query falhou: %s", error)
        return []