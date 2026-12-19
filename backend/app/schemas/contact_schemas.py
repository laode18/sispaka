from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from enum import Enum

class MessageCategory(str, Enum):
    GENERAL = "general"
    VISIT_INFO = "visit_info"
    SUGGESTION = "suggestion"
    COMPLAINT = "complaint"
    OTHER = "other"

class MessageStatus(str, Enum):
    UNREAD = "unread"
    READ = "read"
    REPLIED = "replied"

class ContactMessageCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    subject: str
    category: MessageCategory = MessageCategory.GENERAL
    message: str

class ContactMessageResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str] = None
    subject: str
    category: str
    message: str
    status: str
    reply_content: Optional[str] = None
    replied_at: Optional[datetime] = None
    reply_sent_via_email: Optional[bool] = False 
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class ReplyMessage(BaseModel):
    reply_content: str
    send_email: bool = True