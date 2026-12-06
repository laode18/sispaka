from typing import Optional
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload
from datetime import datetime
import uuid
import csv
import io

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.websocket_manager import ws_manager
from app.services.sentiment_service import analyze_sentiment
from app.services.weather_service import get_current_weather
from app.models.database_models import (
    VisitorSession, VisitorActivity, DestinationQRCode, 
    Destination, VisitorFeedback, User
)
from app.schemas.visitor_schemas import SessionCreate, SessionResponse, ActivityCreate, ActivityResponse, FeedbackCreate

router = APIRouter()

# ============================================
# 1. CHECK-IN (PUBLIK)
# ============================================
@router.post("/check-in", response_model=SessionResponse, tags=["Visitors"])
def check_in(data: SessionCreate, db: Session = Depends(get_db)):
    session_token = f"VIS-{uuid.uuid4().hex[:12].upper()}"
    weather_data = get_current_weather()

    new_session = VisitorSession(
        session_token=session_token,
        origin_region=data.origin_region,
        group_size=data.group_size,
        weather_condition=weather_data["weather_condition"],
        temperature=weather_data["temperature"],
        status="ongoing"
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    return new_session

# ============================================
# 2. TRACK ACTIVITY (PUBLIK)
# ============================================
@router.post("/track-activity", response_model=ActivityResponse, tags=["Visitors"])
async def track_activity(data: ActivityCreate, db: Session = Depends(get_db)):
    session = db.query(VisitorSession).filter(
        VisitorSession.session_token == data.session_token,
        VisitorSession.status == "ongoing"
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Sesi kunjungan tidak ditemukan atau sudah selesai")

    qr = db.query(DestinationQRCode).filter(
        DestinationQRCode.qr_code_string == data.qr_code_string,
        DestinationQRCode.is_active == True
    ).first()
    if not qr:
        raise HTTPException(status_code=400, detail="QR Code tidak valid atau tidak aktif")

    # Ambil info destinasi (bisa None jika ini gerbang)
    dest = qr.destination
    dest_name = dest.name if dest else "Gerbang Masuk/Keluar"
    dest_lat = float(dest.latitude) if dest and dest.latitude else None
    dest_lng = float(dest.longitude) if dest and dest.longitude else None

    if qr.destination_id is None:
        # Buat response dummy yang aman untuk schema ActivityResponse
        response_data = {
            "id": 0,
            "destination_id": None,
            "destination_name": dest_name,
            "latitude": dest_lat,
            "longitude": dest_lng,
            "arrival_time": datetime.now(),
            "sequence_order": 0
        }
    else:
        # Logika normal untuk destinasi di dalam kawasan
        last_activity = db.query(VisitorActivity).filter(
            VisitorActivity.session_id == session.id,
            VisitorActivity.departure_time == None
        ).first()
        
        if last_activity:
            now = datetime.now()
            last_activity.departure_time = now
            last_activity.duration_minutes = int((now - last_activity.arrival_time).total_seconds() / 60)

        sequence = db.query(VisitorActivity).filter(VisitorActivity.session_id == session.id).count() + 1
        
        new_activity = VisitorActivity(
            session_id=session.id,
            destination_id=qr.destination_id,
            sequence_order=sequence
        )
        db.add(new_activity)
        db.commit()
        db.refresh(new_activity)
        
        response_data = {
            "id": new_activity.id,
            "destination_id": new_activity.destination_id,
            "destination_name": dest_name,
            "latitude": dest_lat,
            "longitude": dest_lng,
            "arrival_time": new_activity.arrival_time,
            "sequence_order": new_activity.sequence_order
        }

    await ws_manager.broadcast({
        "type": "VISITOR_MOVED",
        "session_token": session.session_token,
        "destination_name": dest_name,
        "latitude": dest_lat,
        "longitude": dest_lng,
        "timestamp": datetime.now().isoformat()
    })
    
    return response_data

# ============================================
# 3. CHECK-OUT (PUBLIK)
# ============================================
@router.post("/check-out", tags=["Visitors"])
def check_out(data: FeedbackCreate, db: Session = Depends(get_db)):
    session = db.query(VisitorSession).filter(
        VisitorSession.session_token == data.session_token,
        VisitorSession.status == "ongoing"
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Sesi tidak ditemukan")

    last_activity = db.query(VisitorActivity).filter(
        VisitorActivity.session_id == session.id,
        VisitorActivity.departure_time == None
    ).first()
    if last_activity:
        now = datetime.now()
        last_activity.departure_time = now
        last_activity.duration_minutes = int((now - last_activity.arrival_time).total_seconds() / 60)

    now = datetime.now()
    session.end_time = now
    session.total_duration_minutes = int((now - session.start_time).total_seconds() / 60)
    session.status = "completed"

    sentiment_result = analyze_sentiment(data.comments)

    feedback = VisitorFeedback(
        session_id=session.id,
        destination_id=data.destination_id,
        rating=data.rating,
        comments=data.comments,
        sentiment_score=sentiment_result["score"],
        sentiment_category=sentiment_result["category"]
    )
    db.add(feedback)
    db.commit()
    
    return {"message": "Terima kasih atas kunjungan Anda!", "duration_minutes": session.total_duration_minutes}

# ============================================
# 4. GET VISITS LIST (ADMIN ONLY) 🔒
# ============================================
@router.get(
    "/visits",
    tags=["Visitors"],
    summary="🔒 Lihat daftar riwayat kunjungan (Admin Only)"
)
def get_visits_list(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(VisitorSession).options(
        joinedload(VisitorSession.feedback)
    )
    
    if status and status != 'all':
        query = query.filter(VisitorSession.status == status)
    
    visits = query.order_by(VisitorSession.start_time.desc()).all()
    return visits

# ============================================
# 5. GET VISIT DETAIL (ADMIN ONLY) 🔒
# ============================================
@router.get(
    "/{session_id}/activities",
    tags=["Visitors"],
    summary="🔒 Lihat detail aktivitas dalam satu sesi (Admin Only)"
)
def get_visit_detail(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    session = db.query(VisitorSession).options(
        joinedload(VisitorSession.feedback),
        joinedload(VisitorSession.activities).joinedload(VisitorActivity.destination)
    ).filter(VisitorSession.id == session_id).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Sesi kunjungan tidak ditemukan")
    
    activities_data = []
    for act in session.activities:
        activities_data.append({
            "id": act.id,
            "sequence_order": act.sequence_order,
            "arrival_time": act.arrival_time,
            "departure_time": act.departure_time,
            "duration_minutes": act.duration_minutes,
            "site": act.destination.name if act.destination else "Lokasi Tidak Dikenal"
        })
    
    return {
        "visit": {
            "id": session.id,
            "status": session.status,
            "feedback": {
                "rating": session.feedback.rating if session.feedback else None,
                "comments": session.feedback.comments if session.feedback else None
            } if session.feedback else None
        },
        "activities": activities_data
    }

# ============================================
# 6. EXPORT VISITS TO CSV (ADMIN ONLY) 🔒
# ============================================
@router.get(
    "/export-visits",
    tags=["Visitors"],
    summary="🔒 Export riwayat kunjungan ke CSV (Admin Only)"
)
def export_visits(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sessions = db.query(VisitorSession).options(
        joinedload(VisitorSession.feedback)
    ).order_by(VisitorSession.start_time.desc()).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    writer.writerow([
        "Token Sesi", "Asal Daerah", "Jumlah Rombongan", "Waktu Check-in", 
        "Waktu Check-out", "Durasi (Menit)", "Status", "Rating", "Kesan & Pesan"
    ])
    
    for s in sessions:
        rating = s.feedback.rating if s.feedback else ""
        feedback = (s.feedback.comments or "").replace('\n', ' | ') if s.feedback else ""
        
        writer.writerow([
            s.session_token,
            s.origin_region or "Tidak diisi",
            s.group_size,
            s.start_time.strftime("%Y-%m-%d %H:%M:%S") if s.start_time else "",
            s.end_time.strftime("%Y-%m-%d %H:%M:%S") if s.end_time else "Belum Check-out",
            s.total_duration_minutes,
            s.status,
            rating,
            feedback
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=laporan_kunjungan.csv"
        }
    )

# ============================================
# 7. GET ACTIVE SESSIONS (MONITORING REAL-TIME) 🔒
# ============================================
@router.get(
    "/active-sessions",
    tags=["Visitors"],
    summary="🔒 Ambil sesi kunjungan yang sedang berlangsung (Admin Only)"
)
def get_active_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sessions = db.query(VisitorSession).options(
        joinedload(VisitorSession.activities).joinedload(VisitorActivity.destination)
    ).filter(
        VisitorSession.status == 'ongoing'
    ).order_by(
        VisitorSession.start_time.desc()
    ).all()
    
    result = []
    for session in sessions:
        duration_minutes = int((datetime.now() - session.start_time).total_seconds() / 60)
        
        current_location = None
        if session.activities:
            last_activity = max(session.activities, key=lambda x: x.arrival_time)
            current_location = last_activity.destination.name if last_activity.destination else None
        
        result.append({
            "id": session.id,
            "session_token": session.session_token,
            "origin_region": session.origin_region,
            "group_size": session.group_size,
            "start_time": session.start_time.isoformat() if session.start_time else None,
            "status": session.status,
            "duration_minutes": duration_minutes,
            "current_location": current_location,
            "activities_count": len(session.activities),
            "activities": [
                {
                    "id": act.id,
                    "destination_id": act.destination_id,
                    "destination_name": act.destination.name if act.destination else "Unknown",
                    "arrival_time": act.arrival_time.isoformat() if act.arrival_time else None,
                    "departure_time": act.departure_time.isoformat() if act.departure_time else None,
                    "duration_minutes": act.duration_minutes,
                    "sequence_order": act.sequence_order
                }
                for act in sorted(session.activities, key=lambda x: x.sequence_order)
            ]
        })
    
    return result

# ============================================
# 8. GET SESSION DETAIL WITH ROUTE (MONITORING) 🔒
# ============================================
@router.get(
    "/sessions/{session_id}/detail",
    tags=["Visitors"],
    summary="🔒 Ambil detail lengkap sesi dengan rute perjalanan (Admin Only)"
)
def get_session_detail(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    session = db.query(VisitorSession).options(
        joinedload(VisitorSession.activities).joinedload(VisitorActivity.destination),
        joinedload(VisitorSession.feedback)
    ).filter(VisitorSession.id == session_id).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Sesi tidak ditemukan")
    
    if session.status == 'ongoing':
        duration_minutes = int((datetime.now() - session.start_time).total_seconds() / 60)
    else:
        duration_minutes = session.total_duration_minutes or 0
    
    return {
        "id": session.id,
        "session_token": session.session_token,
        "origin_region": session.origin_region,
        "group_size": session.group_size,
        "start_time": session.start_time.isoformat() if session.start_time else None,
        "end_time": session.end_time.isoformat() if session.end_time else None,
        "total_duration_minutes": duration_minutes,
        "status": session.status,
        "feedback": {
            "rating": session.feedback.rating if session.feedback else None,
            "comments": session.feedback.comments if session.feedback else None
        } if session.feedback else None,
        "activities": [
            {
                "id": act.id,
                "destination_id": act.destination_id,
                "destination_name": act.destination.name if act.destination else "Unknown",
                "arrival_time": act.arrival_time.isoformat() if act.arrival_time else None,
                "departure_time": act.departure_time.isoformat() if act.departure_time else None,
                "duration_minutes": act.duration_minutes,
                "sequence_order": act.sequence_order,
                "latitude": float(act.destination.latitude) if act.destination and act.destination.latitude else None,
                "longitude": float(act.destination.longitude) if act.destination and act.destination.longitude else None
            }
            for act in sorted(session.activities, key=lambda x: x.sequence_order)
        ]
    }