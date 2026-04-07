import base64
import io
from PIL import Image

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_DIMENSION = 1568  # Claude vision recommended max


def validate_image(content_type: str, size: int, max_mb: int = 10) -> None:
    if content_type not in ALLOWED_TYPES:
        raise ValueError(f"Unsupported image type: {content_type}. Allowed: {', '.join(ALLOWED_TYPES)}")
    if size > max_mb * 1024 * 1024:
        raise ValueError(f"Image too large: {size / 1024 / 1024:.1f}MB. Max: {max_mb}MB")


def resize_image(image_bytes: bytes, max_dim: int = MAX_DIMENSION) -> bytes:
    img = Image.open(io.BytesIO(image_bytes))
    w, h = img.size
    if w <= max_dim and h <= max_dim:
        return image_bytes

    ratio = min(max_dim / w, max_dim / h)
    new_size = (int(w * ratio), int(h * ratio))
    img = img.resize(new_size, Image.LANCZOS)

    buf = io.BytesIO()
    fmt = img.format or "JPEG"
    if fmt.upper() == "JPEG":
        img.save(buf, format="JPEG", quality=85)
    else:
        img.save(buf, format=fmt)
    return buf.getvalue()


def to_base64(image_bytes: bytes) -> str:
    return base64.b64encode(image_bytes).decode("utf-8")
