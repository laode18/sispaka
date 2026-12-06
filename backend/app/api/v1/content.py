from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database_models import SiteContent, User

router = APIRouter()

class ContentUpdate(BaseModel):
    title: str
    content: str

@router.get("/", tags=["Content Management"])
def get_all_contents(db: Session = Depends(get_db)):
    return db.query(SiteContent).all()

@router.put("/{content_id}", tags=["Content Management"])
def update_content(
    content_id: int,
    data: ContentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content = db.query(SiteContent).filter(SiteContent.id == content_id).first()
    if not content:
        raise HTTPException(status_code=404, detail="Konten tidak ditemukan")
    
    content.title = data.title
    content.content = data.content
    db.commit()
    db.refresh(content)
    return content