from io import BytesIO

from pypdf import PdfReader

from .config import settings
from .schemas import PdfText


class PdfExtractionError(Exception):
    pass


def extract_pdf_text(data: bytes, filename: str = "curriculo.pdf") -> PdfText:
    if not data[:5] == b"%PDF-":
        raise PdfExtractionError("O arquivo enviado não é um PDF válido.")

    try:
        reader = PdfReader(BytesIO(data))
    except Exception as error:  # pragma: no cover - depende do arquivo
        raise PdfExtractionError("Não foi possível abrir o PDF enviado.") from error

    if reader.is_encrypted:
        try:
            reader.decrypt("")
        except Exception as error:
            raise PdfExtractionError(
                "O PDF está protegido por senha. Remova a proteção e tente novamente."
            ) from error
        if reader.is_encrypted:
            raise PdfExtractionError(
                "O PDF está protegido por senha. Remova a proteção e tente novamente."
            )

    if len(reader.pages) > settings.max_pdf_pages:
        raise PdfExtractionError(
            f"O PDF tem {len(reader.pages)} páginas. O limite é de {settings.max_pdf_pages} páginas."
        )

    chunks: list[str] = []
    for page in reader.pages:
        try:
            chunks.append(page.extract_text() or "")
        except Exception:
            chunks.append("")

    text = "\n".join(chunks)
    cleaned = "\n".join(line.strip() for line in text.splitlines() if line.strip())
    if len(cleaned) < 40:
        raise PdfExtractionError(
            "O PDF não contém texto extraível. Envie um currículo em PDF gerado digitalmente, não uma imagem escaneada."
        )

    return PdfText(text=cleaned[:60_000], pages=len(reader.pages))
