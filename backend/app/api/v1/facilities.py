from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database_models import Facility, User
from app.schemas.facility_schemas import FacilityCreate, FacilityResponse

router = APIRouter()

@router.get("/", response_model=List[FacilityResponse], tags=["Facilities"])
def get_all_facilities(db: Session = Depends(get_db)):
    # Publik & Admin bisa lihat
    return db.query(Facility).all()

@router.post("/", response_model=FacilityResponse, tags=["Facilities"])
def create_facility(
    data: FacilityCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user) # Admin only
):
    new_facility = Facility(**data.dict())
    db.add(new_facility)
    db.commit()
    db.refresh(new_facility)
    return new_facility

@router.put("/{facility_id}", response_model=FacilityResponse, tags=["Facilities"])
def update_facility(
    facility_id: int,
    data: FacilityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    facility = db.query(Facility).filter(Facility.id == facility_id).first()
    if not facility:
        raise HTTPException(status_code=404, detail="Fasilitas tidak ditemukan")
    
    for key, value in data.dict().items():
        setattr(facility, key, value)
        
    db.commit()
    db.refresh(facility)
    return facility

@router.delete("/{facility_id}", tags=["Facilities"])
def delete_facility(
    facility_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    facility = db.query(Facility).filter(Facility.id == facility_id).first()
    if not facility:
        raise HTTPException(status_code=404, detail="Fasilitas tidak ditemukan")
    
    db.delete(facility)
    db.commit()
    return {"message": "Fasilitas berhasil dihapus"}