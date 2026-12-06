from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class GalleryBase(BaseModel):
    image_url: str
    caption: Optional[str] = None
    is_featured: bool = False

class GalleryResponse(GalleryBase):
    id: int
    class Config:
        from_attributes = True

class DestinationBase(BaseModel):
    name: str
    description: Optional[str] = None
    history_info: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    facilities: Optional[str] = None
    estimated_duration: Optional[int] = None
    status: str = "active"
    image_url: Optional[str] = None

class DestinationCreate(DestinationBase):
    pass

class DestinationResponse(DestinationBase):
    id: int
    created_at: datetime
    galleries: List[GalleryResponse] = []
    
    class Config:
        from_attributes = True