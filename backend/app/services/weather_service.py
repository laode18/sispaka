import requests
import time
from typing import Dict, Any

# Koordinat Gua Liangkobori
LATITUDE = -4.7612
LONGITUDE = 122.4567

# Mapping kode cuaca WMO ke Bahasa Indonesia
WEATHER_CODES = {
    0: "Cerah",
    1: "Cerah Berawan", 2: "Cerah Berawan", 3: "Berawan",
    45: "Berkabut", 48: "Berkabut Tebal",
    51: "Hujan Ringan", 53: "Hujan Sedang", 55: "Hujan Lebat",
    61: "Hujan Ringan", 63: "Hujan Sedang", 65: "Hujan Lebat",
    71: "Salju Ringan", 73: "Salju Sedang", 75: "Salju Lebat",
    80: "Hujan Lokal", 81: "Hujan Lokal Sedang", 82: "Hujan Lokal Lebat",
    95: "Badai Petir", 96: "Badai Petir dengan Hujan Es", 99: "Badai Petir dengan Hujan Es"
}

# CACHE: Simpan hasil API selama 15 menit untuk hemat resource
_weather_cache = {
    "data": None,
    "timestamp": 0
}
CACHE_DURATION = 900  # 15 menit dalam detik

def get_current_weather() -> Dict[str, Any]:
    """
    Mengambil data cuaca real-time dari Open-Meteo API.
    Menggunakan cache 15 menit untuk menghemat API call.
    """
    current_time = time.time()
    
    # Gunakan cache jika masih fresh
    if _weather_cache["data"] and (current_time - _weather_cache["timestamp"]) < CACHE_DURATION:
        print("🌤️ [Weather] Menggunakan data cache (usia < 15 menit)")
        return _weather_cache["data"]
    
    url = f"https://api.open-meteo.com/v1/forecast?latitude={LATITUDE}&longitude={LONGITUDE}&current_weather=true"
    
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        data = response.json()
        
        current = data.get("current_weather", {})
        weather_code = current.get("weathercode", 0)
        temperature = current.get("temperature", 0.0)
        windspeed = current.get("windspeed", 0.0)
        
        condition = WEATHER_CODES.get(weather_code, "Tidak Diketahui")
        
        result = {
            "weather_condition": condition,
            "weather_code": weather_code,
            "temperature": round(temperature, 1),
            "windspeed": round(windspeed, 1),
            "location": "Gua Liangkobori, Sulawesi Tenggara"
        }
        
        # Simpan ke cache
        _weather_cache["data"] = result
        _weather_cache["timestamp"] = current_time
        
        print(f"✅ [Weather] Data cuaca baru: {condition}, {temperature}°C")
        return result
        
    except requests.exceptions.Timeout:
        print("⚠️ [Weather] Timeout saat menghubungi Open-Meteo")
        return _get_fallback_data()
    except requests.exceptions.RequestException as e:
        print(f"❌ [Weather] Gagal mengambil data cuaca: {e}")
        return _get_fallback_data()
    except Exception as e:
        print(f"❌ [Weather] Error tidak terduga: {e}")
        return _get_fallback_data()


def _get_fallback_data() -> Dict[str, Any]:
    """Data fallback jika API gagal (agar sistem tidak crash)."""
    return {
        "weather_condition": "Tidak Diketahui",
        "weather_code": -1,
        "temperature": 0.0,
        "windspeed": 0.0,
        "location": "Gua Liangkobori, Sulawesi Tenggara"
    }


def get_weather_recommendation(condition: str) -> Dict[str, Any]:
    """
    Memberikan rekomendasi aktivitas berdasarkan kondisi cuaca.
    Digunakan untuk widget cuaca di halaman publik.
    """
    condition_lower = condition.lower()
    
    if "cerah" in condition_lower:
        return {
            "icon": "☀️",
            "message": "Cuaca ideal untuk eksplorasi kawasan!",
            "best_time": "08:00 - 11:00 WITA",
            "tip": "Jangan lupa bawa air minum dan topi."
        }
    elif "berawan" in condition_lower:
        return {
            "icon": "⛅",
            "message": "Cuaca cukup nyaman untuk berkunjung.",
            "best_time": "Sepanjang hari",
            "tip": "Bawa jaket tipis untuk antisipasi angin."
        }
    elif "hujan" in condition_lower:
        return {
            "icon": "🌧️",
            "message": "Hati-hati, jalur gua mungkin licin.",
            "best_time": "Tunggu hingga hujan reda",
            "tip": "Gunakan alas kaki anti-slip dan bawa jas hujan."
        }
    elif "kabut" in condition_lower:
        return {
            "icon": "🌫️",
            "message": "Jarak pandang terbatas, tetap waspada.",
            "best_time": "Siang hari saat kabut mulai naik",
            "tip": "Ikuti jalur utama dan jangan menyendiri."
        }
    elif "badai" in condition_lower:
        return {
            "icon": "⛈️",
            "message": "Kawasan TIDAK AMAN untuk dikunjungi.",
            "best_time": "Tunda kunjungan",
            "tip": "Mohon tunggu hingga cuaca membaik."
        }
    else:
        return {
            "icon": "🌤️",
            "message": "Pantau kondisi cuaca sebelum berkunjung.",
            "best_time": "08:00 - 15:00 WITA",
            "tip": "Selalu bawa perlengkapan dasar."
        }