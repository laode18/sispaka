import os
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database_models import Destination, DestinationGallery, DestinationQRCode, VisitorActivity, VisitorFeedback, VisitorSession, User
from app.schemas.destination_schemas import DestinationResponse
from app.utils.file_handler import save_upload_file

router = APIRouter()

# ============================================
# 1. GET ALL DESTINATIONS (PUBLIK & ADMIN)
# ============================================
@router.get(
    "/",
    response_model=list[DestinationResponse],
    tags=["Destinations"],
    summary="🌐 Lihat semua destinasi (Publik - Tanpa Login)"
)
def get_all_destinations(
    include_all: bool = False,
    db: Session = Depends(get_db)
):
    query = db.query(Destination)
    if not include_all:
        query = query.filter(Destination.status == "active")
    return query.all()


# ============================================
# 2. REKOMENDASI DESTINASI TERBAIK (PUBLIK)
# ============================================
@router.get(
    "/recommendations", 
    tags=["Destinations"],
    summary="🌐 Lihat rekomendasi destinasi terbaik berdasarkan algoritma"
)
def get_top_recommendations(db: Session = Depends(get_db)):
    activity_stats = db.query(
        VisitorActivity.destination_id,
        func.count(VisitorActivity.id).label('visit_count'),
        func.avg(VisitorActivity.duration_minutes).label('avg_duration')
    ).group_by(VisitorActivity.destination_id).subquery()

    feedback_stats = db.query(
        VisitorFeedback.destination_id,
        func.avg(VisitorFeedback.rating).label('avg_rating')
    ).group_by(VisitorFeedback.destination_id).subquery()

    results = db.query(
        Destination,
        func.coalesce(activity_stats.c.visit_count, 0).label('visit_count'),
        func.coalesce(activity_stats.c.avg_duration, 0).label('avg_duration'),
        func.coalesce(feedback_stats.c.avg_rating, 0).label('avg_rating')
    ).outerjoin(
        activity_stats, Destination.id == activity_stats.c.destination_id
    ).outerjoin(
        feedback_stats, Destination.id == feedback_stats.c.destination_id
    ).filter(Destination.status == 'active').all()

    if not results:
        return []

    max_visits = max([float(r.visit_count) for r in results]) or 1.0
    max_duration = max([float(r.avg_duration) for r in results]) or 1.0

    scored_results = []
    for r in results:
        visit_count = float(r.visit_count) if r.visit_count is not None else 0.0
        avg_duration = float(r.avg_duration) if r.avg_duration is not None else 0.0
        avg_rating = float(r.avg_rating) if r.avg_rating is not None else 0.0

        norm_rating = (avg_rating / 5.0) * 100
        norm_visits = (visit_count / max_visits) * 100
        norm_duration = (avg_duration / max_duration) * 100
        
        score = (norm_rating * 0.4) + (norm_visits * 0.3) + (norm_duration * 0.3)
        
        scored_results.append({
            "id": r.Destination.id,
            "name": r.Destination.name,
            "description": r.Destination.description,
            "image_url": r.Destination.image_url,
            "estimated_duration": r.Destination.estimated_duration,
            "visit_count": int(visit_count),
            "avg_rating": round(avg_rating, 1),
            "recommendation_score": round(score, 1)
        })
    
    scored_results.sort(key=lambda x: x["recommendation_score"], reverse=True)
    return scored_results[:3]


# ============================================
# 3. GET DESTINATION DETAIL (PUBLIK)
# ============================================
@router.get(
    "/{destination_id}",
    response_model=DestinationResponse,
    tags=["Destinations"],
    summary="🌐 Lihat detail destinasi"
)
def get_destination_detail(destination_id: int, db: Session = Depends(get_db)):
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destinasi tidak ditemukan")
    return dest


# ============================================
# 4. GET REVIEWS PER DESTINATION (PUBLIK)
# ============================================
@router.get(
    "/{destination_id}/reviews",
    tags=["Destinations"],
    summary="🌐 Lihat ulasan dan rating untuk destinasi tertentu"
)
def get_destination_reviews(destination_id: int, db: Session = Depends(get_db)):
    avg_rating = db.query(func.avg(VisitorFeedback.rating)).filter(
        VisitorFeedback.destination_id == destination_id
    ).scalar() or 0.0
    
    reviews = db.query(VisitorFeedback).filter(
        VisitorFeedback.destination_id == destination_id
    ).order_by(VisitorFeedback.created_at.desc()).limit(20).all()
    
    return {
        "average_rating": round(float(avg_rating), 1),
        "total_reviews": len(reviews),
        "reviews": [
            {
                "id": r.id,
                "rating": r.rating,
                "comments": r.comments,
                "sentiment_score": r.sentiment_score,
                "sentiment_category": r.sentiment_category,
                "created_at": r.created_at.strftime("%d %b %Y") if r.created_at else "Baru saja"
            }
            for r in reviews
        ]
    }


# ============================================
# 5. CREATE DESTINATION (ADMIN ONLY)
# ============================================
@router.post(
    "/",
    response_model=DestinationResponse,
    tags=["Destinations"],
    summary="🔒 Tambah destinasi baru (Admin Only)"
)
async def create_destination(
    name: str = Form(...),
    description: str = Form(...),
    history_info: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    facilities: Optional[str] = Form(None),
    estimated_duration: Optional[int] = Form(None),
    status: str = Form("active"),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    image_url = None
    if image:
        image_url = save_upload_file(image, "destinations")
    
    new_dest = Destination(
        name=name,
        description=description,
        history_info=history_info,
        latitude=latitude,
        longitude=longitude,
        facilities=facilities,
        estimated_duration=estimated_duration,
        image_url=image_url,
        status=status
    )
    db.add(new_dest)
    db.commit()
    db.refresh(new_dest)
    return new_dest


# ============================================
# 6. UPDATE DESTINATION (ADMIN ONLY)
# ============================================
@router.put(
    "/{destination_id}",
    response_model=DestinationResponse,
    tags=["Destinations"],
    summary="🔒 Update destinasi (Admin Only)"
)
async def update_destination(
    destination_id: int,
    name: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    history_info: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    facilities: Optional[str] = Form(None),
    estimated_duration: Optional[str] = Form(None),
    status: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destinasi tidak ditemukan")
    
    if name is not None: dest.name = name
    if description is not None: dest.description = description
    if history_info is not None: dest.history_info = history_info
    if latitude is not None: dest.latitude = latitude
    if longitude is not None: dest.longitude = longitude
    if facilities is not None: dest.facilities = facilities
    
    # ✅ PERBAIKAN 1: Validasi integer dengan try/except untuk mencegah crash
    if estimated_duration is not None and str(estimated_duration).strip() != "":
        try:
            dest.estimated_duration = int(estimated_duration)
        except ValueError:
            raise HTTPException(status_code=400, detail="estimated_duration harus berupa angka bulat yang valid.")
    elif str(estimated_duration).strip() == "":
        dest.estimated_duration = None
        
    if status is not None: dest.status = status
    
    if image:
        dest.image_url = save_upload_file(image, "destinations")
    
    db.commit()
    db.refresh(dest)
    return dest


# ============================================
# 7. SOFT DELETE: CLOSE DESTINATION (ADMIN ONLY)
# ============================================
@router.patch(
    "/{destination_id}/close",
    tags=["Destinations"],
    summary="🔒 Tutup/Nonaktifkan destinasi (Soft Delete)"
)
def close_destination(
    destination_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destinasi tidak ditemukan")
    
    dest.status = "closed"
    db.commit()
    return {"message": f"Destinasi '{dest.name}' berhasil dinonaktifkan (Status: Closed)"}


# ============================================
# 8. HARD DELETE: PERMANENTLY REMOVE (ADMIN ONLY)
# ============================================
@router.delete(
    "/{destination_id}",
    tags=["Destinations"],
    summary="🔒 Hapus destinasi secara permanen (Hard Delete)"
)
def delete_destination(
    destination_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destinasi tidak ditemukan")
    
    # Hapus permanen dari database
    db.delete(dest)
    db.commit()
    return {"message": f"Destinasi '{dest.name}' berhasil dihapus secara permanen dari database."}


# ============================================
# 9. DESTINATION GALLERIES MANAGEMENT (ADMIN ONLY) 🔒
# ============================================
# ✅ PERBAIKAN 2: Import duplikat di tengah file telah dihapus dan dipindahkan ke atas

@router.get("/{destination_id}/galleries", tags=["Destinations"])
def get_destination_galleries(
    destination_id: int,
    db: Session = Depends(get_db)
):
    """Mengambil semua gambar galeri untuk destinasi tertentu."""
    galleries = db.query(DestinationGallery).filter(
        DestinationGallery.destination_id == destination_id
    ).order_by(DestinationGallery.is_featured.desc(), DestinationGallery.id.asc()).all()
    
    return [
        {
            "id": g.id,
            "destination_id": g.destination_id,
            "image_url": g.image_url,
            "caption": g.caption,
            "is_featured": g.is_featured
        }
        for g in galleries
    ]

@router.post("/{destination_id}/gallery", tags=["Destinations"])
async def add_destination_gallery(
    destination_id: int,
    image: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    is_featured: bool = Form(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Menambahkan gambar baru ke galeri destinasi."""
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destination not found")
    
    # Simpan file gambar ke folder uploads/galleries
    image_url = save_upload_file(image, "galleries")
    
    new_gallery = DestinationGallery(
        destination_id=destination_id,
        image_url=image_url,
        caption=caption,
        is_featured=is_featured
    )
    db.add(new_gallery)
    db.commit()
    db.refresh(new_gallery)
    
    return {
        "message": "Gallery image added successfully",
        "data": {
            "id": new_gallery.id,
            "image_url": new_gallery.image_url,
            "caption": new_gallery.caption,
            "is_featured": new_gallery.is_featured
        }
    }

@router.delete("/gallery/{gallery_id}", tags=["Destinations"])
def delete_destination_gallery(
    gallery_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Menghapus gambar dari galeri destinasi."""
    gallery = db.query(DestinationGallery).filter(DestinationGallery.id == gallery_id).first()
    if not gallery:
        raise HTTPException(status_code=404, detail="Gallery image not found")
    
    # ✅ PERBAIKAN 3: Hapus file fisik gambar jika ada
    if gallery.image_url:
        try:
            # Hapus leading slash untuk membuat path relatif (misal: "uploads/galleries/filename.jpg")
            relative_path = gallery.image_url.lstrip('/')
            # Gabungkan dengan direktori kerja saat ini untuk mendapatkan path absolut
            file_path = os.path.join(os.getcwd(), relative_path)
            
            if os.path.exists(file_path):
                os.remove(file_path)
        except Exception as e:
            # Log error tapi tetap lanjut hapus dari database agar proses tidak macet
            print(f"Warning: Gagal menghapus file fisik {gallery.image_url}: {e}")
    
    db.delete(gallery)
    db.commit()
    
    return {"message": "Gallery image deleted successfully"}