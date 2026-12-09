import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    environment: str
    internal_secret: str
    gemini_api_key: str | None
    gemini_model: str
    gemini_base_url: str
    gemini_embedding_model: str
    gemini_tts_model: str
    gemini_tts_voice: str
    gemini_tts_style: str
    embedding_dimension: int
    pinecone_api_key: str | None
    pinecone_host: str | None
    request_timeout: float
    max_pdf_bytes: int
    max_pdf_pages: int

    @property
    def gemini_enabled(self) -> bool:
        return bool(self.gemini_api_key)

    @property
    def pinecone_enabled(self) -> bool:
        return bool(self.gemini_api_key and self.pinecone_api_key and self.pinecone_host)

    @classmethod
    def from_env(cls) -> "Settings":
        settings = cls(
            environment=os.getenv("ENV", os.getenv("ENVIRONMENT", "development")),
            internal_secret=os.getenv("INTERNAL_SECRET", "dev-internal-secret"),
            gemini_api_key=os.getenv("GEMINI_API_KEY") or None,
            gemini_model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
            gemini_base_url=os.getenv(
                "GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta"
            ).rstrip("/"),
            gemini_embedding_model=os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001"),
            gemini_tts_model=os.getenv("GEMINI_TTS_MODEL", "gemini-3.8-flash-lite-tts"),
            gemini_tts_voice=os.getenv("GEMINI_TTS_VOICE", "Kore"),
            gemini_tts_style=os.getenv("GEMINI_TTS_STYLE", "friendly, natural, clear"),
            embedding_dimension=int(os.getenv("EMBEDDING_DIMENSION", "768")),
            pinecone_api_key=os.getenv("PINECONE_API_KEY") or None,
            pinecone_host=(os.getenv("PINECONE_HOST") or "").rstrip("/") or None,
            request_timeout=float(os.getenv("REQUEST_TIMEOUT_SECONDS", "90")),
            max_pdf_bytes=int(os.getenv("MAX_PDF_BYTES", str(10 * 1024 * 1024))),
            max_pdf_pages=int(os.getenv("MAX_PDF_PAGES", "15")),
        )

        if settings.environment == "production" and settings.internal_secret in {
            "",
            "dev-internal-secret",
        }:
            raise RuntimeError(
                "INTERNAL_SECRET precisa ser configurado com um valor forte em produção."
            )

        return settings


settings = Settings.from_env()
