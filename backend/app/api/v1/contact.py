from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.database_models import ContactMessage
from app.schemas.contact_schemas import ContactMessageCreate, ContactMessageResponse

router = APIRouter()

@router.post("/", response_model=ContactMessageResponse, status_code=201)
def submit_contact_message(data: ContactMessageCreate, db: Session = Depends(get_db)):
    """
    Endpoint untuk pengunjung mengirim pesan/kontak.
    Tidak perlu login.
    """
    new_message = ContactMessage(
        name=data.name,
        email=data.email,
        phone=data.phone,
        subject=data.subject,
        category=data.category,
        message=data.message,
        status="unread"
    )
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    
    return new_message

@router.get("/info")
def get_contact_info():
    """
    Informasi kontak resmi pengelola (ditampilkan di halaman Contact Us).
    """
    return {
        "office_address": "Kantor Pengelola Cagar Budaya Gua Liangkobori, Sulawesi Tenggara",
        "phone": "+62 812-3456-7890",
        "email": "info@liangkobori.go.id",
        "operational_hours": "Senin - Jumat: 08:00 - 17:00 WITA",
        "emergency_contact": "+62 811-9876-5432 (24 Jam)"
    }