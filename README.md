# 🏛️ SISPATA (SISPAKA) — Sistem Informasi Pariwisata Berkelanjutan Berbasis AI
**Kawasan Cagar Budaya Nasional Gua Liangkobori, Sulawesi Tenggara**

---

## 📌 Ringkasan Proyek

**SISPATA** adalah platform sistem informasi dan pendukung keputusan pariwisata berkelanjutan berbasis kecerdasan buatan (AI) untuk **Kawasan Cagar Budaya Nasional Gua Liangkobori**.

Sistem ini dirancang untuk **2 Role Pengguna**:
1. **Pengunjung (Wisatawan):**
   - Memantau kondisi cuaca *real-time* beserta rekomendasi waktu berkunjung.
   - Melihat **Rekomendasi Destinasi Terbaik** hasil kalkulasi skor otomatis dari ulasan, jumlah kunjungan, dan durasi kunjungan wisatawan sebelumnya.
   - Menjelajahi katalog destinasi, detail sejarah, peta digital interaktif, serta membaca ulasan dan sentimen pengunjung terdahulu.
   - Melakukan **Check-in, Tracking Perjalanan (QR Code), dan Check-out + Ulasan** yang menghasilkan ringkasan perjalanan digital (*Checkout Summary*).
   - Mengirim pertanyaan, saran, atau keluhan melalui halaman Kontak.
2. **Admin (Pengelola Kawasan):**
   - Memantau KPI operasional, cuaca kawasan, dan pergerakan wisatawan aktif secara **real-time** melalui **WebSocket** (`/ws/monitoring`) serta peta rute interaktif.
   - Mengelola master data **Destinasi & Galeri**, **QR Code** (Entrance, Inside, Exit), **Fasilitas Umum**, dan **Konten Website**.
   - Mengelola **Pesan Masuk** pengunjung dan mengirim balasan via email (SMTP / console mode).
   - Menganalisis tren kunjungan, jam puncak, distribusi situs, pola rute terpopuler, **Prediksi Kunjungan ML (`RandomForestRegressor`)**, **Rekomendasi Rule Engine**, dan **Indeks Keberlanjutan (P95 Capacity Threshold)**.
   - Mengekspor laporan resmi ke format **Excel (`.xlsx`), CSV, dan PDF** lengkap dengan riwayat unduhan.

---

## 🏗️ Arsitektur & Teknologi

### **Backend (FastAPI + Python)**
- **Framework:** FastAPI + Uvicorn (REST API & WebSocket)
- **Database & ORM:** MySQL 8.0+ dengan SQLAlchemy 2.0 + PyMySQL
- **AI, ML & Services:**
  - **Prediksi Kunjungan:** `scikit-learn` (`RandomForestRegressor`), `pandas`, `numpy`, `joblib` (`app/ai/predictor.py` & `model_kunjungan.pkl`)
  - **Analisis Sentimen Ulasan:** Lexicon-based NLP Bahasa Indonesia (`app/services/sentiment_service.py`)
  - **Sistem Rekomendasi Publik & Daya Dukung:** Weighted Multi-Criteria Scoring & 95th Percentile (P95) Rule Engine
  - **Cuaca Real-Time:** Integrasi Open-Meteo API dengan cache 15 menit (`app/services/weather_service.py`)
- **Keamanan:** JWT Bearer Token (`python-jose`), Hashing `bcrypt`, serta alur *Forgot & Reset Password*
- **QR Code & Email:** `qrcode[pil]`, `Pillow`, dan `smtplib`

### **Frontend (React 19 + Vite)**
- **UI & Styling:** React 19, Vite 8, Tailwind CSS 3.4, Framer Motion
- **Peta & Visualisasi:** Leaflet + React-Leaflet 5.0, Recharts 3.x
- **Scanner & Export:** `html5-qrcode`, `exceljs`, `xlsx`, `jspdf`, `jspdf-autotable`, `file-saver`
- **Ikon & Notifikasi:** `lucide-react`, `react-icons`, `react-toastify`

---

## 📂 Struktur Direktori

```text
sispaka/
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   │   ├── predictor.py             # Training & prediksi Random Forest
│   │   │   └── model_kunjungan.pkl      # File model ML tersimpan
│   │   ├── api/v1/
│   │   │   ├── admin_contact.py         # Manajemen & balas pesan masuk (Admin)
│   │   │   ├── analytics.py             # KPI, tren ML, jam puncak, P95, rule engine
│   │   │   ├── auth.py                  # Login, forgot/reset password, profil admin
│   │   │   ├── contact.py               # Form kontak publik & info kantor
│   │   │   ├── content.py               # CRUD teks konten situs
│   │   │   ├── destinations.py          # CRUD destinasi, galeri, ulasan, rekomendasi
│   │   │   ├── facilities.py            # CRUD fasilitas umum kawasan
│   │   │   ├── qr_codes.py              # Generate, toggle, download PNG, hapus QR
│   │   │   ├── reports.py               # Log & riwayat ekspor laporan
│   │   │   ├── settings.py              # Pengaturan sistem/AI & trigger retrain ML
│   │   │   ├── visitors.py              # Check-in, track QR, check-out, monitoring
│   │   │   ├── weather.py               # Endpoint cuaca & rekomendasi aktivitas publik
│   │   │   └── websockets.py            # Endpoint WebSocket (/ws/monitoring)
│   │   ├── core/
│   │   │   ├── config.py                # Konfigurasi environment (.env)
│   │   │   ├── database.py              # Engine & SessionLocal SQLAlchemy
│   │   │   ├── security.py              # Validasi JWT Bearer Token
│   │   │   └── websocket_manager.py     # ConnectionManager broadcast live tracking
│   │   ├── models/database_models.py    # Definisi seluruh tabel SQLAlchemy
│   │   ├── schemas/                     # Validasi request/response Pydantic
│   │   ├── services/                    # email_service, qr_service, sentiment_service, weather_service
│   │   ├── utils/                       # email.py (reset password) & file_handler.py
│   │   └── main.py                      # Entrypoint FastAPI, CORS, static uploads
│   ├── uploads/                         # Media destinasi, galeri, dan QR PNG
│   ├── reset_admin.py                   # Utilitas reset password admin default
│   ├── test_email.py                    # Utilitas uji coba koneksi SMTP
│   ├── requirements.txt                 # Daftar dependensi Python
│   └── .env                             # Environment variables backend
├── database/
│   └── sispaka_liangkobori.sql          # Dump skema & data awal MySQL
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/                   # AdminSidebar, AdminTopbar, MapPicker, Modal, StatCard, StatusBadge
│   │   │   ├── ui/                      # DestinationCard, SectionHeading
│   │   │   ├── ProtectedRoute.jsx       # Guard route admin & super_admin
│   │   │   ├── RecommendationSection.jsx# Seksi rekomendasi destinasi terbaik publik
│   │   │   ├── VisitorTrackingMap.jsx   # Peta rute tracking pengunjung
│   │   │   └── WeatherWidget.jsx        # Widget cuaca (large publik & compact admin)
│   │   ├── context/AuthContext.jsx      # Manajemen token (localStorage/sessionStorage)
│   │   ├── layouts/                     # PublicLayout.jsx & AdminLayout.jsx
│   │   ├── pages/                       # Halaman Pengunjung (Home, Destinations, DestinationDetail, VisitorCheckin, CheckoutSummary, TourismMap, Contact)
│   │   ├── pages/admin/                 # Halaman Admin (Login, Forgot/ResetPassword, Dashboard, Destinations, QRCodes, Facilities, Visits, Map, Analytics, Predictions, Recommendations, Sustainability, Messages, Reports, Content, Settings)
│   │   ├── services/api.js              # Axios instance, interceptor, visitorAPI, adminAPI
│   │   ├── utils/
│   │   │   ├── exportUtils.js           # Generator ekspor Excel, CSV, dan PDF
│   │   │   └── helpers.js               # Helper URL gambar, tanggal, durasi
│   │   └── App.jsx                      # Routing publik, admin, dan lazy loading
│   ├── .env                             # VITE_API_URL
│   ├── tailwind.config.js               # Konfigurasi palet warna & font
│   └── package.json                     # Dependensi Node.js
└── README.md
```

---

## ⚙️ Panduan Instalasi & Menjalankan Sistem

### 1. Prasyarat
- **Python** 3.10+
- **Node.js** 18+ dan **npm**
- **MySQL Server** 8.0+ (Laragon / XAMPP / MySQL Native)

### 2. Setup Database MySQL
1. Jalankan MySQL Server, lalu buat database:
   ```sql
   CREATE DATABASE sispaka_liangkobori CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Import file dump `database/sispaka_liangkobori.sql` ke database `sispaka_liangkobori`.

### 3. Setup & Jalankan Backend (FastAPI)
1. Masuk ke folder `backend` dan aktifkan virtual environment:
   ```powershell
   cd backend
   .\venv\Scripts\Activate.ps1
   ```
   *(Jika membuat venv baru: `python -m venv venv` lalu `pip install -r requirements.txt`)*
2. Pastikan file `backend/.env` sudah terkonfigurasi:
   ```env
   DATABASE_URL=mysql+pymysql://root:@localhost:3306/sispaka_liangkobori
   SECRET_KEY=ganti_dengan_secret_key_rahasia_anda
   ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=1440
   CORS_ORIGINS=http://localhost:5173
   UPLOAD_DIR=uploads

   # Konfigurasi Email SMTP (MAIL_CONSOLE_MODE=True mencetak link/balasan ke terminal)
   MAIL_USERNAME=
   MAIL_PASSWORD=
   MAIL_FROM=admin@liangkobori.go.id
   MAIL_PORT=587
   MAIL_SERVER=smtp.gmail.com
   MAIL_STARTTLS=True
   MAIL_SSL_TLS=False
   MAIL_CONSOLE_MODE=True
   ```
3. Jalankan server API:
   ```powershell
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
4. Verifikasi API berjalan dengan membuka Swagger UI: **http://127.0.0.1:8000/docs**

### 4. Setup & Jalankan Frontend (React + Vite)
1. Buka terminal baru, masuk ke folder `frontend`:
   ```powershell
   cd frontend
   npm install
   ```
2. Pastikan file `frontend/.env` berisi:
   ```env
   VITE_API_URL=http://localhost:8000
   ```
3. Jalankan server frontend:
   ```powershell
   npm run dev
   ```
4. Buka aplikasi di browser: **http://localhost:5173**

### 🔑 Kredensial Login Admin Default
- **URL Login:** `http://localhost:5173/admin/login`
- **Username:** `admin`
- **Password:** `admin123` *(dapat direset kapan saja dengan menjalankan `python reset_admin.py` di folder `backend/`)*

---

## 🧪 Skenario Pengujian Sistem Lengkap & Detail (End-to-End Flow)

Skenario di bawah ini dirancang secara **berurutan dan saling berkesinambungan**: data yang dibuat pada panel Admin di tahap awal langsung diuji di portal Pengunjung, lalu hasil interaksi Pengunjung (tracking QR, cuaca, ulasan, pesan kontak) diuji kembali pada modul Monitoring, Analitik, AI, dan Laporan Admin.

### 0. Pra-Syarat Pengujian (Health Check)
- **Backend:** Pastikan server berjalan di `http://127.0.0.1:8000` dan `GET http://127.0.0.1:8000/health` mengembalikan `{"status": "healthy"}`.
- **Database:** Pastikan MySQL aktif dan database `sispaka_liangkobori` sudah di-import.
- **Frontend:** Pastikan `npm run dev` berjalan di `http://localhost:5173` dan `VITE_API_URL=http://localhost:8000` terpasang.
- **Browser:** Siapkan 2 tab/jendela browser (Tab 1: Portal Pengunjung, Tab 2: Panel Admin) agar alur *real-time* WebSocket terlihat langsung.

---

### Tahap 1 — Autentikasi, Keamanan & Pemulihan Akun Admin
| Menu / Route | Langkah Pengujian | Hasil yang Diharapkan (Expected Result) |
| :--- | :--- | :--- |
| **Proteksi Route** (`/admin/dashboard`) | Akses langsung `/admin/dashboard` tanpa login. | Otomatis diarahkan (`redirect`) ke `/admin/login`. |
| **Login Negatif** (`/admin/login`) | Masukkan username `admin` dan password salah (mis. `salah123`), klik Masuk. | Muncul alert/toast error `Username atau password salah`, tetap di `/admin/login`. |
| **Login Positif (Session)** (`/admin/login`) | Masukkan `admin` / `admin123` **tanpa** mencentang *Ingat saya*. | Berhasil masuk ke `/admin/dashboard`; token tersimpan di `sessionStorage`. |
| **Lupa & Reset Password** (`/admin/forgot-password` → `/admin/reset-password`) | 1. Logout, klik *Lupa password?*, masukkan email admin terdaftar.<br>2. Salin tautan reset dari terminal backend (`MAIL_CONSOLE_MODE=True`).<br>3. Buka tautan, isi password baru (min. 6 karakter), lalu login ulang. | Pesan konfirmasi muncul (anti email enumeration); token berlaku 1x pakai (*one-time use*), password berhasil diperbarui dan dapat dipakai login. |
| **Login Remember Me** (`/admin/login`) | Login ulang dengan mencentang *Ingat saya*. | Token tersimpan di `localStorage` dan tetap login saat tab ditutup lalu dibuka kembali. |

---

### Tahap 2 — Penyiapan Master Data & Konten (Admin Panel)
> **Tujuan:** Memastikan seluruh data publik bersumber langsung dari database tanpa hardcode/dummy.

1. **Menu Data Destinasi (`/admin/destinations`):**
   - Klik **Tambah Destinasi**: isi nama *(mis. "Gua Uji E2E")*, deskripsi, nilai sejarah, fasilitas *(pisah koma: `Toilet, Gazebo, Penerangan`)*, estimasi durasi `35` menit, pilih titik koordinat melalui komponen **MapPicker**, lalu unggah foto utama (`.jpg`/`.png`/`.webp`).
   - Klik Simpan → verifikasi data muncul di tabel dan file gambar tersimpan di `backend/uploads/destinations/`.
   - Uji **Edit Destinasi**: ubah status salah satu destinasi uji menjadi `maintenance`, simpan, lalu aktifkan filter status **Semua** / **Perawatan** untuk memastikan destinasi tetap terlihat dan bisa dikembalikan ke `active`.
   - Uji **Pencarian & Pagination** pada daftar destinasi.
2. **Menu Manajemen QR Code (`/admin/qrcodes`):**
   - Buat QR baru bertipe **Dalam Kawasan (`inside`)** yang ditautkan ke destinasi *"Gua Uji E2E"* (misal kode: `DEST-E2E-001`).
   - Pastikan juga terdapat QR aktif untuk destinasi utama (mis. `DEST-LK001-INSIDE`, `DEST-MET002-INSIDE`).
   - Uji tombol **Copy Kode**, **Preview Modal**, dan **Download PNG** (file `.png` berhasil terunduh).
   - Uji **Toggle Status** (Nonaktif → Aktif) pada salah satu QR uji dan pastikan badge status berubah.
3. **Menu Data Fasilitas (`/admin/facilities`):**
   - Klik **Tambah Fasilitas**: isi nama *(mis. "Posko E2E")*, tipe `health` / `toilet`, deskripsi lokasi, pilih koordinat di **MapPicker**, status `active`.
   - Verifikasi fasilitas tersimpan, dapat di-edit, dan dapat dicari lewat kolom pencarian.
4. **Menu Peta Persebaran (`/admin/map`):**
   - Buka peta admin → uji filter layer **Semua**, **Destinasi**, dan **Fasilitas**.
   - Klik marker *"Gua Uji E2E"* dan *"Posko E2E"* → pastikan popup menampilkan informasi yang sesuai dari database.
5. **Menu Manajemen Konten (`/admin/content`):**
   - Klik **Edit** pada section `about`, ubah sebagian isi teks, klik **Simpan**, lalu refresh halaman untuk memastikan perubahan tersimpan di database.

---

### Tahap 3 — Alur Pengunjung Lengkap (Public Portal & Tracking Flow)
> **Tujuan:** Memverifikasi integrasi data master, cuaca real-time, rekomendasi AI, tracking QR code, dan ulasan sentimen.

1. **Menu Beranda (`/`) & Widget Cuaca:**
   - Buka `http://localhost:5173/` → periksa **Widget Cuaca**: suhu (°C), kondisi cuaca Open-Meteo, waktu terbaik berkunjung, dan tips tampil tanpa error.
   - Gulir ke seksi **Rekomendasi Wisatawan** (`RecommendationSection`): pastikan Top 3 destinasi tampil lengkap dengan skor rekomendasi, rata-rata rating, jumlah kunjungan, dan durasi.
   - Gulir ke seksi **Tentang Kawasan** & **Destinasi Unggulan**: pastikan perubahan teks dari Tahap 2 (`about`) dan destinasi aktif tampil.
2. **Menu Destinasi (`/destinations`) & Detail Destinasi (`/destinations/:id`):**
   - Ketik `"Gua Uji E2E"` di kolom pencarian → pastikan hasil terfilter real-time, lalu klik **Hapus pencarian (`×`)**.
   - Klik **Lihat Detail** pada salah satu gua (mis. *Gua Liangkobori Utama*): verifikasi deskripsi, nilai sejarah, fasilitas, rata-rata rating, grafik distribusi bintang (`RatingBars`), dan daftar ulasan sebelumnya tampil.
3. **Menu Peta Wisata (`/map`):**
   - Periksa marker **Destinasi** (hijau) dan **Fasilitas** (biru) tampil di peta.
   - Uji tombol toggle tampilkan/sembunyikan **Fasilitas**.
   - Klik salah satu kartu destinasi di sidebar kiri → peta melakukan animasi *fly-to* ke koordinat tujuan; klik **Lihat Detail** di popup untuk memverifikasi navigasi.
4. **Menu Jelajahi Kawasan — Check-in, Live Tracking & Check-out (`/checkin` → `/checkout-summary`):**
   - **Persiapan Dual-Tab:** Pastikan Tab 2 membuka menu Admin `/admin/visits`.
   - **Langkah A (Check-in & Scan QR Lokasi 1):**
     - Di `/checkin`, klik **Input Manual** (atau arahkan kamera ke QR PNG dari Tahap 2).
     - Masukkan kode destinasi valid `DEST-LK001-INSIDE` lalu proses.
     - *Verifikasi:* `visitor_session_token` tersimpan di `sessionStorage`; backend mencatat sesi baru beserta `weather_condition` dan `temperature` real-time; di Tab 2 (`/admin/visits`), koneksi WebSocket langsung menerima pembaruan lokasi pengunjung.
   - **Langkah B (Perpindahan Lokasi 2):**
     - Input/scan kode destinasi kedua: `DEST-MET002-INSIDE`.
     - *Verifikasi:* Peta `VisitorTrackingMap` menambahkan marker ke-2 dan menggambar garis rute (*Polyline*) antar gua; di Tab 2 (`/admin/visits`), `current_location` diperbarui *real-time* via WebSocket.
   - **Langkah C (Uji Negatif QR):**
     - Coba masukkan kode QR sembarang (`QR-TIDAK-VALID`) atau QR yang di-nonaktifkan → pastikan muncul toast error dan tidak merusak sesi aktif.
   - **Langkah D (Check-out & Ulasan):**
     - Klik **Selesai & Check-out** → modal ulasan terbuka.
     - Pilih **5 bintang** dan isi komentar: *"Pemandangan sangat indah, bersih, nyaman, dan pemandu ramah"*, lalu klik **Kirim & Selesai**.
     - *Verifikasi:* Browser diarahkan ke `/checkout-summary` yang menampilkan waktu Check-in, Check-out, Total Durasi, Peta Alur Perjalanan, daftar riwayat lokasi, serta tombol **Cetak / Simpan PDF** (`window.print()`) bekerja.
     - Refresh halaman `/checkout-summary` → pastikan data tetap tampil (terbaca dari `sessionStorage`).
   - **Langkah E (Verifikasi Ulasan & Sentimen di Halaman Publik):**
     - Buka `/destinations/2` (destinasi terakhir yang dikunjungi) → pastikan ulasan baru muncul di urutan teratas lengkap dengan badge sentimen **Positif 😊**.
5. **Menu Kontak (`/contact`):**
   - Isi formulir kontak lengkap (Nama, Email valid, Telepon, Subjek, Kategori `Saran & Masukan`, Pesan) lalu klik **Kirim Pesan**.
   - *Verifikasi:* Muncul toast sukses dan form kembali kosong.

---

### Tahap 4 — Monitoring, Analitik, AI, Laporan & Pengaturan (Admin Panel)
> **Tujuan:** Memastikan seluruh data dari Tahap 3 otomatis masuk ke pipeline AI, analitik, pelaporan, dan notifikasi Admin.

1. **Topbar Global Search & Notifikasi (`AdminTopbar`):**
   - Klik ikon **Lonceng Notifikasi**: verifikasi notifikasi sesi kunjungan baru dan pesan masuk dari Tahap 3 tampil; uji **Tandai Semua Dibaca** dan **Hapus Notifikasi**.
   - Ketik `"Prediksi"` pada kotak **Pencarian Menu** di topbar → pilih hasil pencarian untuk memastikan navigasi cepat berfungsi.
2. **Menu Monitoring Kunjungan (`/admin/visits`):**
   - Verifikasi sesi kunjungan dari Tahap 3 berstatus `Selesai` dengan rating `5 bintang`.
   - Uji filter status (`Semua`, `Berlangsung`, `Selesai`), filter tanggal, dan pencarian token/asal daerah.
   - Klik **Detail & Peta** pada sesi Tahap 3 → pastikan modal menampilkan token, asal daerah, durasi, komentar feedback, banner *Route Status*, urutan aktivitas (`sequence_order`), dan garis rute di peta Leaflet.
   - Klik **Export CSV** → file `laporan_kunjungan_YYYY-MM-DD.csv` berhasil terunduh.
3. **Menu Dashboard Utama (`/admin/dashboard`):**
   - Verifikasi KPI (*Pengunjung Hari Ini*, *Sedang di Kawasan*, *Rata-rata Durasi*), **Widget Cuaca Compact**, grafik **Tren 7 Hari**, **Distribusi Destinasi**, **Pengunjung Aktif**, dan **Rute Terpopuler** sudah mencakup kunjungan dari Tahap 3.
4. **Menu Analisis Kunjungan (`/admin/analytics`):**
   - Ganti filter periode (**Harian**, **Mingguan**, **Bulanan**, **Tahunan**).
   - Periksa seluruh grafik: **Tren Aktual vs Prediksi**, **Distribusi Destinasi**, **Kunjungan Bulanan (`/monthly-visits`)**, **Kunjungan Berdasarkan Cuaca (`/weather-visits`)**, **Pola Jam Kunjungan**, dan **Pola Rute Populer**.
   - Uji tombol **Export** (Excel / CSV / PDF) dan verifikasi file terunduh dengan format tabel rapi.
5. **Menu Prediksi Kunjungan AI (`/admin/predictions`):**
   - Ganti periode **7 Hari**, **14 Hari**, dan **30 Hari** → periksa grafik *Confidence Interval* serta kartu metrik.
   - Klik **Retrain Model** → verifikasi backend melatih ulang `RandomForestRegressor` (`model_kunjungan.pkl` & `weather_mapping.pkl` diperbarui) dan muncul notifikasi sukses.
6. **Menu Rekomendasi AI (`/admin/recommendations`):**
   - Uji filter periode (`7 Hari`, `30 Hari`, `3 Bulan`, `1 Tahun`), filter **Kategori**, filter **Prioritas**, dan kolom pencarian.
   - Klik tombol tindak lanjut pada salah satu kartu rekomendasi untuk memverifikasi respon UI.
7. **Menu Pariwisata Berkelanjutan (`/admin/sustainability`):**
   - Verifikasi tabel kapasitas P95, status tekanan (*Aman / Stabil / Waspada / Kritis*), **Radar Chart**, dan **Bar Chart**.
   - Klik tombol detail pada salah satu destinasi → modal rincian metrik P95 tampil sesuai data.
8. **Menu Pesan Masuk (`/admin/messages`):**
   - Buka pesan yang dikirim dari `/contact` pada Tahap 3 → pastikan status berubah otomatis dari `unread` ke `read`.
   - Gunakan *Quick Reply* atau ketik balasan manual, centang opsi kirim email, lalu klik **Kirim Balasan**.
   - *Verifikasi:* Status pesan berubah menjadi `replied` dan isi email balasan tercetak di terminal backend (`MAIL_CONSOLE_MODE=True`).
   - Uji tombol **Export CSV** dan uji **Hapus Pesan** pada pesan uji.
9. **Menu Laporan (`/admin/reports`):**
   - Pastikan jumlah record pada 4 kartu tipe laporan (*Kunjungan*, *Destinasi*, *Analisis*, *Prediksi AI*) terhitung dinamis dari API.
   - Atur filter rentang tanggal, pilih salah satu tipe laporan, klik **Buat Laporan** untuk membuka modal Preview.
   - Ekspor ke **CSV**, **Excel (`.xlsx`)**, dan **PDF (`.pdf`)** → pastikan file benar-benar terunduh dan otomatis tercatat di tabel **Riwayat Unduhan** di bagian bawah halaman.
10. **Menu Pengaturan Sistem (`/admin/settings`) & Logout:**
    - **Tab Profil Saya:** Ubah *Nama Lengkap* → klik **Simpan Profil** → refresh halaman dan pastikan nama baru tetap tampil di Sidebar & Topbar. Uji juga validasi gagal saat password baru & konfirmasi tidak cocok.
    - **Tab Konfigurasi Sistem & Konfigurasi AI:** Ubah salah satu parameter (mis. `timezone` atau `retrain_interval`), simpan, lalu refresh halaman untuk memastikan tersimpan di `system_settings`. Uji tombol **Retrain Model**.
    - **Logout:** Klik menu profil di pojok kanan atas (`AdminTopbar`) → klik **Keluar** → pastikan `localStorage`/`sessionStorage` bersih dan pengguna dikembalikan ke `/admin/login`.
