from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class SessionCreate(BaseModel):
    origin_region: Optional[str] = None
    group_size: int = 1

class SessionResponse(BaseModel):
    id: int
    session_token: str
    start_time: datetime
    status: str
    class Config:
        from_attributes = True

class ActivityCreate(BaseModel):
    session_token: str
    qr_code_string: str

class ActivityResponse(BaseModel):
    id: Optional[int] = None
    destination_id: Optional[int] = None
    destination_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    arrival_time: Optional[datetime] = None
    sequence_order: Optional[int] = None
    
    class Config:
        from_attributes = True

class FeedbackCreate(BaseModel):
    session_token: str
    rating: int
    comments: Optional[str] = None
    destination_id: Optional[int] = None