from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.openapi.utils import get_openapi
import os
import datetime
from pathlib import Path 
import shutil
from app.utils.storage import get_upload_dir

# 1. Import config settings (Objek konfigurasi)
from app.core.config import settings as app_settings

# 2. Import database
from app.core.database import engine, Base

# 3. Import routers
from app.api.v1 import (
    visitors, 
    destinations, 
    analytics, 
    contact, 
    admin_contact, 
    auth, 
    qr_codes, 
    facilities, 
    content, 
    reports,
    websockets,
    weather,
    site_guidelines
)
from app.api.v1 import settings as settings_router

# ============================================
# INIT DATABASE
# ============================================
Base.metadata.create_all(bind=engine)


# ============================================
# INIT UPLOAD FOLDER (LOCAL & VERCEL)
# ============================================

UPLOAD_DIR_ABSOLUTE = get_upload_dir()

# Salin aset bawaan deployment ke direktori sementara Vercel
if os.getenv("VERCEL") == "1":
    BUNDLED_UPLOAD_DIR = (
        Path(__file__).resolve().parents[1]
        / Path(app_settings.UPLOAD_DIR).name
    )

    if BUNDLED_UPLOAD_DIR.exists():
        shutil.copytree(
            BUNDLED_UPLOAD_DIR,
            UPLOAD_DIR_ABSOLUTE,
            dirs_exist_ok=True
        )

# Buat direktori yang diperlukan
for folder in ("", "destinations", "galleries", "qrcodes", "guidelines"):
    (UPLOAD_DIR_ABSOLUTE / folder).mkdir(
        parents=True,
        exist_ok=True
    )


# ============================================
# APP INITIALIZATION
# ============================================
app = FastAPI(
    title="SISPATA API",
    description=(
        "Sistem Pendukung Keputusan Pariwisata Berkelanjutan Berbasis AI\n\n"
        "📌 **Catatan Keamanan:**\n"
        "Endpoint dengan ikon 🔒 memerlukan login admin terlebih dahulu. "
        "Klik tombol **Authorize** di pojok kanan atas untuk memasukkan token."
    ),
    version="1.0.0",
    openapi_tags=[
        {"name": "Root", "description": "Health check & info API"},
        {"name": "Authentication", "description": "Login admin & token generation"},
        {"name": "Destinations", "description": "Data destinasi (GET publik, POST admin)"},
        {"name": "Visitors", "description": "Check-in, tracking, check-out"},
        {"name": "Contact (Public)", "description": "Form kontak pengunjung"},
        {"name": "Admin Contact", "description": "🔒 Manajemen pesan masuk"},
        {"name": "Analytics & AI", "description": "Prediksi dan analitik"},
        {"name": "QR Code Management", "description": "🔒 Generate & kelola QR Code"},
        {"name": "Facilities", "description": "🔒 Manajemen fasilitas umum"},
        {"name": "Content Management", "description": "🔒 Manajemen konten website publik"},
        {"name": "Reports", "description": "🔒 Laporan dan riwayat unduhan"},
        {"name": "Settings", "description": "🔒 Konfigurasi sistem dan parameter AI"},
    ],
)

# ============================================
# CORS MIDDLEWARE
# ============================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=app_settings.CORS_ORIGINS.split(",") if isinstance(app_settings.CORS_ORIGINS, str) else app_settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================
# STATIC FILES (untuk upload gambar)
# ============================================
UPLOAD_URL_PREFIX = Path(app_settings.UPLOAD_DIR).name

app.mount(
    f"/{UPLOAD_URL_PREFIX}",
    StaticFiles(directory=str(UPLOAD_DIR_ABSOLUTE)),
    name="uploads"
)

# ============================================
# INCLUDE ROUTERS
# ============================================
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(destinations.router, prefix="/api/v1/destinations", tags=["Destinations"])
app.include_router(visitors.router, prefix="/api/v1/visitors", tags=["Visitors"])
app.include_router(analytics.router, prefix="/api/v1/analytics", tags=["Analytics & AI"])
app.include_router(contact.router, prefix="/api/v1/contact", tags=["Contact (Public)"])
app.include_router(admin_contact.router, prefix="/api/v1/admin/contact", tags=["Admin Contact"])
app.include_router(qr_codes.router, prefix="/api/v1/qrcodes", tags=["QR Code Management"])
app.include_router(facilities.router, prefix="/api/v1/facilities", tags=["Facilities"])
app.include_router(content.router, prefix="/api/v1/content", tags=["Content Management"])
app.include_router(reports.router, prefix="/api/v1/reports", tags=["Reports"])
app.include_router(settings_router.router, prefix="/api/v1/settings", tags=["Settings"])
app.include_router(websockets.router, tags=["WebSockets"])
app.include_router(weather.router, prefix="/api/v1/weather", tags=["Weather"])
app.include_router(site_guidelines.router, prefix="/api/v1/site-guidelines", tags=["Site Guidelines"])

# ============================================
# CUSTOM OPENAPI (untuk tombol Authorize di Swagger)
# ============================================
def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    
    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
        tags=app.openapi_tags,
    )
    
    # Tambahkan skema keamanan HTTP Bearer
    openapi_schema["components"]["securitySchemes"] = {
        "HTTPBearer": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
            "description": "Masukkan access token JWT yang didapat dari endpoint /api/auth/login"
        }
    }
    
    app.openapi_schema = openapi_schema
    return app.openapi_schema

app.openapi = custom_openapi

# ============================================
# ROOT ENDPOINT
# ============================================
@app.get("/", tags=["Root"])
def read_root():
    return {
        "message": "🏛️ SISPATA API - Sistem Pendukung Keputusan Pariwisata Berkelanjutan",
        "version": "1.0.0",
        "docs": "/docs",
        "status": "running"
    }

@app.get("/health", tags=["Root"])
def health_check():
    return {
        "status": "healthy", 
        "timestamp": datetime.datetime.now().isoformat()
    }