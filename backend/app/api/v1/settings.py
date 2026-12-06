from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, Dict, List
from datetime import datetime, timedelta

from app.ai.predictor import train_model

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database_models import SystemSetting, User, VisitorSession

router = APIRouter()

# ============================================
# SCHEMAS
# ============================================
class SettingUpdate(BaseModel):
    setting_key: str
    setting_value: str

class SettingsBatchUpdate(BaseModel):
    settings: List[SettingUpdate]

class SettingResponse(BaseModel):
    id: int
    category: str
    setting_key: str
    setting_value: Optional[str]
    description: Optional[str]
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

class BatchUpdateResponse(BaseModel):
    message: str
    updated_keys: List[str]

class RetrainResponse(BaseModel):
    message: str
    new_version: str
    trained_at: str
    data_points: int

# ============================================
# HELPER: Get settings as dictionary
# ============================================
def get_settings_dict(db: Session, category: str) -> Dict[str, str]:
    """Mengambil semua settings dalam satu kategori sebagai dictionary"""
    settings = db.query(SystemSetting).filter(SystemSetting.category == category).all()
    return {s.setting_key: s.setting_value for s in settings}

# ============================================
# GET ALL SETTINGS BY CATEGORY
# ============================================
@router.get("/", response_model=Dict[str, Dict[str, str]], tags=["Settings"])
def get_all_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Ambil semua pengaturan, dikelompokkan per kategori"""
    categories = db.query(SystemSetting.category).distinct().all()
    result = {}
    for (cat,) in categories:
        result[cat] = get_settings_dict(db, cat)
    return result

@router.get("/{category}", response_model=Dict[str, str], tags=["Settings"])
def get_settings_by_category(
    category: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Ambil settings berdasarkan kategori (system/ai)"""
    return get_settings_dict(db, category)

# ============================================
# BATCH UPDATE SETTINGS
# ============================================
@router.put("/batch", response_model=BatchUpdateResponse, tags=["Settings"])
def update_settings_batch(
    data: SettingsBatchUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update multiple settings sekaligus"""
    try:
        updated_keys = []
        
        for item in data.settings:
            setting = db.query(SystemSetting).filter(
                SystemSetting.setting_key == item.setting_key
            ).first()
            
            if not setting:
                raise HTTPException(
                    status_code=404, 
                    detail=f"Setting '{item.setting_key}' tidak ditemukan di database."
                )
            
            setting.setting_value = item.setting_value
            setting.updated_by = current_user.id
            updated_keys.append(item.setting_key)
        
        db.commit()
        
        return BatchUpdateResponse(
            message=f"Berhasil memperbarui {len(updated_keys)} pengaturan",
            updated_keys=updated_keys
        )
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        print(f"❌ [BACKEND ERROR] Gagal update settings: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Database error: {str(e)}"
        )

# ============================================
# TRIGGER RETRAIN MODEL AI (DIPERBAIKI)
# ============================================
@router.post("/ai/retrain", response_model=RetrainResponse, tags=["Settings"])
def trigger_ai_retrain(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Trigger proses retrain model Machine Learning (Random Forest) secara manual.
    """
    try:
        # 1. Jalankan training model yang sebenarnya
        print("🔄 [AI] Memulai proses training model Random Forest...")
        success = train_model()
        
        if not success:
            raise HTTPException(
                status_code=500, 
                detail="Gagal melatih model. Data historis mungkin terlalu sedikit (minimal 7-14 hari data kunjungan diperlukan)."
            )
        
        print("✅ [AI] Model berhasil dilatih dan disimpan ke file .pkl!")

        total_sessions = db.query(VisitorSession).count()
        now = datetime.now()
        
        new_version_setting = db.query(SystemSetting).filter(SystemSetting.setting_key == "model_version").first()
        last_trained_setting = db.query(SystemSetting).filter(SystemSetting.setting_key == "last_trained").first()
        data_points_setting = db.query(SystemSetting).filter(SystemSetting.setting_key == "data_points").first()
        next_retrain_setting = db.query(SystemSetting).filter(SystemSetting.setting_key == "next_retrain").first()
        retrain_interval_setting = db.query(SystemSetting).filter(SystemSetting.setting_key == "retrain_interval").first()
        
        # Increment version (misal: v2.4 -> v2.5)
        new_v = "v3.0" # Default lompatan ke versi ML baru
        if new_version_setting and new_version_setting.setting_value:
            try:
                current_v = float(new_version_setting.setting_value.replace('v', ''))
                new_v = f"v{current_v + 0.1:.1f}"
            except ValueError:
                pass
                
        if new_version_setting:
            new_version_setting.setting_value = new_v
            new_version_setting.updated_by = current_user.id
        
        # Update timestamp
        if last_trained_setting:
            last_trained_setting.setting_value = now.strftime("%Y-%m-%d %H:%M:%S")
            last_trained_setting.updated_by = current_user.id
        
        # Update data points
        if data_points_setting:
            data_points_setting.setting_value = str(total_sessions)
            data_points_setting.updated_by = current_user.id
        
        # Update next_retrain (berdasarkan interval yang diatur di settings, default 30 hari)
        if next_retrain_setting:
            interval_days = 30
            if retrain_interval_setting and retrain_interval_setting.setting_value:
                try:
                    interval_days = int(retrain_interval_setting.setting_value)
                except ValueError:
                    pass
            
            next_date = now + timedelta(days=interval_days)
            next_retrain_setting.setting_value = next_date.strftime("%Y-%m-%d %H:%M:%S")
            next_retrain_setting.updated_by = current_user.id
        
        db.commit()
        
        return RetrainResponse(
            message="Model AI (Random Forest) berhasil dilatih ulang dengan data historis terbaru!",
            new_version=new_v,
            trained_at=now.strftime("%Y-%m-%d %H:%M:%S"),
            data_points=total_sessions
        )
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        print(f"❌ [BACKEND ERROR] Gagal retrain AI: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Retrain error: {str(e)}")