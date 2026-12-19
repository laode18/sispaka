from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Enum, ForeignKey, DECIMAL, Date, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True)
    email = Column(String(100), unique=True, index=True)
    password_hash = Column(String(255))
    role = Column(Enum('admin', 'super_admin'), default='admin')
    full_name = Column(String(100), default="Administrator")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Destination(Base):
    __tablename__ = "destinations"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text)
    history_info = Column(Text)
    latitude = Column(DECIMAL(10, 8))
    longitude = Column(DECIMAL(11, 8))
    facilities = Column(Text)
    estimated_duration = Column(Integer)
    status = Column(Enum('active', 'maintenance', 'closed'), default='active')
    image_url = Column(String(255))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    galleries = relationship("DestinationGallery", back_populates="destination", cascade="all, delete-orphan")
    qr_codes = relationship("DestinationQRCode", back_populates="destination", cascade="all, delete-orphan")
    activities = relationship("VisitorActivity", back_populates="destination")


class DestinationGallery(Base):
    __tablename__ = "destination_galleries"
    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"))
    image_url = Column(String(255), nullable=False)
    caption = Column(String(100))
    is_featured = Column(Boolean, default=False)
    destination = relationship("Destination", back_populates="galleries")


class DestinationQRCode(Base):
    __tablename__ = "destination_qr_codes"
    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=True)
    qr_code_string = Column(String(100), unique=True, nullable=False)
    location_type = Column(Enum('entrance', 'inside', 'exit'), default='inside')
    is_active = Column(Boolean, default=True)
    qr_image_path = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    destination = relationship("Destination", back_populates="qr_codes")


class VisitorSession(Base):
    __tablename__ = "visitor_sessions"
    id = Column(Integer, primary_key=True, index=True)
    session_token = Column(String(100), unique=True, index=True, nullable=False)
    origin_region = Column(String(100))
    group_size = Column(Integer, default=1)
    weather_condition = Column(String(50), default="Tidak diketahui")
    temperature = Column(Float, nullable=True)
    start_time = Column(DateTime(timezone=True), server_default=func.now())
    end_time = Column(DateTime(timezone=True), nullable=True)
    total_duration_minutes = Column(Integer, default=0)
    status = Column(Enum('ongoing', 'completed'), default='ongoing')

    activities = relationship("VisitorActivity", back_populates="session", cascade="all, delete-orphan")
    feedback = relationship("VisitorFeedback", back_populates="session", uselist=False)


class VisitorActivity(Base):
    __tablename__ = "visitor_activities"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("visitor_sessions.id", ondelete="CASCADE"))
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"))
    arrival_time = Column(DateTime(timezone=True), server_default=func.now())
    departure_time = Column(DateTime(timezone=True), nullable=True)
    duration_minutes = Column(Integer, default=0)
    sequence_order = Column(Integer)
    session = relationship("VisitorSession", back_populates="activities")
    destination = relationship("Destination", back_populates="activities")


class VisitorFeedback(Base):
    __tablename__ = "visitor_feedback"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("visitor_sessions.id", ondelete="CASCADE"), unique=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="SET NULL"), nullable=True)
    rating = Column(Integer)
    comments = Column(Text)
    sentiment_score = Column(Float, nullable=True)
    sentiment_category = Column(String(20), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    session = relationship("VisitorSession", back_populates="feedback")
    destination = relationship("Destination", backref="feedbacks")


class ContactMessage(Base):
    __tablename__ = "contact_messages"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), nullable=False)
    phone = Column(String(20))
    subject = Column(String(200), nullable=False)
    category = Column(Enum('general', 'visit_info', 'suggestion', 'complaint', 'other'), default='general')
    message = Column(Text, nullable=False)
    status = Column(Enum('unread', 'read', 'replied'), default='unread')
    reply_content = Column(Text)
    replied_at = Column(DateTime(timezone=True), nullable=True)
    reply_sent_via_email = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class Facility(Base):
    __tablename__ = "facilities"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    type = Column(Enum('toilet', 'parking', 'health', 'food', 'prayer', 'other'), nullable=False)
    location_description = Column(String(255))
    latitude = Column(DECIMAL(10, 8), nullable=False)
    longitude = Column(DECIMAL(11, 8), nullable=False)
    status = Column(Enum('active', 'maintenance', 'closed'), default='active')
    condition_notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class SiteContent(Base):
    __tablename__ = "site_contents"
    id = Column(Integer, primary_key=True, index=True)
    section = Column(String(50), nullable=False)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class DownloadLog(Base):
    __tablename__ = "download_logs"
    id = Column(Integer, primary_key=True, index=True)
    report_type = Column(String(50), nullable=False)
    report_name = Column(String(200), nullable=False)
    format = Column(Enum('CSV', 'Excel', 'PDF'), nullable=False)
    file_size = Column(String(50))
    downloaded_at = Column(DateTime(timezone=True), server_default=func.now())
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))


class SystemSetting(Base):
    __tablename__ = "system_settings"
    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(50), nullable=False, index=True)
    setting_key = Column(String(100), nullable=False, unique=True, index=True)
    setting_value = Column(Text)
    description = Column(String(255))
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    updated_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))


class PasswordReset(Base):
    __tablename__ = "password_resets"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String(255), unique=True, nullable=False, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    user = relationship("User", backref="password_resets")

class SiteGuideline(Base):
    __tablename__ = "site_guidelines"
    id = Column(Integer, primary_key=True, index=True)
    destination_id = Column(Integer, ForeignKey("destinations.id", ondelete="CASCADE"), nullable=True)
    guideline_type = Column(Enum('achievement', 'rule', name='guideline_type_enum'), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    icon = Column(String(50), default="Award")
    image_url = Column(String(255), nullable=True)
    source_link = Column(String(500), nullable=True)
    order_index = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())