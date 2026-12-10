from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status, Query # ✅ Tambahkan Query
from sqlalchemy.orm import Session
from sqlalchemy import func, outerjoin
from typing import Optional, List

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database_models import Destination, DestinationGallery, User, VisitorFeedback, VisitorActivity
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
    include_all: bool = Query(False, description="Jika True, sertakan destinasi dengan status maintenance/closed"),
    db: Session = Depends(get_db)
):
    """
    Endpoint untuk menampilkan daftar destinasi wisata.
    - Publik: include_all=False (default) -> Hanya 'active'
    - Admin: include_all=True -> Semua status
    """
    query = db.query(Destination)
    
    # Jika tidak diminta semua, filter hanya yang active
    if not include_all:
        query = query.filter(Destination.status == "active")
        
    return query.all()


# ============================================
# 2. REKOMENDASI DESTINASI TERBAIK (PUBLIK) 🌐
# ============================================
@router.get(
    "/recommendations", 
    tags=["Destinations"],
    summary="🌐 Lihat rekomendasi destinasi terbaik berdasarkan algoritma (Publik)"
)
def get_top_recommendations(db: Session = Depends(get_db)):
    """
    Mengurutkan destinasi berdasarkan algoritma rekomendasi:
    Score = (Rating Norm * 0.4) + (Kunjungan Norm * 0.3) + (Durasi Norm * 0.3)
    """
    # 1. Subquery untuk statistik aktivitas (kunjungan & durasi)
    activity_stats = db.query(
        VisitorActivity.destination_id,
        func.count(VisitorActivity.id).label('visit_count'),
        func.avg(VisitorActivity.duration_minutes).label('avg_duration')
    ).group_by(VisitorActivity.destination_id).subquery()

    # 2. Subquery untuk statistik rating
    feedback_stats = db.query(
        VisitorFeedback.destination_id,
        func.avg(VisitorFeedback.rating).label('avg_rating')
    ).group_by(VisitorFeedback.destination_id).subquery()

    # 3. Query utama: Join Destination dengan statistik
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

    # 4. Cari nilai maksimal untuk normalisasi (Konversi ke float agar aman)
    max_visits = max([float(r.visit_count) for r in results]) or 1.0
    max_duration = max([float(r.avg_duration) for r in results]) or 1.0

    scored_results = []
    for r in results:
        # Konversi eksplisit ke float untuk mencegah TypeError (Decimal / float)
        visit_count = float(r.visit_count) if r.visit_count is not None else 0.0
        avg_duration = float(r.avg_duration) if r.avg_duration is not None else 0.0
        avg_rating = float(r.avg_rating) if r.avg_rating is not None else 0.0

        # Normalisasi ke skala 0-100
        norm_rating = (avg_rating / 5.0) * 100
        norm_visits = (visit_count / max_visits) * 100
        norm_duration = (avg_duration / max_duration) * 100
        
        # Hitung Skor Akhir dengan Bobot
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
    
    # 5. Urutkan berdasarkan skor tertinggi dan ambil Top 3
    scored_results.sort(key=lambda x: x["recommendation_score"], reverse=True)
    
    return scored_results[:3]


# ============================================
# 3. GET DESTINATION DETAIL (PUBLIK)
# ============================================
@router.get(
    "/{destination_id}",
    response_model=DestinationResponse,
    tags=["Destinations"],
    summary="🌐 Lihat detail destinasi (Publik - Tanpa Login)"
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
        status="active"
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
    estimated_duration: Optional[int] = Form(None),
    status: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destinasi tidak ditemukan")
    
    if name: dest.name = name
    if description: dest.description = description
    if history_info: dest.history_info = history_info
    if latitude is not None: dest.latitude = latitude
    if longitude is not None: dest.longitude = longitude
    if facilities: dest.facilities = facilities
    if estimated_duration: dest.estimated_duration = estimated_duration
    if status: dest.status = status
    
    if image:
        dest.image_url = save_upload_file(image, "destinations")
    
    db.commit()
    db.refresh(dest)
    return dest


# ============================================
# 7. DELETE DESTINATION (ADMIN ONLY)
# ============================================
@router.delete(
    "/{destination_id}",
    tags=["Destinations"],
    summary="🔒 Nonaktifkan destinasi (Admin Only)"
)
def delete_destination(
    destination_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destinasi tidak ditemukan")
    
    dest.status = "closed"
    db.commit()
    return {"message": f"Destinasi '{dest.name}' berhasil dinonaktifkan"}


# ============================================
# 8. ADD TO GALLERY (ADMIN ONLY)
# ============================================
@router.post(
    "/{destination_id}/gallery",
    tags=["Destinations"],
    summary="🔒 Tambah foto ke galeri destinasi (Admin Only)"
)
async def add_to_gallery(
    destination_id: int,
    image: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    is_featured: bool = Form(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dest = db.query(Destination).filter(Destination.id == destination_id).first()
    if not dest:
        raise HTTPException(status_code=404, detail="Destinasi tidak ditemukan")
    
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
        "message": "✅ Gambar berhasil ditambahkan ke galeri",
        "data": new_gallery
    }