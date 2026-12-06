from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from datetime import datetime
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database_models import DownloadLog, User
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

class DownloadLogCreate(BaseModel):
    report_type: str
    report_name: str
    format: str
    file_size: Optional[str] = None

class DownloadLogResponse(BaseModel):
    id: int
    report_type: str
    report_name: str
    format: str
    file_size: Optional[str]
    downloaded_at: datetime
    
    class Config:
        from_attributes = True

@router.get("/download-history", response_model=list[DownloadLogResponse], tags=["Reports"])
def get_download_history(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Ambil riwayat unduhan laporan"""
    logs = db.query(DownloadLog).order_by(desc(DownloadLog.downloaded_at)).limit(limit).all()
    return logs

@router.post("/log-download", response_model=DownloadLogResponse, tags=["Reports"])
def log_download(
    data: DownloadLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Catat setiap kali admin mengunduh laporan"""
    new_log = DownloadLog(
        report_type=data.report_type,
        report_name=data.report_name,
        format=data.format,
        file_size=data.file_size,
        user_id=current_user.id
    )
    db.add(new_log)
    db.commit()
    db.refresh(new_log)
    return new_log