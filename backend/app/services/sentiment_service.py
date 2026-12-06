# backend/app/services/sentiment_service.py
import re

# Kamus kata sederhana untuk Bahasa Indonesia (bisa diperluas)
POSITIVE_WORDS = {
    "bagus", "indah", "mantap", "keren", "puas", "senang", "suka", "ramah", 
    "bersih", "nyaman", "aman", "recommended", "luar biasa", "hebat", "top"
}

NEGATIVE_WORDS = {
    "buruk", "jelek", "kecewa", "marah", "kotor", "licin", "bahaya", "rusak", 
    "panas", "sempit", "mahal", "lama", "tidak ramah", "bau", "zigzag"
}

def analyze_sentiment(text: str) -> dict:
    """
    Menganalisis sentimen teks ulasan sederhana.
    Mengembalikan skor (-1.0 hingga 1.0) dan kategori.
    """
    if not text or len(text.strip()) < 3:
        return {"score": 0.0, "category": "neutral"}

    # Bersihkan teks dan ubah ke lowercase
    text = text.lower()
    words = re.findall(r'\b\w+\b', text)
    
    pos_count = sum(1 for word in words if word in POSITIVE_WORDS)
    neg_count = sum(1 for word in words if word in NEGATIVE_WORDS)
    
    total_opinion_words = pos_count + neg_count
    
    if total_opinion_words == 0:
        return {"score": 0.0, "category": "neutral"}
    
    # Hitung skor: (Positif - Negatif) / Total Kata Opini
    score = (pos_count - neg_count) / total_opinion_words
    
    # Tentukan kategori
    if score >= 0.3:
        category = "positive"
    elif score <= -0.3:
        category = "negative"
    else:
        category = "neutral"
        
    return {"score": round(score, 2), "category": category}