import uuid
from functools import lru_cache
from pathlib import Path
from urllib.parse import unquote, urlparse

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import UploadFile, HTTPException

from app.core.config import settings
from app.utils.storage import get_upload_dir


ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10 MB


def is_r2_enabled() -> bool:
    return all([
        settings.R2_ACCOUNT_ID,
        settings.R2_ACCESS_KEY_ID,
        settings.R2_SECRET_ACCESS_KEY,
        settings.R2_BUCKET_NAME,
        settings.R2_PUBLIC_URL,
    ])


@lru_cache(maxsize=1)
def get_r2_client():
    return boto3.client(
        "s3",
        endpoint_url=f"https://{settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
        aws_access_key_id=settings.R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
        region_name="auto",
    )


def save_upload_file(upload_file: UploadFile, folder: str) -> str:
    original_name = upload_file.filename or ""
    if "." not in original_name:
        raise HTTPException(status_code=400, detail="File harus memiliki ekstensi gambar.")

    ext = original_name.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Format gambar tidak didukung (hanya jpg, png, webp).",
        )

    data = upload_file.file.read(MAX_IMAGE_SIZE + 1)
    if not data:
        raise HTTPException(status_code=400, detail="File gambar kosong.")
    if len(data) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=413, detail="Ukuran gambar maksimal 10 MB.")

    content_types = {
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
        "png": "image/png",
        "webp": "image/webp",
    }
    content_type = content_types[ext]
    filename = f"{uuid.uuid4().hex}.{ext}"

    # Jika kredensial R2 sudah diatur, unggah ke Cloudflare R2.
    if is_r2_enabled():
        object_key = f"{folder.strip('/')}/{filename}"
        try:
            get_r2_client().put_object(
                Bucket=settings.R2_BUCKET_NAME,
                Key=object_key,
                Body=data,
                ContentType=content_type,
                CacheControl="public, max-age=31536000, immutable",
            )
        except (BotoCoreError, ClientError) as exc:
            raise HTTPException(
                status_code=502,
                detail="Gagal mengunggah gambar ke Cloudflare R2. Periksa konfigurasi storage.",
            ) from exc

        return f"{settings.R2_PUBLIC_URL.rstrip('/')}/{object_key}"

    # Fallback: tetap gunakan penyimpanan lokal untuk development tanpa konfigurasi R2.
    upload_path = get_upload_dir() / folder
    upload_path.mkdir(parents=True, exist_ok=True)
    file_path = upload_path / filename

    with open(file_path, "wb") as buffer:
        buffer.write(data)

    url_prefix = Path(settings.UPLOAD_DIR).name
    return f"/{url_prefix}/{folder}/{filename}"


def delete_upload_file(file_url: str | None) -> None:
    if not file_url:
        return

    # Hapus objek di R2 hanya jika URL berasal dari public base URL bucket ini.
    if is_r2_enabled():
        public_base = settings.R2_PUBLIC_URL.rstrip("/")
        if file_url.startswith(public_base + "/"):
            object_key = unquote(urlparse(file_url).path).lstrip("/")
            try:
                get_r2_client().delete_object(
                    Bucket=settings.R2_BUCKET_NAME,
                    Key=object_key,
                )
            except (BotoCoreError, ClientError) as exc:
                raise HTTPException(
                    status_code=502,
                    detail="Gagal menghapus gambar dari Cloudflare R2.",
                ) from exc
            return

    # Hapus file lokal lama (URL /uploads/...).
    url_prefix = Path(settings.UPLOAD_DIR).name
    prefix = f"/{url_prefix}/"
    if file_url.startswith(prefix):
        relative_path = file_url[len(prefix):]
        file_path = get_upload_dir() / relative_path
        try:
            file_path.resolve().relative_to(get_upload_dir().resolve())
        except ValueError:
            return
        if file_path.is_file():
            file_path.unlink()
