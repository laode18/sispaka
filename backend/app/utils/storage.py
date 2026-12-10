
import os
from pathlib import Path

from app.core.config import settings


def get_upload_dir() -> Path:
    """
    Mengembalikan direktori upload:
    - Lokal: backend/uploads
    - Vercel: /tmp/uploads
    """
    configured_path = Path(settings.UPLOAD_DIR)

    if os.getenv("VERCEL") == "1":
        return Path("/tmp") / configured_path.name

    return configured_path.resolve()
