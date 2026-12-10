import uuid
from pathlib import Path

from fastapi import UploadFile, HTTPException

from app.core.config import settings
from app.utils.storage import get_upload_dir


ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


def save_upload_file(upload_file: UploadFile, folder: str) -> str:
    ext = upload_file.filename.split(".")[-1].lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Format gambar tidak didukung (hanya jpg, png, webp)"
        )

    upload_path = get_upload_dir() / folder
    upload_path.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid.uuid4().hex}.{ext}"
    file_path = upload_path / filename

    with open(file_path, "wb") as buffer:
        buffer.write(upload_file.file.read())

    url_prefix = Path(settings.UPLOAD_DIR).name

    return f"/{url_prefix}/{folder}/{filename}"
