import csv
import io
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database_models import ContactMessage, User
from app.schemas.contact_schemas import ContactMessageResponse, ReplyMessage
from app.services.email_service import send_contact_reply_email

router = APIRouter()

# ============================================
# 1. GET ALL MESSAGES (ADMIN ONLY) 🔒
# ============================================
@router.get(
    "/",
    response_model=list[ContactMessageResponse],
    tags=["Admin Contact"],
    summary="🔒 Lihat semua pesan masuk (Admin Only)"
)
def get_all_messages(
    status: str = None,
    category: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(ContactMessage)
    if status:
        query = query.filter(ContactMessage.status == status)
    if category:
        query = query.filter(ContactMessage.category == category)
    
    return query.order_by(ContactMessage.created_at.desc()).all()


# ============================================
# 2. GET MESSAGE STATS (ADMIN ONLY) 🔒
# ============================================
@router.get(
    "/stats",
    tags=["Admin Contact"],
    summary="🔒 Statistik pesan (Admin Only)"
)
def get_message_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total = db.query(ContactMessage).count()
    unread = db.query(ContactMessage).filter(ContactMessage.status == 'unread').count()
    replied = db.query(ContactMessage).filter(ContactMessage.status == 'replied').count()
    
    category_stats = db.query(
        ContactMessage.category, 
        func.count(ContactMessage.id)
    ).group_by(ContactMessage.category).all()
    
    return {
        "total": total,
        "unread": unread,
        "replied": replied,
        "by_category": {cat: count for cat, count in category_stats}
    }


# ============================================
# 3. EXPORT MESSAGES TO CSV (ADMIN ONLY) 🔒
# ============================================
@router.get(
    "/export",
    tags=["Admin Contact"],
    summary="🔒 Export pesan ke CSV (Admin Only)"
)
def export_messages(
    status: str = None,
    category: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(ContactMessage)
    if status:
        query = query.filter(ContactMessage.status == status)
    if category:
        query = query.filter(ContactMessage.category == category)
    
    messages = query.order_by(ContactMessage.created_at.desc()).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    writer.writerow([
        "ID", "Nama", "Email", "Telepon", "Kategori", "Subjek", 
        "Pesan", "Status", "Balasan Admin", "Dikirim via Email", "Tanggal Dibuat"
    ])
    
    for m in messages:
        writer.writerow([
            m.id,
            m.name,
            m.email,
            m.phone or "",
            m.category,
            m.subject,
            m.message.replace('\n', ' | '),
            m.status,
            (m.reply_content or "").replace('\n', ' | '),
            "Ya" if getattr(m, 'reply_sent_via_email', False) else "Tidak",
            m.created_at.strftime("%Y-%m-%d %H:%M:%S") if m.created_at else ""
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=laporan_pesan_pengunjung.csv"
        }
    )


# ============================================
# 4. GET MESSAGE DETAIL (ADMIN ONLY) 🔒
# ============================================
@router.get(
    "/{message_id}",
    response_model=ContactMessageResponse,
    tags=["Admin Contact"],
    summary="🔒 Lihat detail pesan (Admin Only)"
)
def get_message_detail(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    message = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()
    if not message:
        raise HTTPException(status_code=404, detail="Pesan tidak ditemukan")
    
    if message.status == 'unread':
        message.status = 'read'
        db.commit()
        db.refresh(message)
    
    return message


# ============================================
# 5. REPLY TO MESSAGE (ADMIN ONLY) 🔒
# ============================================
@router.post(
    "/{message_id}/reply",
    response_model=ContactMessageResponse,
    tags=["Admin Contact"],
    summary="🔒 Balas pesan & kirim email (Admin Only)"
)
def reply_to_message(
    message_id: int,
    data: ReplyMessage,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    message = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()
    if not message:
        raise HTTPException(status_code=404, detail="Pesan tidak ditemukan")
    
    message.reply_content = data.reply_content
    message.replied_at = datetime.utcnow()
    message.status = 'replied'
    
    email_sent = False
    if data.send_email:
        # ✅ PERBAIKAN: Simpan hasil boolean dari fungsi email ke variabel
        email_sent = send_contact_reply_email(
            to_email=message.email,
            visitor_name=message.name,
            original_subject=message.subject,
            reply_content=data.reply_content
        )
    
    # ✅ PERBAIKAN: Simpan status pengiriman email ke database
    # Pastikan kolom 'reply_sent_via_email' sudah ditambahkan di model ContactMessage
    if hasattr(message, 'reply_sent_via_email'):
        message.reply_sent_via_email = email_sent
    
    db.commit()
    db.refresh(message)
    
    return message


# ============================================
# 6. DELETE MESSAGE (ADMIN ONLY) 🔒
# ============================================
@router.delete(
    "/{message_id}",
    tags=["Admin Contact"],
    summary="🔒 Hapus pesan (Admin Only)"
)
def delete_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    message = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()
    if not message:
        raise HTTPException(status_code=404, detail="Pesan tidak ditemukan")
    
    db.delete(message)
    db.commit()
    return {"message": f"Pesan ID {message_id} berhasil dihapus oleh admin '{current_user.username}'"}