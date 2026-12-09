import secrets

from fastapi import Header, HTTPException, status

from .config import settings


async def require_internal_secret(
    x_internal_secret: str | None = Header(default=None, alias="x-internal-secret"),
) -> None:
    expected = settings.internal_secret
    provided = x_internal_secret or ""
    if not secrets.compare_digest(provided, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credencial interna inválida.",
        )
