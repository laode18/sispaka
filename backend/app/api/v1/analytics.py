from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract, desc, text
from datetime import datetime, timedelta
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database_models import (
    VisitorSession, VisitorActivity, Destination, 
    VisitorFeedback, User
)

from app.ai.predictor import predict_future_visitors, train_model, get_model_metrics

router = APIRouter()

# ============================================
# 1. DASHBOARD STATS (Real-time KPI)
# ============================================
@router.get("/dashboard-stats", tags=["Analytics"])
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = datetime.now().date()
    
    today_visits = db.query(func.count(VisitorSession.id)).filter(
        func.date(VisitorSession.start_time) == today
    ).scalar() or 0
    
    active_visits = db.query(func.count(VisitorSession.id)).filter(
        VisitorSession.status == 'ongoing'
    ).scalar() or 0
    
    avg_duration_result = db.query(func.avg(VisitorSession.total_duration_minutes)).filter(
        VisitorSession.status == 'completed'
    ).scalar()
    avg_duration = round(avg_duration_result) if avg_duration_result else 0
    
    active_dest = db.query(func.count(Destination.id)).filter(
        Destination.status == 'active'
    ).scalar() or 0

    avg_rating_result = db.query(func.avg(VisitorFeedback.rating)).scalar()
    avg_rating = round(float(avg_rating_result), 1) if avg_rating_result else 0.0

    return {
        "today_visits": today_visits,
        "active_visits": active_visits,
        "avg_duration": avg_duration,
        "active_destinations": active_dest,
        "avg_rating": avg_rating
    }

# ============================================
# 2. TREN KUNJUNGAN (Historis + Prediksi ML)
# ============================================
@router.get("/trends", tags=["Analytics"])
def get_visit_trends(
    days: int = Query(default=7, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    today = datetime.now().date()
    
    # 1. Ambil data historis dari database (hanya sampai hari ini)
    results = db.query(
        func.date(VisitorSession.start_time).label('visit_date'),
        func.count(VisitorSession.id).label('count')
    ).filter(
        VisitorSession.start_time >= start_date,
        VisitorSession.start_time <= end_date
    ).group_by(
        func.date(VisitorSession.start_time)
    ).order_by(
        func.date(VisitorSession.start_time)
    ).all()
    
    data_map = {r.visit_date: r.count for r in results}
    trends = []
    
    # 2. TAHAP 1: Tampilkan data historis (masa lalu hingga hari ini)
    for i in range(days):
        target_date = (start_date + timedelta(days=i)).date()
        
        # Hanya proses tanggal yang <= hari ini
        if target_date <= today:
            actual = data_map.get(target_date, 0)
            trends.append({
                "date": target_date.strftime("%d %b"),
                "actual": actual,
                "predicted": actual, # Agar garis nyambung di chart
                "lower": actual,
                "upper": actual
            })
    
    # 3. TAHAP 2: Tambahkan prediksi masa depan dari ML secara langsung
    future_preds = predict_future_visitors(days=days)
    
    for pred in future_preds:
        trends.append({
            "date": pred["date"],
            "actual": None,  # Masa depan, belum ada data aktual
            "predicted": pred["predicted"],
            "lower": max(0, int(pred["predicted"] * 0.8)),  # Confidence interval -20%
            "upper": int(pred["predicted"] * 1.2)  # Confidence interval +20%
        })
    
    return trends

# ============================================
# 3. DISTRIBUSI DESTINASI (Pie Chart)
# ============================================
@router.get("/destination-distribution", tags=["Analytics"])
def get_dest_distribution(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    results = db.query(
        Destination.name,
        func.count(VisitorActivity.id).label('visit_count')
    ).join(
        VisitorActivity, Destination.id == VisitorActivity.destination_id
    ).group_by(
        Destination.name
    ).order_by(
        desc('visit_count')
    ).all()
    
    total_visits = sum(r.visit_count for r in results)
    
    return [
        {
            "name": r.name,
            "value": r.visit_count,
            "percentage": round((r.visit_count / total_visits * 100), 1) if total_visits > 0 else 0
        }
        for r in results
    ]

# ============================================
# 4. POLA JAM KUNJUNGAN (Hourly Pattern)
# ============================================
@router.get("/hourly-pattern", tags=["Analytics"])
def get_hourly_pattern(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    results = db.query(
        extract('hour', VisitorSession.start_time).label('hour'),
        func.count(VisitorSession.id).label('count')
    ).group_by(
        extract('hour', VisitorSession.start_time)
    ).order_by('hour').all()
    
    hourly_data = {r.hour: r.count for r in results}
    return [{"hour": f"{int(h):02d}:00", "visitors": hourly_data.get(h, 0)} for h in range(24)]

# ============================================
# 5. DESTINASI POPULER (Tabel Detail)
# ============================================
@router.get("/popular-destinations", tags=["Analytics"])
def get_popular_destinations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dest_stats = db.query(
        Destination.id,
        Destination.name,
        func.count(VisitorActivity.id).label('total_visits'),
        func.avg(VisitorActivity.duration_minutes).label('avg_duration')
    ).join(
        VisitorActivity, Destination.id == VisitorActivity.destination_id
    ).group_by(
        Destination.id, Destination.name
    ).order_by(
        desc('total_visits')
    ).all()
    
    total_all_visits = sum(d.total_visits for d in dest_stats)
    
    return [
        {
            "id": d.id,
            "name": d.name,
            "visits": d.total_visits,
            "avg_duration": round(d.avg_duration) if d.avg_duration else 0,
            "percentage": round((d.total_visits / total_all_visits * 100), 1) if total_all_visits > 0 else 0,
            "density": "high" if d.total_visits > (total_all_visits / len(dest_stats) * 1.5) else "medium" if d.total_visits > (total_all_visits / len(dest_stats)) else "low"
        }
        for d in dest_stats
    ]

# ============================================
# 6. ANALITIK & KEBERLANJUTAN (MURNI DATA-DRIVEN P95)
# ============================================
@router.get("/sustainability-metrics", tags=["Analytics"])
def get_sustainability_metrics(
    period_days: int = Query(default=30, ge=1, le=365, description="Rentang waktu untuk perhitungan tekanan saat ini"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    METODOLOGI KAPASITAS (Sistem Audit Obyektif):
    Menggunakan 95th Percentile (P95) dari data historis harian (365 hari terakhir).
    Tanpa input manual admin. Mencegah manipulasi data.
    """
    # 1. Ambil data kunjungan HARIAN per destinasi (sejarah 1 tahun untuk P95 yang stabil)
    history_start = datetime.now() - timedelta(days=365)
    
    daily_history = db.query(
        VisitorActivity.destination_id,
        func.date(VisitorSession.start_time).label('visit_date'),
        func.count(VisitorActivity.id).label('count')
    ).join(
        VisitorSession, VisitorActivity.session_id == VisitorSession.id
    ).filter(
        VisitorSession.start_time >= history_start
    ).group_by(
        VisitorActivity.destination_id,
        func.date(VisitorSession.start_time)
    ).all()

    # Kelompokkan data per destinasi
    history_by_dest = {}
    for row in daily_history:
        history_by_dest.setdefault(row.destination_id, []).append(row.count)

    # 2. Ambil data kunjungan PERIODE INI (untuk dihitung tekanannya)
    period_start = datetime.now() - timedelta(days=period_days)
    
    current_stats = db.query(
        VisitorActivity.destination_id,
        func.count(VisitorActivity.id).label('total_visits'),
        func.avg(VisitorActivity.duration_minutes).label('avg_duration')
    ).join(
        VisitorSession, VisitorActivity.session_id == VisitorSession.id
    ).filter(
        VisitorSession.start_time >= period_start
    ).group_by(VisitorActivity.destination_id).all()

    stats_dict = {
        s.destination_id: {"visits": s.total_visits or 0, "avg_duration": s.avg_duration or 0} 
        for s in current_stats
    }

    # 3. Helper: Hitung P95 dari list angka
    def calculate_p95(values):
        if not values:
            return None
        sorted_vals = sorted(values)
        n = len(sorted_vals)
        k = (n - 1) * 0.95  # 95th percentile index
        f = int(k)
        c = k - f
        if f + 1 >= n:
            return sorted_vals[-1]
        return sorted_vals[f] + c * (sorted_vals[f + 1] - sorted_vals[f])

    # 4. Loop Destinasi & Hitung Murni dari Data
    metrics = []
    all_destinations = db.query(Destination).all()

    for d in all_destinations:
        visits = stats_dict.get(d.id, {}).get("visits", 0)
        avg_dur = stats_dict.get(d.id, {}).get("avg_duration", 0)
        historical_data = history_by_dest.get(d.id, [])

        # --- LOGIKA KAPASITAS P95 (Murni Statistik) ---
        if len(historical_data) > 0:
            system_capacity = int(calculate_p95(historical_data))
            # Jika P95 = 0 (belum pernah ramai), beri buffer minimal 10 agar tidak division by zero
            system_capacity = max(system_capacity, 10) 
            capacity_source = f"Belajar dari {len(historical_data)} hari data historis (P95)"
        else:
            system_capacity = None
            capacity_source = "Belum ada data historis yang cukup"

        # --- Hitung Tekanan ---
        # Rata-rata kunjungan per hari di periode ini
        avg_daily_current = visits / period_days if period_days > 0 else 0
        
        if system_capacity and system_capacity > 0:
            # Tekanan = (Rata-rata harian saat ini / Kapasitas P95) * 100
            pressure_ratio = (avg_daily_current / system_capacity) * 100
            
            if pressure_ratio > 100: # Melebihi rekor historis aman
                level, status = "very_high", "Kritis (Melebihi Rekor)"
            elif pressure_ratio > 80:
                level, status = "high", "Waspada (Mendekati Rekor)"
            elif pressure_ratio > 50:
                level, status = "medium", "Stabil"
            else:
                level, status = "low", "Aman"
            
            score = max(0, min(100, 100 - int(pressure_ratio)))
            utilization = round(pressure_ratio, 1)
        else:
            level = "unknown"
            status = "Belum Terukur"
            score = None
            utilization = None

        metrics.append({
            "id": d.id,
            "name": d.name,
            "site_code": f"LK-{str(d.id).zfill(3)}",
            "sustainability_score": score,
            "pressure_level": level,
            "utilization": utilization,
            "recovery_status": status,
            "total_visits": visits,
            "avg_daily_current": round(avg_daily_current, 1),
            "system_capacity": system_capacity, # Kapasitas murni dari data
            "capacity_source": capacity_source,
            "avg_duration": round(avg_dur, 1) if avg_dur else 0,
            "period_days": period_days,
            "last_assessment": datetime.now().isoformat(),
            "notes": f"Rata-rata harian: {round(avg_daily_current, 1)} orang. Kapasitas sistem (P95): {system_capacity} orang/hari."
        })

    return metrics

# ============================================
# 7. POLA RUTE POPULER (Real-time Sequence)
# ============================================
@router.get("/popular-routes", tags=["Analytics"])
def get_popular_routes(
    limit: int = 4,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = text("""
        SELECT 
            route_pattern, 
            COUNT(*) as count
        FROM (
            SELECT 
                va.session_id,
                GROUP_CONCAT(d.name ORDER BY va.sequence_order SEPARATOR ' → ') as route_pattern
            FROM visitor_activities va
            JOIN destinations d ON va.destination_id = d.id
            JOIN visitor_sessions vs ON va.session_id = vs.id
            WHERE vs.status = 'completed'
            GROUP BY va.session_id
        ) as session_routes
        GROUP BY route_pattern
        ORDER BY count DESC
        LIMIT :limit
    """)
    
    result = db.execute(query, {"limit": limit}).fetchall()
    
    total_completed_sessions = db.query(VisitorSession).filter(
        VisitorSession.status == 'completed'
    ).count()
    
    routes_data = []
    for idx, row in enumerate(result):
        percentage = round((row.count / total_completed_sessions * 100), 1) if total_completed_sessions > 0 else 0
        routes_data.append({
            "route": row.route_pattern,
            "count": row.count,
            "percentage": percentage,
            "rank": idx + 1
        })
    
    if not routes_data:
        routes_data.append({
            "route": "Belum ada data rute yang selesai",
            "count": 0,
            "percentage": 0,
            "rank": 1
        })
        
    return routes_data

# ============================================
# 8. REKOMENDASI PENGELOLAAN BERKELANJUTAN (AI RULE ENGINE)
# ============================================
@router.get("/recommendations", tags=["Analytics"])
def get_ai_recommendations(
    period_days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Menghasilkan rekomendasi pengelolaan berbasis aturan (Rule-Based Expert System) 
    dari data metrik keberlanjutan real-time.
    """
    history_start = datetime.now() - timedelta(days=365)
    period_start = datetime.now() - timedelta(days=period_days)
    
    # Ambil data historis untuk P95
    daily_history = db.query(
        VisitorActivity.destination_id,
        func.date(VisitorSession.start_time).label('visit_date'),
        func.count(VisitorActivity.id).label('count')
    ).join(VisitorSession, VisitorActivity.session_id == VisitorSession.id
    ).filter(VisitorSession.start_time >= history_start
    ).group_by(VisitorActivity.destination_id, func.date(VisitorSession.start_time)).all()
    
    history_by_dest = {}
    for row in daily_history:
        history_by_dest.setdefault(row.destination_id, []).append(row.count)

    # Ambil data periode ini
    current_stats = db.query(
        VisitorActivity.destination_id,
        func.count(VisitorActivity.id).label('total_visits'),
        func.avg(VisitorActivity.duration_minutes).label('avg_duration')
    ).join(VisitorSession, VisitorActivity.session_id == VisitorSession.id
    ).filter(VisitorSession.start_time >= period_start
    ).group_by(VisitorActivity.destination_id).all()
    
    stats_dict = {s.destination_id: {"visits": s.total_visits or 0, "avg_duration": s.avg_duration or 0} for s in current_stats}

    def calculate_p95(values):
        if not values: return None
        sorted_vals = sorted(values)
        k = (len(sorted_vals) - 1) * 0.95
        f = int(k)
        return sorted_vals[f] + (k - f) * (sorted_vals[f + 1] - sorted_vals[f]) if f + 1 < len(sorted_vals) else sorted_vals[-1]

    recommendations = []
    all_destinations = db.query(Destination).all()

    for d in all_destinations:
        visits = stats_dict.get(d.id, {}).get("visits", 0)
        avg_dur = stats_dict.get(d.id, {}).get("avg_duration", 0)
        historical_data = history_by_dest.get(d.id, [])
        short_name = d.name.replace("Gua ", "")

        # Hitung Kapasitas P95
        system_capacity = int(calculate_p95(historical_data)) if len(historical_data) > 0 else None
        system_capacity = max(system_capacity, 10) if system_capacity else None
        
        avg_daily_current = visits / period_days if period_days > 0 else 0
        utilization = round((avg_daily_current / system_capacity) * 100, 1) if system_capacity else None

        # --- RULE ENGINE: Generate Recommendations ---
        
        # RULE 1: Data Tidak Cukup
        if system_capacity is None or len(historical_data) < 30:
            recommendations.append({
                "id": f"rec_data_{d.id}",
                "destination_id": d.id,
                "destination_name": d.name,
                "category": "data_collection",
                "title": f"Perlu Penambahan Data Historis: {short_name}",
                "description": f"Sistem baru memiliki {len(historical_data)} hari data. Minimal 30 hari diperlukan untuk menghitung kapasitas P95 yang valid secara statistik.",
                "priority": "high",
                "expected_impact": "Mengaktifkan perhitungan skor keberlanjutan dan rekomendasi yang kredibel."
            })
            continue # Skip rules lain jika data belum valid

        # RULE 2: Overcrowding (Tekanan Tinggi)
        if utilization > 80:
            recommendations.append({
                "id": f"rec_limit_{d.id}",
                "destination_id": d.id,
                "destination_name": d.name,
                "category": "crowd_control",
                "title": f"Pembatasan Kunjungan: {short_name}",
                "description": f"Tekanan mencapai {utilization}% dari kapasitas sistem ({system_capacity} org/hari). Berisiko melebihi rekor historis aman.",
                "priority": "high",
                "expected_impact": "Menurunkan tekanan hingga di bawah 50% untuk memulihkan kondisi ekosistem."
            })
        elif utilization > 50:
             recommendations.append({
                "id": f"rec_monitor_{d.id}",
                "destination_id": d.id,
                "destination_name": d.name,
                "category": "crowd_control",
                "title": f"Peningkatan Monitoring: {short_name}",
                "description": f"Utilisasi berada di level {utilization}%. Mendekati batas waspada.",
                "priority": "medium",
                "expected_impact": "Mencegah lonjakan mendadak yang dapat menyebabkan overcrowding."
            })

        # RULE 3: Underutilization (Kurang Dimanfaatkan)
        elif utilization < 30:
            recommendations.append({
                "id": f"rec_promo_{d.id}",
                "destination_id": d.id,
                "destination_name": d.name,
                "category": "promotion",
                "title": f"Optimalisasi & Promosi: {short_name}",
                "description": f"Utilisasi hanya {utilization}%. Destinasi ini memiliki ruang aman yang besar untuk menampung lebih banyak pengunjung.",
                "priority": "medium",
                "expected_impact": f"Meningkatkan utilisasi {short_name} menjadi di atas 50% dan meratakan distribusi pengunjung."
            })

        # RULE 4: Anomali Durasi (Terlalu Singkat)
        if avg_dur > 0 and avg_dur < 15:
            recommendations.append({
                "id": f"rec_facility_{d.id}",
                "destination_id": d.id,
                "destination_name": d.name,
                "category": "facility_check",
                "title": f"Evaluasi Pengalaman Pengunjung: {short_name}",
                "description": f"Rata-rata durasi kunjungan sangat singkat ({round(avg_dur, 1)} menit). Perlu pengecekan apakah ada kendala fasilitas, jalur, atau keamanan.",
                "priority": "medium",
                "expected_impact": "Meningkatkan kualitas pengalaman wisata dan memastikan keamanan di lokasi."
            })

    # Sortir berdasarkan prioritas (High -> Medium -> Low)
    priority_map = {"high": 1, "medium": 2, "low": 3}
    recommendations.sort(key=lambda x: priority_map.get(x["priority"], 4))
    
    return recommendations

# ============================================
# 9. ANALITIK KUNJUNGAN BULANAN 📅
# ============================================
@router.get("/monthly-visits", tags=["Analytics"])
def get_monthly_visits(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Agregasi jumlah pengunjung per bulan (2 tahun terakhir)."""
    from sqlalchemy import extract
    
    results = db.query(
        extract('year', VisitorSession.start_time).label('year'),
        extract('month', VisitorSession.start_time).label('month'),
        func.count(VisitorSession.id).label('count')
    ).group_by(
        'year', 'month'
    ).order_by(
        'year', 'month'
    ).all()

    months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
    
    return [
        {
            "month": f"{int(r.year)}-{months[int(r.month)-1]}",
            "visitors": r.count
        } 
        for r in results
    ]

# ============================================
# 10. ANALITIK KUNJUNGAN BERDASARKAN CUACA 🌤️
# ============================================
@router.get("/weather-visits", tags=["Analytics"])
def get_weather_visits(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Agregasi jumlah pengunjung berdasarkan kondisi cuaca saat check-in."""
    results = db.query(
        VisitorSession.weather_condition,
        func.count(VisitorSession.id).label('count')
    ).filter(
        VisitorSession.weather_condition.isnot(None),
        VisitorSession.weather_condition != 'Tidak diketahui'
    ).group_by(
        VisitorSession.weather_condition
    ).order_by(
        desc('count')
    ).all()

    return [
        {
            "weather": r.weather_condition,
            "visitors": r.count
        } 
        for r in results
    ]

# ============================================
# 11. MODEL METRICS (MAE, Akurasi, R² Score) 🤖
# ============================================
@router.get("/model-metrics", tags=["Analytics"])
def get_ai_model_metrics(
    current_user: User = Depends(get_current_user)
):
    metrics = get_model_metrics()
    return metrics