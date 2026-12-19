from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from app.core.database import get_db
from app.models.database_models import SiteGuideline, Destination, User
from app.schemas.guideline_schemas import SiteGuidelineResponse
from app.core.security import get_current_user
from app.utils.file_handler import save_upload_file

router = APIRouter()


# ============================================
# PUBLIC ENDPOINTS
# ============================================
@router.get("/public", response_model=List[SiteGuidelineResponse], tags=["Site Guidelines"])
def get_public_guidelines(
    guideline_type: Optional[str] = None,
    destination_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Endpoint publik untuk mengambil daftar prestasi/aturan."""
    query = db.query(SiteGuideline).filter(SiteGuideline.is_active == True)
    
    if guideline_type:
        query = query.filter(SiteGuideline.guideline_type == guideline_type)
    
    # Jika destination_id diberikan, ambil yang spesifik + yang global
    if destination_id:
        query = query.filter(
            or_(
                SiteGuideline.destination_id == destination_id,
                SiteGuideline.destination_id.is_(None)
            )
        )
    
    return query.order_by(SiteGuideline.order_index).all()


# ============================================
# ADMIN ENDPOINTS
# ============================================
@router.get("/admin", response_model=List[SiteGuidelineResponse], tags=["Admin Guidelines"])
def get_admin_guidelines(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Endpoint admin untuk mengambil SEMUA guideline (aktif & nonaktif)."""
    return db.query(SiteGuideline).order_by(
        SiteGuideline.guideline_type,
        SiteGuideline.order_index
    ).all()


@router.post("/admin", response_model=SiteGuidelineResponse, tags=["Admin Guidelines"])
async def create_guideline(
    guideline_type: str = Form(...),
    title: str = Form(...),
    description: str = Form(...),
    icon: str = Form("Award"),
    destination_id: Optional[str] = Form(None), # ✅ Diubah ke str untuk menangani string kosong ""
    source_link: Optional[str] = Form(None),
    order_index: int = Form(0),
    is_active: bool = Form(True),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Endpoint admin untuk membuat guideline baru dengan upload gambar opsional."""
    # ✅ Parse destination_id secara manual agar tidak error 422 saat kosong
    parsed_dest_id = None
    if destination_id and destination_id.strip():
        try:
            parsed_dest_id = int(destination_id)
            dest = db.query(Destination).filter(Destination.id == parsed_dest_id).first()
            if not dest:
                raise HTTPException(status_code=404, detail="Destination not found")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid destination_id format")
    
    image_url = None
    if image and image.filename:
        try:
            image_url = save_upload_file(image, "guidelines")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Gagal menyimpan gambar: {str(e)}")
    
    new_guideline = SiteGuideline(
        destination_id=parsed_dest_id,
        guideline_type=guideline_type,
        title=title,
        description=description,
        icon=icon,
        image_url=image_url,
        source_link=source_link,
        order_index=order_index,
        is_active=is_active,
    )
    db.add(new_guideline)
    db.commit()
    db.refresh(new_guideline)
    return new_guideline


@router.put("/admin/{guideline_id}", response_model=SiteGuidelineResponse, tags=["Admin Guidelines"])
async def update_guideline(
    guideline_id: int,
    title: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    icon: Optional[str] = Form(None),
    source_link: Optional[str] = Form(None),
    order_index: Optional[int] = Form(None),
    is_active: Optional[bool] = Form(None),
    destination_id: Optional[str] = Form(None), # ✅ Diubah ke str untuk menangani string kosong ""
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Endpoint admin untuk update guideline dengan gambar opsional."""
    guideline = db.query(SiteGuideline).filter(SiteGuideline.id == guideline_id).first()
    if not guideline:
        raise HTTPException(status_code=404, detail="Guideline not found")
    
    # ✅ Parse destination_id secara manual
    if destination_id is not None:
        if destination_id.strip():
            try:
                parsed_dest_id = int(destination_id)
                dest = db.query(Destination).filter(Destination.id == parsed_dest_id).first()
                if not dest:
                    raise HTTPException(status_code=404, detail="Destination not found")
                guideline.destination_id = parsed_dest_id
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid destination_id format")
        else:
            guideline.destination_id = None
    
    # Update field teks (hanya jika dikirim)
    if title is not None:
        guideline.title = title
    if description is not None:
        guideline.description = description
    if icon is not None:
        guideline.icon = icon
    if source_link is not None:
        guideline.source_link = source_link if source_link != "" else None
    if order_index is not None:
        guideline.order_index = order_index
    if is_active is not None:
        guideline.is_active = is_active
    
    if image and image.filename:
        try:
            guideline.image_url = save_upload_file(image, "guidelines")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Gagal menyimpan gambar: {str(e)}")
    
    db.commit()
    db.refresh(guideline)
    return guideline


@router.delete("/admin/{guideline_id}", tags=["Admin Guidelines"])
def delete_guideline(
    guideline_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Endpoint admin untuk menghapus guideline."""
    guideline = db.query(SiteGuideline).filter(SiteGuideline.id == guideline_id).first()
    if not guideline:
        raise HTTPException(status_code=404, detail="Guideline not found")
    
    db.delete(guideline)
    db.commit()
    return {"message": "Guideline deleted successfully"}