import httpx
from app.config import settings

OCR_MIN_TEXT_LENGTH = 20


async def extract_text(image_bytes: bytes, filename: str, content_type: str) -> str:
    """Send image to LiteParse service and return extracted text."""
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            files = {"file": (filename, image_bytes, content_type)}
            resp = await client.post(f"{settings.liteparse_url}/ocr", files=files)
            resp.raise_for_status()
            data = resp.json()
            return data.get("text", "")
    except Exception as e:
        print(f"LiteParse OCR failed: {e}")
        return ""


def is_ocr_sufficient(text: str) -> bool:
    """Check if OCR extracted enough text to be useful."""
    return len(text.strip()) >= OCR_MIN_TEXT_LENGTH
