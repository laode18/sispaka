from fastapi import APIRouter
from app.services.weather_service import get_current_weather, get_weather_recommendation

router = APIRouter()

@router.get("/current", tags=["Weather"])
def get_current_weather_public():
    """
    Endpoint PUBLIK (tanpa login) untuk mendapatkan cuaca terkini di kawasan.
    Digunakan oleh widget cuaca di halaman Beranda pengunjung.
    """
    weather = get_current_weather()
    recommendation = get_weather_recommendation(weather["weather_condition"])
    
    return {
        **weather,
        "recommendation": recommendation
    }