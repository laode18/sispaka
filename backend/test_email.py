import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
from dotenv import load_dotenv

# Load variabel dari .env
load_dotenv()

# Ambil data dari .env
USERNAME = os.getenv("MAIL_USERNAME")
PASSWORD = os.getenv("MAIL_PASSWORD")
MAIL_FROM = os.getenv("MAIL_FROM")
PORT = int(os.getenv("MAIL_PORT", 587))
SERVER = os.getenv("MAIL_SERVER", "smtp.gmail.com")

# Email tujuan (GANTI dengan email Anda yang lain untuk testing)
TO_EMAIL = "laodemuhammadfitrah2@gmail.com" 

print("📧 Mencoba mengirim email test...")
print(f"Server: {SERVER}:{PORT}")
print(f"Dari: {MAIL_FROM}")
print(f"Ke: {TO_EMAIL}")
print("-" * 50)

try:
    # 1. Buat pesan
    msg = MIMEMultipart()
    msg['From'] = MAIL_FROM
    msg['To'] = TO_EMAIL
    msg['Subject'] = "TEST EMAIL SISPATA - JANGAN DIABAIKAN"
    
    body = "Jika Anda membaca ini, berarti konfigurasi SMTP backend Anda BERHASIL 100%! 🎉"
    msg.attach(MIMEText(body, 'plain', 'utf-8'))

    # 2. Koneksi ke Server
    print("🔌 Menghubungkan ke server...")
    server = smtplib.SMTP(SERVER, PORT)
    server.starttls()  # Aktifkan enkripsi
    
    # 3. Login
    print("🔑 Mencoba login...")
    server.login(USERNAME, PASSWORD)
    
    # 4. Kirim
    print("📤 Mengirim email...")
    server.send_message(msg)
    server.quit()
    
    print("-" * 50)
    print("✅ BERHASIL! Email terkirim. Cek folder Inbox atau Spam email tujuan.")

except smtplib.SMTPAuthenticationError:
    print("❌ GAGAL: Authentication Error!")
    print("   Penyebab: MAIL_USERNAME atau MAIL_PASSWORD salah.")
    print("   Solusi: Pastikan menggunakan 'App Password' Gmail (16 huruf), bukan password akun biasa.")
except Exception as e:
    print(f"❌ GAGAL: Terjadi error tidak terduga.")
    print(f"   Detail: {str(e)}")