import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { motion, AnimatePresence } from "framer-motion";
import {
  QrCode,
  Keyboard,
  CheckCircle,
  MapPin,
  Clock,
  LogOut,
  Star,
} from "lucide-react";
import { toast } from "react-toastify";
import { visitorAPI } from "../services/api";
import VisitorTrackingMap from "../components/VisitorTrackingMap";

const VisitorCheckin = () => {
  const [manualMode, setManualMode] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [processing, setProcessing] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const html5QrCodeRef = useRef(null);
  const navigate = useNavigate();

  // State untuk data perjalanan
  const [sessionData, setSessionData] = useState(null);
  const [scannedLocations, setScannedLocations] = useState([]);

  // State untuk Modal Ulasan
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  useEffect(() => {
    const token = sessionStorage.getItem("visitor_session_token");
    const savedLocations = sessionStorage.getItem("scanned_locations");

    if (token) {
      setSessionData({
        session_token: token,
        start_time: new Date().toLocaleString("id-ID"),
      });

      if (savedLocations) {
        try {
          setScannedLocations(JSON.parse(savedLocations));
        } catch (e) {
          console.error("Gagal memulihkan lokasi yang discan:", e);
        }
      }

      if (!manualMode) {
        setTimeout(() => startScanner(), 100);
      }
    } else {
      if (!manualMode) startScanner();
    }

    return () => stopScanner();
  }, [manualMode]);

  const startScanner = async () => {
    try {
      setScanError("");
      setScanning(false);
      html5QrCodeRef.current = new Html5Qrcode("qr-reader-container");
      await html5QrCodeRef.current.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        onScanSuccess,
        () => {}, // onScanFailure diabaikan agar tidak spam console
      );
      setScanning(true);
    } catch (err) {
      setScanError("Kamera tidak dapat diakses. Gunakan Mode Manual.");
      setScanning(false);
    }
  };

  const stopScanner = async () => {
    if (html5QrCodeRef.current && scanning) {
      try {
        await html5QrCodeRef.current.stop();
        await html5QrCodeRef.current.clear();
      } catch (err) {
        // Ignore clear errors
      } finally {
        html5QrCodeRef.current = null;
        setScanning(false);
      }
    }
  };

  const onScanSuccess = async (decodedText) => {
    if (processing) return;
    setProcessing(true);
    await stopScanner();

    try {
      const hasSession = sessionStorage.getItem("visitor_session_token");
      let currentSessionToken = hasSession;

      // 1. Jika belum ada sesi, lakukan check-in terlebih dahulu
      if (!hasSession) {
        const res = await visitorAPI.checkIn({
          origin_region: "Lokal",
          group_size: 1,
        });
        currentSessionToken = res.data.session_token;
        sessionStorage.setItem("visitor_session_token", currentSessionToken);
        setSessionData({
          session_token: currentSessionToken,
          start_time: new Date().toLocaleString("id-ID"),
        });
        toast.success("✅ Check-in berhasil! Peta perjalanan Anda aktif.");
      }

      const trackRes = await visitorAPI.trackActivity(decodedText);

      setScannedLocations((prev) => {
        const newLocations = [
          ...prev,
          {
            qr_code: decodedText,
            destination_id: trackRes.data.destination_id,
            destination_name: trackRes.data.destination_name,
            latitude: trackRes.data.latitude,
            longitude: trackRes.data.longitude,
            time: new Date().toLocaleTimeString("id-ID"),
          },
        ];
        sessionStorage.setItem(
          "scanned_locations",
          JSON.stringify(newLocations),
        );
        return newLocations;
      });

      toast.success("📍 Lokasi tercatat! Peta diperbarui.");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal memproses QR Code.");
    } finally {
      setProcessing(false);
      setTimeout(() => startScanner(), 1500);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return toast.error("Masukkan kode QR.");

    setProcessing(true);
    try {
      const hasSession = sessionStorage.getItem("visitor_session_token");
      let currentSessionToken = hasSession;

      if (!hasSession) {
        const res = await visitorAPI.checkIn({
          origin_region: "Manual",
          group_size: 1,
        });
        currentSessionToken = res.data.session_token;
        sessionStorage.setItem("visitor_session_token", currentSessionToken);
        setSessionData({
          session_token: currentSessionToken,
          start_time: new Date().toLocaleString("id-ID"),
        });
        toast.success("✅ Check-in berhasil!");
      }

      const trackRes = await visitorAPI.trackActivity(manualCode);

      setScannedLocations((prev) => {
        const newLocations = [
          ...prev,
          {
            qr_code: manualCode,
            destination_id: trackRes.data.destination_id,
            destination_name: trackRes.data.destination_name,
            latitude: trackRes.data.latitude,
            longitude: trackRes.data.longitude,
            time: new Date().toLocaleTimeString("id-ID"),
          },
        ];
        sessionStorage.setItem(
          "scanned_locations",
          JSON.stringify(newLocations),
        );
        return newLocations;
      });

      toast.success("📍 Lokasi tercatat!");
      setManualCode("");
      setManualMode(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal memproses.");
    } finally {
      setProcessing(false);
    }
  };

  const initiateCheckout = () => {
    setShowReviewModal(true);
  };

  const confirmCheckout = async () => {
    try {
      const lastDest = [...scannedLocations]
        .reverse()
        .find(
          (loc) =>
            loc.destination_id !== null && loc.destination_id !== undefined,
        );

      const destinationId = lastDest ? lastDest.destination_id : null;

      const payload = {
        session_token: sessionData.session_token,
        rating: reviewRating,
        comments: reviewComment,
        destination_id: destinationId,
      };

      const res = await visitorAPI.submitReview(payload);

      const summaryData = {
        startTime: sessionData?.start_time,
        endTime: new Date().toLocaleString("id-ID"),
        duration: res.data.duration_minutes,
        route: scannedLocations,
      };

      sessionStorage.setItem("checkout_summary", JSON.stringify(summaryData));

      // Hapus data sesi karena kunjungan sudah selesai
      sessionStorage.removeItem("visitor_session_token");
      sessionStorage.removeItem("scanned_locations");

      navigate("/checkout-summary", { state: summaryData });
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal check-out.");
    }
  };

  // --- TAMPILAN JIKA SUDAH CHECK-IN (DASHBOARD TRACKING) ---
  if (sessionData) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-ivory py-8 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header Info */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-forest-deep to-forest text-white rounded-2xl p-6 shadow-elevated"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h1 className="font-heading text-2xl font-bold mb-2">
                  Perjalanan Anda Sedang Berlangsung
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm text-sand">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" /> Check-in:{" "}
                    {sessionData.start_time}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" /> {scannedLocations.length}{" "}
                    Lokasi Dikunjungi
                  </span>
                </div>
              </div>
              <button
                onClick={initiateCheckout}
                className="bg-status-danger hover:bg-red-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition shadow-soft"
              >
                <LogOut className="w-4 h-4" /> Selesai & Check-out
              </button>
            </div>
          </motion.div>

          <VisitorTrackingMap scannedLocations={scannedLocations} />

          {/* Area Scan */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-admin-border">
            <h3 className="font-heading text-xl font-bold text-forest-deep mb-4 text-center">
              Scan QR di Lokasi Berikutnya
            </h3>
            {!manualMode ? (
              <div className="relative aspect-video bg-black rounded-xl overflow-hidden mb-4">
                <div id="qr-reader-container" className="w-full h-full"></div>
                {scanning && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-48 border-4 border-sand rounded-xl animate-pulse"></div>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleManualSubmit} className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  className="flex-1 px-4 py-3 bg-admin-bg border border-admin-border rounded-xl outline-none font-mono text-text-primary focus:ring-2 focus:ring-forest/20 focus:border-forest"
                  placeholder="Kode QR Destinasi"
                />
                <button
                  type="submit"
                  disabled={processing}
                  className="bg-forest text-white px-6 rounded-xl font-bold hover:bg-forest-deep transition disabled:opacity-50"
                >
                  Scan
                </button>
              </form>
            )}
            <button
              onClick={() => setManualMode(!manualMode)}
              className="w-full text-text-secondary hover:text-forest text-sm font-medium underline transition-colors"
            >
              {manualMode ? "Kembali ke Kamera" : "Input Kode Manual"}
            </button>
          </div>
        </div>

        {/* MODAL ULASAN & RATING */}
        <AnimatePresence>
          {showReviewModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-2xl p-6 max-w-md w-full shadow-elevated"
              >
                <h3 className="font-heading text-xl font-bold text-forest-deep mb-4 text-center">
                  Bagaimana pengalaman Anda?
                </h3>
                <div className="flex justify-center gap-2 mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setReviewRating(star)}
                      className="text-3xl focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${star <= reviewRating ? "fill-sand text-sand" : "text-gray-300"}`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Ceritakan pengalaman Anda (opsional)..."
                  className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest mb-4 min-h-[100px] text-text-primary resize-none"
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowReviewModal(false)}
                    className="flex-1 bg-admin-bg text-text-secondary py-3 rounded-xl font-bold hover:bg-admin-hover transition"
                  >
                    Batal
                  </button>
                  <button
                    onClick={confirmCheckout}
                    disabled={processing}
                    className="flex-1 bg-forest text-white py-3 rounded-xl font-bold hover:bg-forest-deep transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {processing ? "Memproses..." : "Kirim & Selesai"}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // --- TAMPILAN JIKA BELUM CHECK-IN ---
  return (
    <div className="min-h-[calc(100vh-80px)] bg-ivory py-12 px-4 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-lg w-full"
      >
        <div className="bg-white rounded-2xl shadow-soft border border-admin-border overflow-hidden">
          <div className="bg-forest-deep p-8 text-white text-center">
            <QrCode className="text-sand w-12 h-12 mx-auto mb-4" />
            <h1 className="font-heading text-2xl font-bold">
              {sessionData
                ? "Lanjutkan Perjalanan Anda"
                : "Registrasi Kunjungan"}
            </h1>
            <p className="text-gray-300 mt-2 text-sm">
              {sessionData
                ? "Scan QR di setiap lokasi yang Anda kunjungi."
                : "Scan QR di pintu masuk kawasan untuk memulai."}
            </p>
          </div>

          <div className="p-8">
            {!manualMode ? (
              <div className="space-y-6">
                <div className="relative aspect-square bg-admin-bg rounded-xl overflow-hidden border-2 border-dashed border-forest/20">
                  <div id="qr-reader-container" className="w-full h-full"></div>
                  {scanning && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <motion.div
                        animate={{
                          borderColor: ["#D9B66F", "#E8D5A5", "#D9B66F"],
                        }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="w-48 h-48 border-2 rounded-xl"
                      />
                    </div>
                  )}
                  {scanError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-forest-deep/90 text-white p-6 text-center">
                      <p className="text-sm">{scanError}</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setManualMode(true)}
                    className="flex items-center justify-center gap-2 bg-admin-bg text-text-primary py-3 rounded-xl font-medium hover:bg-admin-hover transition text-sm"
                  >
                    <Keyboard className="w-4 h-4" /> Input Manual
                  </button>
                  {sessionData ? (
                    <button
                      onClick={initiateCheckout}
                      className="flex items-center justify-center gap-2 bg-status-danger/10 text-status-danger py-3 rounded-xl font-medium hover:bg-status-danger/20 transition text-sm"
                    >
                      <CheckCircle className="w-4 h-4" /> Akhiri Kunjungan
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setManualCode("ENTRANCE-MAIN-GATE-001");
                        setManualMode(true);
                      }}
                      className="flex items-center justify-center gap-2 bg-sand text-forest-deep py-3 rounded-xl font-medium hover:bg-sand-light transition text-sm"
                    >
                      Simulasi Check-in
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">
                    Kode Lokasi / Tiket
                  </label>
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl focus:bg-white focus:border-forest focus:ring-2 focus:ring-forest/20 outline-none transition font-mono text-text-primary"
                    placeholder="Contoh: DEST-LK001-INSIDE"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setManualMode(false)}
                    className="bg-admin-bg text-text-primary py-3 rounded-xl font-medium hover:bg-admin-hover transition text-sm"
                  >
                    Kembali ke Kamera
                  </button>
                  <button
                    type="submit"
                    disabled={processing}
                    className="bg-forest text-white py-3 rounded-xl font-medium hover:bg-forest-deep transition text-sm disabled:opacity-50 flex items-center justify-center"
                  >
                    {processing ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      "Proses Kode"
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-text-secondary text-xs mt-6 leading-relaxed">
          Pastikan pencahayaan cukup dan izinkan akses kamera.
          <br />
          Data Anda digunakan hanya untuk keperluan statistik dan keselamatan
          kawasan.
        </p>
      </motion.div>
    </div>
  );
};

export default VisitorCheckin;
