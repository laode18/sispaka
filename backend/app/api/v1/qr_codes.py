from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import Optional
import os

from pathlib import Path
from app.utils.storage import get_upload_dir

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database_models import DestinationQRCode, Destination, User
from app.schemas.qr_schemas import QRCodeCreate, QRCodeResponse
from app.services.qr_service import generate_qr_code, save_qr_code_to_file
from app.core.config import settings

router = APIRouter()

# ============================================
# GENERATE QR CODE (ADMIN ONLY) 🔒
# ============================================
@router.post(
    "/",
    response_model=QRCodeResponse,
    tags=["QR Code Management"],
    summary="🔒 Generate QR Code baru (Admin Only)"
)
def generate_qr(
    data: QRCodeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Admin membuat QR Code baru untuk destinasi atau pintu masuk/keluar.
    """
    # 1. Validasi destination_id jika ada
    dest = None
    if data.destination_id:
        dest = db.query(Destination).filter(Destination.id == data.destination_id).first()
        if not dest:
            raise HTTPException(status_code=404, detail="Destinasi tidak ditemukan")
    
    # 2. Generate string QR unik jika tidak disediakan
    qr_string = data.qr_code_string
    if not qr_string:
        prefix = "ENTRANCE" if data.location_type == "entrance" else "EXIT" if data.location_type == "exit" else "DEST"
        # PERBAIKAN: Gunakan ID destinasi atau 'MAIN' karena tidak ada kolom site_code
        dest_identifier = f"LOC{data.destination_id}" if data.destination_id else "MAIN"
        qr_string = f"{prefix}-{dest_identifier}"
    
    # 3. Cek apakah QR string sudah ada
    existing = db.query(DestinationQRCode).filter(DestinationQRCode.qr_code_string == qr_string).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"QR Code '{qr_string}' sudah ada. Coba tambahkan angka atau gunakan custom string.")
    
    # 4. Simpan ke database dulu
    new_qr = DestinationQRCode(
        destination_id=data.destination_id,
        qr_code_string=qr_string,
        location_type=data.location_type,
        is_active=True
    )
    db.add(new_qr)
    db.commit()
    db.refresh(new_qr)
    
    # 5. Generate file PNG
    qr_folder = get_upload_dir() / "qrcodes"
    qr_folder.mkdir(parents=True, exist_ok=True)

    file_path = qr_folder / f"{qr_string}.png"
    save_qr_code_to_file(qr_string, str(file_path))
    
    # 6. Update path di database
    url_prefix = Path(settings.UPLOAD_DIR).name

    new_qr.qr_image_path = (
        f"/{url_prefix}/qrcodes/{qr_string}.png"
    )
    db.commit()
    db.refresh(new_qr)
    
    return new_qr


# ============================================
# GET ALL QR CODES (ADMIN ONLY) 🔒
# ============================================
@router.get(
    "/",
    response_model=list[QRCodeResponse],
    tags=["QR Code Management"],
    summary="🔒 Lihat semua QR Code (Admin Only)"
)
def get_all_qr_codes(
    destination_id: Optional[int] = Query(None),
    location_type: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Ambil daftar semua QR Code dengan filter opsional."""
    query = db.query(DestinationQRCode)
    
    if destination_id:
        query = query.filter(DestinationQRCode.destination_id == destination_id)
    if location_type:
        query = query.filter(DestinationQRCode.location_type == location_type)
    if is_active is not None:
        query = query.filter(DestinationQRCode.is_active == is_active)
    
    return query.order_by(DestinationQRCode.created_at.desc()).all()


# ============================================
# DOWNLOAD QR CODE IMAGE (ADMIN ONLY) 🔒
# ============================================
@router.get(
    "/{qr_id}/download",
    tags=["QR Code Management"],
    summary="🔒 Download QR Code sebagai PNG (Admin Only)"
)
def download_qr_code(
    qr_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Download QR Code dalam format PNG untuk dicetak.
    """
    qr = db.query(DestinationQRCode).filter(DestinationQRCode.id == qr_id).first()
    if not qr:
        raise HTTPException(status_code=404, detail="QR Code tidak ditemukan")
    
    # Jika file sudah ada di disk, kirim langsung
    if qr.qr_image_path and os.path.exists(qr.qr_image_path.lstrip('/')):
        file_path = qr.qr_image_path.lstrip('/')
        return StreamingResponse(
            open(file_path, "rb"),
            media_type="image/png",
            headers={"Content-Disposition": f"attachment; filename={qr.qr_code_string}.png"}
        )
    
    # Jika belum ada file, generate on-the-fly
    qr_bytes = generate_qr_code(qr.qr_code_string)
    
    return StreamingResponse(
        qr_bytes,
        media_type="image/png",
        headers={"Content-Disposition": f"attachment; filename={qr.qr_code_string}.png"}
    )


# ============================================
# TOGGLE QR CODE STATUS (ADMIN ONLY) 🔒
# ============================================
@router.patch(
    "/{qr_id}/toggle",
    response_model=QRCodeResponse,
    tags=["QR Code Management"],
    summary="🔒 Aktifkan/Nonaktifkan QR Code (Admin Only)"
)
def toggle_qr_status(
    qr_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Toggle status aktif/nonaktif QR Code."""
    qr = db.query(DestinationQRCode).filter(DestinationQRCode.id == qr_id).first()
    if not qr:
        raise HTTPException(status_code=404, detail="QR Code tidak ditemukan")
    
    qr.is_active = not qr.is_active
    db.commit()
    db.refresh(qr)
    
    return qr


# ============================================
# DELETE QR CODE (ADMIN ONLY) 🔒
# ============================================
@router.delete(
    "/{qr_id}",
    tags=["QR Code Management"],
    summary="🔒 Hapus QR Code (Admin Only)"
)
def delete_qr_code(
    qr_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Hapus QR Code dari database dan file PNG-nya."""
    qr = db.query(DestinationQRCode).filter(DestinationQRCode.id == qr_id).first()
    if not qr:
        raise HTTPException(status_code=404, detail="QR Code tidak ditemukan")
    
    # Hapus file PNG jika ada
    if qr.qr_image_path:
        file_path = qr.qr_image_path.lstrip('/')
        if os.path.exists(file_path):
            os.remove(file_path)
    
    db.delete(qr)
    db.commit()
    
    return {"message": f"QR Code '{qr.qr_code_string}' berhasil dihapus"}