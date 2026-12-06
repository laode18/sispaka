import os
import joblib
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from app.core.database import SessionLocal
from app.models.database_models import VisitorSession

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model_kunjungan.pkl")
WEATHER_MAPPING_PATH = os.path.join(os.path.dirname(__file__), "weather_mapping.pkl")
METRICS_PATH = os.path.join(os.path.dirname(__file__), "model_metrics.pkl")  # ✅ BARU

def train_model():
    """
    Melatih model Random Forest dengan fitur: bulan, hari_dalam_minggu, is_weekend, dan cuaca.
    """
    db = SessionLocal()
    try:
        start_date = datetime.now() - timedelta(days=365)
        sessions = db.query(VisitorSession).filter(
            VisitorSession.start_time >= start_date
        ).all()

        if not sessions or len(sessions) < 14:
            print("[AI Predictor] Data historis terlalu sedikit untuk training.")
            return False

        df = pd.DataFrame([{
            'date': s.start_time.date(),
            'weather': s.weather_condition or 'Tidak Diketahui'
        } for s in sessions])

        df_daily = df.groupby('date').agg(
            visitors=('date', 'count'),
            weather=('weather', lambda x: x.mode()[0] if not x.mode().empty else 'Tidak Diketahui')
        ).reset_index()

        df_daily['date'] = pd.to_datetime(df_daily['date'])
        df_daily['month'] = df_daily['date'].dt.month
        df_daily['day_of_week'] = df_daily['date'].dt.dayofweek
        df_daily['is_weekend'] = df_daily['day_of_week'].apply(lambda x: 1 if x >= 5 else 0)
        df_daily['weather_encoded'], weather_categories = pd.factorize(df_daily['weather'])
        
        weather_mapping = {cat: idx for idx, cat in enumerate(weather_categories)}
        joblib.dump(weather_mapping, WEATHER_MAPPING_PATH)
        
        X = df_daily[['month', 'day_of_week', 'is_weekend', 'weather_encoded']]
        y = df_daily['visitors']
        
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        model = RandomForestRegressor(n_estimators=100, random_state=42, max_depth=6)
        model.fit(X_train, y_train)
        
        # Hitung metrik evaluasi model yang sebenarnya
        predictions = model.predict(X_test)
        mae = float(np.mean(np.abs(predictions - y_test)))
        
        # Hitung R² score (koefisien determinasi)
        ss_res = np.sum((y_test - predictions) ** 2)
        ss_tot = np.sum((y_test - np.mean(y_test)) ** 2)
        r2_score = float(1 - (ss_res / ss_tot)) if ss_tot > 0 else 0.0
        
        # Hitung akurasi persentase (berdasarkan MAE relatif terhadap rata-rata aktual)
        avg_actual = float(np.mean(y_test)) if len(y_test) > 0 else 1.0
        accuracy_pct = max(0.0, min(100.0, 100.0 - (mae / avg_actual) * 100.0))
        
        print(f"[AI Predictor] Model berhasil dilatih!")
        print(f"  - MAE: {mae:.2f} pengunjung/hari")
        print(f"  - R² Score: {r2_score:.3f}")
        print(f"  - Akurasi: {accuracy_pct:.1f}%")
        print(f"  - Data Points (test): {len(y_test)}")
        
        # Simpan model DAN metriknya
        joblib.dump(model, MODEL_PATH)
        
        metrics = {
            "mae": round(mae, 2),
            "r2_score": round(r2_score, 3),
            "accuracy": round(accuracy_pct, 1),
            "data_points": len(y_test),
            "total_training_samples": len(df_daily),
            "model_type": "Random Forest Regressor",
            "last_trained": datetime.now().isoformat()
        }
        joblib.dump(metrics, METRICS_PATH)
        
        return True
        
    except Exception as e:
        print(f"[AI Predictor Error] Gagal melatih model: {e}")
        return False
    finally:
        db.close()


def get_model_metrics() -> dict:
    """Mengembalikan metrik evaluasi model (MAE, akurasi, R², dll)."""
    if not os.path.exists(METRICS_PATH):
        # Jika metrik belum ada, coba training dulu
        print("[AI Predictor] Metrik model tidak ditemukan. Melakukan training otomatis...")
        train_model()
        
        if not os.path.exists(METRICS_PATH):
            # Fallback jika data masih terlalu sedikit
            return {
                "mae": 0.0,
                "r2_score": 0.0,
                "accuracy": 0.0,
                "data_points": 0,
                "total_training_samples": 0,
                "model_type": "Random Forest Regressor",
                "last_trained": None,
                "status": "insufficient_data"
            }
    
    try:
        metrics = joblib.load(METRICS_PATH)
        metrics["status"] = "active"
        return metrics
    except Exception as e:
        print(f"[AI Predictor Error] Gagal membaca metrik: {e}")
        return {
            "mae": 0.0, "r2_score": 0.0, "accuracy": 0.0,
            "data_points": 0, "total_training_samples": 0,
            "model_type": "Random Forest Regressor",
            "last_trained": None,
            "status": "error"
        }


def predict_future_visitors(days: int = 7) -> list:
    """Memprediksi jumlah pengunjung untuk N hari ke depan."""
    if not os.path.exists(MODEL_PATH):
        print("[AI Predictor] Model tidak ditemukan. Melakukan training otomatis...")
        train_model()
        if not os.path.exists(MODEL_PATH):
            return []

    try:
        model = joblib.load(MODEL_PATH)
        weather_mapping = joblib.load(WEATHER_MAPPING_PATH) if os.path.exists(WEATHER_MAPPING_PATH) else {}
        
        default_weather_encoded = 0
        if weather_mapping:
            default_weather_encoded = list(weather_mapping.values())[0]

        predictions = []
        today = datetime.now().date()
        
        for i in range(1, days + 1):
            future_date = today + timedelta(days=i)
            
            features = pd.DataFrame([{
                'month': future_date.month,
                'day_of_week': future_date.weekday(),
                'is_weekend': 1 if future_date.weekday() >= 5 else 0,
                'weather_encoded': default_weather_encoded
            }])
            
            pred_value = model.predict(features)[0]
            
            predictions.append({
                "date": future_date.strftime("%d %b"),
                "predicted": max(0, int(round(pred_value))),
                "actual": None
            })
            
        return predictions
        
    except Exception as e:
        print(f"[AI Predictor Error] Gagal memprediksi: {e}")
        return []