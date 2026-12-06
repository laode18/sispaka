from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class QRCodeCreate(BaseModel):
    destination_id: Optional[int] = None
    qr_code_string: Optional[str] = None  # Jika kosong, akan di-generate otomatis
    location_type: str = "inside"  # entrance, inside, exit

class QRCodeResponse(BaseModel):
    id: int
    destination_id: Optional[int] = None
    qr_code_string: str
    location_type: str
    is_active: bool
    qr_image_path: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True