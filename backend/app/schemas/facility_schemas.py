from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import Enum

class FacilityType(str, Enum):
    TOILET = "toilet"
    PARKING = "parking"
    HEALTH = "health"
    FOOD = "food"
    PRAYER = "prayer"
    OTHER = "other"

class FacilityStatus(str, Enum):
    ACTIVE = "active"
    MAINTENANCE = "maintenance"
    CLOSED = "closed"

class FacilityBase(BaseModel):
    name: str
    type: FacilityType
    location_description: Optional[str] = None
    latitude: float
    longitude: float
    status: FacilityStatus = FacilityStatus.ACTIVE
    condition_notes: Optional[str] = None

class FacilityCreate(FacilityBase):
    pass

class FacilityResponse(FacilityBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True