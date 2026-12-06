import os
import uuid
from fastapi import UploadFile, HTTPException
from app.core.config import settings

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

def save_upload_file(upload_file: UploadFile, folder: str) -> str:
    # Validasi ekstensi
    ext = upload_file.filename.split(".")[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Format gambar tidak didukung (hanya jpg, png, webp)")
    
    # Buat folder jika belum ada
    upload_path = os.path.join(settings.UPLOAD_DIR, folder)
    os.makedirs(upload_path, exist_ok=True)
    
    # Generate nama file unik
    filename = f"{uuid.uuid4().hex}.{ext}"
    file_path = os.path.join(upload_path, filename)
    
    # Simpan file
    with open(file_path, "wb") as buffer:
        buffer.write(upload_file.file.read())
        
    # Return URL path relatif
    return f"/{settings.UPLOAD_DIR}/{folder}/{filename}"