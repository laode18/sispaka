import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaMapMarkerAlt, FaClock, FaPrint, FaHome } from "react-icons/fa";
import VisitorTrackingMap from "../components/VisitorTrackingMap";

const CheckoutSummary = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [data, setData] = useState(location.state || {});

  useEffect(() => {
    if (!location.state) {
      // Jika state kosong (misal karena refresh), ambil dari sessionStorage
      const savedData = sessionStorage.getItem("checkout_summary");
      if (savedData) {
        setData(JSON.parse(savedData));
      }
    } else {
      // Jika data valid datang dari state (navigasi normal), bersihkan sessionStorage
      sessionStorage.removeItem("checkout_summary");
    }
  }, [location.state]);

  const handlePrint = () => {
    window.print();
  };

  // Fallback jika data benar-benar kosong (misal akses URL langsung tanpa state/sessionStorage)
  if (!data || !data.route) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold text-forest-deep mb-3">
            Data Tidak Ditemukan
          </h2>
          <p className="text-text-secondary mb-6">
            Ringkasan perjalanan tidak tersedia. Silakan lakukan check-out
            terlebih dahulu.
          </p>
          <button
            onClick={() => navigate("/")}
            className="bg-forest text-white px-6 py-3 rounded-xl font-bold hover:bg-forest-deep transition flex items-center gap-2 mx-auto"
          >
            <FaHome className="w-4 h-4" /> Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory py-8 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-elevated overflow-hidden print:shadow-none print:rounded-none">
        {/* Header Cetak */}
        <div className="bg-forest-deep text-white p-8 text-center print:bg-white print:text-black print:border-b-2 print:border-black">
          <h1 className="font-heading text-3xl font-bold mb-2">
            Ringkasan Perjalanan Wisata
          </h1>
          <p className="text-sand print:text-gray-600">
            Kawasan Cagar Budaya Nasional Gua Liangkobori
          </p>
        </div>

        <div className="p-8 space-y-6">
          {/* Info Waktu */}
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-admin-bg p-4 rounded-xl">
              <FaClock className="text-sand text-2xl mx-auto mb-2" />
              <p className="text-xs text-text-secondary uppercase">Check-in</p>
              <p className="font-bold text-forest-deep text-sm">
                {data.startTime || "-"}
              </p>
            </div>
            <div className="bg-admin-bg p-4 rounded-xl">
              <FaClock className="text-sand text-2xl mx-auto mb-2" />
              <p className="text-xs text-text-secondary uppercase">Check-out</p>
              <p className="font-bold text-forest-deep text-sm">
                {data.endTime || "-"}
              </p>
            </div>
            <div className="bg-status-success/10 p-4 rounded-xl border border-status-success/20">
              <FaMapMarkerAlt className="text-status-success text-2xl mx-auto mb-2" />
              <p className="text-xs text-status-success uppercase">
                Total Durasi
              </p>
              <p className="font-bold text-status-success text-xl">
                {data.duration || 0} Menit
              </p>
            </div>
          </div>

          {/* Peta Alur Perjalanan */}
          <div className="print:break-inside-avoid">
            <h3 className="font-heading text-xl font-bold text-forest-deep mb-3 flex items-center gap-2">
              <FaMapMarkerAlt className="text-sand" /> Peta Alur Perjalanan
            </h3>
            <VisitorTrackingMap scannedLocations={data.route || []} />
          </div>

          {/* Daftar Lokasi */}
          <div className="print:break-inside-avoid">
            <h3 className="font-heading text-xl font-bold text-forest-deep mb-3">
              Riwayat Lokasi
            </h3>
            <div className="space-y-2">
              {data.route && data.route.length > 0 ? (
                data.route.map((loc, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center p-3 bg-admin-bg rounded-lg border-l-4 border-sand"
                  >
                    <span className="font-medium text-forest-deep">
                      {loc.destination_name ||
                        loc.qr_code ||
                        `Lokasi Scan #${idx + 1}`}
                    </span>
                    <span className="text-sm text-text-secondary font-mono">
                      {loc.time}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-text-secondary italic">
                  Tidak ada data lokasi.
                </p>
              )}
            </div>
          </div>

          {/* Tombol Aksi (Disembunyikan saat Print) */}
          <div className="flex gap-4 pt-6 border-t border-admin-border print:hidden">
            <button
              onClick={handlePrint}
              className="flex-1 bg-forest-deep text-white py-3 rounded-xl font-bold hover:bg-forest transition flex items-center justify-center gap-2"
            >
              <FaPrint className="w-4 h-4" /> Cetak / Simpan PDF
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem("checkout_summary");
                navigate("/");
              }}
              className="flex-1 bg-admin-bg text-text-secondary py-3 rounded-xl font-bold hover:bg-admin-hover transition flex items-center justify-center gap-2"
            >
              <FaHome className="w-4 h-4" /> Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSummary;
