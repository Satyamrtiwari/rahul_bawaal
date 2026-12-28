from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

from app.config import settings

ALLOWED_EXTENSIONS: dict[str, str] = {
    ".jpg": "jpg",
    ".jpeg": "jpg",
    ".png": "png",
    ".webp": "webp",
}

ALLOWED_PIL_FORMATS: set[str] = {"JPEG", "PNG", "WEBP"}


def get_upload_dir() -> Path:
    path = Path(settings.upload_dir)
    path.mkdir(parents=True, exist_ok=True)
    return path


async def save_complaint_photo(upload: UploadFile) -> str:
    """Validate and save an uploaded complaint photo safely with a UUID filename."""
    original_name = (upload.filename or "").strip()
    ext = Path(original_name).suffix.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Unsupported image format. Please upload JPG, PNG, or WEBP. / "
                "कृपया फक्त JPG, PNG किंवा WEBP फोटो अपलोड करा."
            ),
        )

    content = await upload.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty / अपलोड केलेली फाईल रिकामी आहे.",
        )

    if len(content) > settings.max_upload_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=(
                f"Image exceeds {settings.max_upload_size_mb} MB limit. / "
                f"फोटो {settings.max_upload_size_mb} MB पेक्षा लहान असावा."
            ),
        )

    # Verify actual image bytes (prevents spoofed file extensions)
    try:
        with Image.open(BytesIO(content)) as img:
            img.verify()
            fmt = (img.format or "").upper()
            if fmt not in ALLOWED_PIL_FORMATS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid image content. Allowed: JPG, PNG, WEBP.",
                )
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Uploaded file is not a valid image. / "
                "अपलोड केलेली फाईल वैध फोटो नाही."
            ),
        )

    safe_ext = ALLOWED_EXTENSIONS[ext]
    filename = f"complaint_{uuid4().hex}.{safe_ext}"
    destination = get_upload_dir() / filename
    destination.write_bytes(content)
    return filename


def delete_complaint_photo(filename: str | None) -> None:
    if not filename:
        return
    # Guard against path traversal
    safe_name = Path(filename).name
    target = get_upload_dir() / safe_name
    if target.exists() and target.is_file():
        target.unlink()
