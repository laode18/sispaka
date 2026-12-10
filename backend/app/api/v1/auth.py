import token

import bcrypt
import secrets
from typing import Optional
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from jose import jwt
from pydantic import BaseModel, EmailStr, Field

from app.core.database import get_db
from app.core.config import settings
from app.core.security import get_current_user
from app.models.database_models import User, PasswordReset
from app.services.email_service import send_password_reset_email

router = APIRouter()

# ============================================
# PASSWORD HASHING (Native bcrypt, tanpa passlib)
# ============================================
def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Memverifikasi password plain text terhadap hash yang tersimpan."""
    try:
        return bcrypt.checkpw(
            plain_password.encode('utf-8'), 
            hashed_password.encode('utf-8')
        )
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    """Menghasilkan hash bcrypt dari password plain text."""
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')

# ============================================
# SCHEMAS (Pydantic Models)
# ============================================
class LoginRequest(BaseModel):
    username: str
    password: str
    remember_me: bool = False

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    # Validasi panjang password (Max 72 karakter adalah batas keras algoritma bcrypt)
    new_password: str = Field(
        ..., 
        min_length=6, 
        max_length=72, 
        description="Password harus antara 6 hingga 72 karakter"
    )

class UpdateProfileRequest(BaseModel):
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = None

# ============================================
# HELPER: JWT TOKEN
# ============================================
def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

# ============================================
# 1. LOGIN ENDPOINT
# ============================================
@router.post("/login", tags=["Authentication"])
def login(request: LoginRequest, db: Session = Depends(get_db)):
    """Endpoint login untuk Admin dengan fitur Remember Me."""
    user = db.query(User).filter(User.username == request.username).first()
    
    if not user or not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username atau password salah"
        )
    
    # LOGIKA REMEMBER ME:
    # Jika dicentang, berlaku 30 hari. Jika tidak, pakai default .env (24 jam)
    if request.remember_me:
        expires_delta = timedelta(days=30)
    else:
        expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    access_token = create_access_token(
        data={"sub": str(user.id), "role": user.role}, 
        expires_delta=expires_delta
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role
        }
    }

# ============================================
# 2. FORGOT PASSWORD (Kirim Link ke Email)
# ============================================
@router.post("/forgot-password", tags=["Authentication"])
def forgot_password(
    request: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Memicu proses reset password. Aman dari Email Enumeration."""
    user = db.query(User).filter(User.email == request.email).first()
    
    # Selalu return 200 OK meskipun email tidak ditemukan (Mencegah hacker menebak email yang terdaftar)
    if not user:
        return {"message": "Jika email terdaftar, instruksi reset telah dikirim."}

    token = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(hours=1)

    # Hapus token lama user ini jika ada (mencegah penumpukan)
    db.query(PasswordReset).filter(PasswordReset.user_id == user.id).delete()

    new_reset = PasswordReset(
        user_id=user.id,
        token=token,
        expires_at=expires_at
    )
    db.add(new_reset)
    db.commit()

    frontend_url = settings.FRONTEND_URL.rstrip("/")
    reset_link = f"{frontend_url}/admin/reset-password?token={token}"

    background_tasks.add_task(
        send_password_reset_email, 
        user.email, 
        user.full_name or user.username, 
        reset_link
    )

    return {"message": "Jika email terdaftar, instruksi reset telah dikirim."}


# ============================================
# 3. RESET PASSWORD (Proses Token & Ubah Password)
# ============================================
@router.post("/reset-password", tags=["Authentication"])
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    """Memvalidasi token dan memperbarui password pengguna."""
    reset_record = db.query(PasswordReset).filter(
        PasswordReset.token == request.token,
        PasswordReset.expires_at > datetime.utcnow()
    ).first()

    if not reset_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Token tidak valid atau telah kedaluwarsa."
        )

    user = db.query(User).filter(User.id == reset_record.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail="Pengguna tidak ditemukan."
        )

    # Update password dengan hash baru
    user.password_hash = get_password_hash(request.new_password)
    
    # Hapus token setelah berhasil digunakan (One-Time Use)
    db.delete(reset_record)
    db.commit()

    return {"message": "Kata sandi berhasil diubah. Silakan login dengan kata sandi baru."}


# ============================================
# 4. UPDATE PROFIL ADMIN SENDIRI (REAL)
# ============================================
@router.put("/me", tags=["Authentication"])
def update_my_profile(
    request: UpdateProfileRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Endpoint untuk admin memperbarui profil dan password mereka sendiri."""
    
    # 1. Verifikasi password saat ini JIKA user ingin mengubah password
    if request.new_password:
        if not request.current_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Password saat ini wajib diisi untuk mengubah password."
            )
        if not verify_password(request.current_password, current_user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Password saat ini salah."
            )

    # 2. Update Username (cek ketersediaan agar tidak duplikat)
    if request.username and request.username != current_user.username:
        existing = db.query(User).filter(
            User.username == request.username, 
            User.id != current_user.id
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Username sudah digunakan oleh pengguna lain."
            )
        current_user.username = request.username

    # 3. Update Email (cek ketersediaan agar tidak duplikat)
    if request.email and request.email != current_user.email:
        existing = db.query(User).filter(
            User.email == request.email, 
            User.id != current_user.id
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Email sudah digunakan oleh pengguna lain."
            )
        current_user.email = request.email

    # 4. Update Full Name
    if request.full_name is not None:
        current_user.full_name = request.full_name

    # 5. Update Password Baru (jika lolos validasi di langkah 1)
    if request.new_password:
        current_user.password_hash = get_password_hash(request.new_password)

    db.commit()
    db.refresh(current_user)

    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role
    }