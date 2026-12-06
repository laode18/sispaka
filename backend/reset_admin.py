import bcrypt
import pymysql

print("🔄 Menghubungkan ke database...")
try:
    # Sesuaikan password MySQL Anda jika bukan kosong
    conn = pymysql.connect(host='localhost', user='root', password='', database='sispaka_liangkobori')
    cursor = conn.cursor()

    # Generate hash bcrypt yang valid untuk 'admin123'
    password = "admin123"
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt).decode('utf-8')

    # Insert atau Update user admin
    cursor.execute("""
        INSERT INTO users (username, email, password_hash, role) 
        VALUES ('admin', 'admin@liangkobori.go.id', %s, 'admin')
        ON DUPLICATE KEY UPDATE password_hash = %s
    """, (hashed, hashed))

    conn.commit()
    print("✅ BERHASIL! Password admin telah direset.")
    print("👉 Username: admin")
    print("👉 Password: admin123")
    
    conn.close()
except Exception as e:
    print(f"❌ Gagal: {e}")
    print("Pastikan MySQL (Laragon) sudah berjalan dan database 'sispaka_liangkobori' sudah dibuat.")