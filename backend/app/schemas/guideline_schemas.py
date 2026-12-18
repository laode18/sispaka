from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class SiteGuidelineBase(BaseModel):
    destination_id: Optional[int] = None
    guideline_type: str  # 'achievement' or 'rule'
    title: str
    description: str
    icon: str = "Award"
    image_url: Optional[str] = None
    source_link: Optional[str] = None
    order_index: int = 0
    is_active: bool = True


class SiteGuidelineCreate(BaseModel):
    """Schema untuk create via JSON (tanpa upload file - untuk testing/API)"""
    destination_id: Optional[int] = None
    guideline_type: str
    title: str
    description: str
    icon: str = "Award"
    image_url: Optional[str] = None
    source_link: Optional[str] = None
    order_index: int = 0
    is_active: bool = True


class SiteGuidelineUpdate(BaseModel):
    """Schema untuk update via JSON"""
    destination_id: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    image_url: Optional[str] = None
    source_link: Optional[str] = None
    order_index: Optional[int] = None
    is_active: Optional[bool] = None


class SiteGuidelineResponse(SiteGuidelineBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True