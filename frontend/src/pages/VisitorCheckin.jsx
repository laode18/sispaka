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
import { useAppSettings } from "../context/AppSettingsContext";
import { t } from "../locales/translations";

const VisitorCheckin = () => {
  const { language } = useAppSettings();

  const [manualMode, setManualMode] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [processing, setProcessing] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const html5QrCodeRef = useRef(null);
  const processingRef = useRef(false);
  const navigate = useNavigate();

  const [sessionData, setSessionData] = useState(null);
  const [scannedLocations, setScannedLocations] = useState([]);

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
    if (manualMode || html5QrCodeRef.current) return;

    const scanner = new Html5Qrcode("qr-reader-container");
    html5QrCodeRef.current = scanner;

    try {
      setScanError("");
      setScanning(false);
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        onScanSuccess,
        () => {},
      );
      setScanning(true);
    } catch (err) {
      html5QrCodeRef.current = null;
      try {
        await scanner.clear();
      } catch {
        // Scanner may not have initialized; keep the camera error visible.
      }
      setScanError(t("checkin", "cameraErr", language));
      setScanning(false);
    }
  };

  const stopScanner = async () => {
    const scanner = html5QrCodeRef.current;
    if (!scanner) return;

    html5QrCodeRef.current = null;
    try {
      await scanner.stop();
    } catch {
      // The scanner may already be stopped or still initializing.
    }

    try {
      await scanner.clear();
    } catch {
      // Clearing is best-effort when the scanner did not fully start.
    } finally {
      setScanning(false);
    }
  };

  const onScanSuccess = async (decodedText) => {
    // A ref lock prevents rapid camera callbacks from starting duplicate requests.
    if (processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    await stopScanner();

    try {
      const hasSession = sessionStorage.getItem("visitor_session_token");
      let currentSessionToken = hasSession;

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
        toast.success(`✅ ${t("checkin", "checkinOk", language)}`);
      }

      const trackRes = await visitorAPI.trackActivity(decodedText);
      const locName =
        trackRes.data.destination_name || t("checkin", "unknownLoc", language);

      setScannedLocations((prev) => {
        const newLocations = [
          ...prev,
          {
            qr_code: decodedText,
            destination_id: trackRes.data.destination_id,
            destination_name: locName,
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

      toast.success(`📍 ${t("checkin", "scanOk", language)} ${locName}`);
    } catch (error) {
      toast.error(
        error.response?.data?.detail || t("checkin", "processFail", language),
      );
    } finally {
      processingRef.current = false;
      setProcessing(false);
      if (!manualMode) setTimeout(() => startScanner(), 1500);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualCode.trim())
      return toast.error(t("checkin", "enterCodeWarn", language));
    if (processingRef.current) return;

    processingRef.current = true;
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
        toast.success(`✅ ${t("checkin", "checkinOk", language)}`);
      }

      const trackRes = await visitorAPI.trackActivity(manualCode);
      const locName =
        trackRes.data.destination_name || t("checkin", "unknownLoc", language);

      setScannedLocations((prev) => {
        const newLocations = [
          ...prev,
          {
            qr_code: manualCode,
            destination_id: trackRes.data.destination_id,
            destination_name: locName,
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

      toast.success(`📍 ${t("checkin", "scanOk", language)} ${locName}`);

      setManualCode("");
      setManualMode(false);
    } catch (error) {
      toast.error(
        error.response?.data?.detail || t("checkin", "processFail", language),
      );
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  const initiateCheckout = () => {
    if (scannedLocations.length === 0) {
      return toast.warning(t("checkin", "scanFirstWarn", language));
    }
    setShowReviewModal(true);
  };

  const confirmCheckout = async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);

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
      sessionStorage.removeItem("visitor_session_token");
      sessionStorage.removeItem("scanned_locations");

      toast.success(`✅ ${t("checkin", "checkoutOk", language)}`);
      navigate("/checkout-summary", { state: summaryData });
    } catch (error) {
      toast.error(
        error.response?.data?.detail || t("checkin", "checkoutFail", language),
      );
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  // --- TAMPILAN JIKA SUDAH CHECK-IN ---
  if (sessionData) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-ivory dark:bg-gray-900 py-8 px-4 transition-colors duration-300">
        <div className="max-w-4xl mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-forest-deep to-forest text-white rounded-2xl p-6 shadow-elevated"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h1 className="font-heading text-2xl font-bold mb-2">
                  {t("checkin", "ongoingTitle", language)}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm text-sand">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />{" "}
                    {t("checkin", "checkinLabel", language)}{" "}
                    {sessionData.start_time}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" /> {scannedLocations.length}{" "}
                    {t("checkin", "locationsVisited", language)}
                  </span>
                </div>
              </div>
              <button
                onClick={initiateCheckout}
                className="bg-status-danger hover:bg-red-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition shadow-soft"
              >
                <LogOut className="w-4 h-4" />{" "}
                {t("checkin", "finishCheckout", language)}
              </button>
            </div>
          </motion.div>

          <VisitorTrackingMap scannedLocations={scannedLocations} />

          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-soft border border-softgray dark:border-gray-700 transition-colors duration-300">
            <h3 className="font-heading text-xl font-bold text-forest-deep dark:text-gray-100 mb-4 text-center transition-colors duration-300">
              {t("checkin", "scanNextTitle", language)}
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
                  className="flex-1 px-4 py-3 bg-admin-bg dark:bg-gray-700 border border-softgray dark:border-gray-600 rounded-xl outline-none font-mono text-text-primary dark:text-gray-100 focus:ring-2 focus:ring-forest/20 focus:border-forest transition-colors duration-300"
                  placeholder={t("checkin", "qrPlaceholder", language)}
                />
                <button
                  type="submit"
                  disabled={processing}
                  className="bg-forest dark:bg-sand text-white dark:text-forest-deep px-6 rounded-xl font-bold hover:bg-forest-deep dark:hover:bg-sand-light transition disabled:opacity-50"
                >
                  {t("checkin", "scanBtn", language)}
                </button>
              </form>
            )}
            <button
              onClick={() => setManualMode(!manualMode)}
              className="w-full text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand text-sm font-medium underline transition-colors duration-300"
            >
              {manualMode
                ? t("checkin", "backToCamera", language)
                : t("checkin", "manualToggle", language)}
            </button>
          </div>
        </div>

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
                className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full shadow-elevated transition-colors duration-300"
              >
                <h3 className="font-heading text-xl font-bold text-forest-deep dark:text-gray-100 mb-4 text-center transition-colors duration-300">
                  {t("checkin", "reviewTitle", language)}
                </h3>
                <div className="flex justify-center gap-2 mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setReviewRating(star)}
                      className="text-3xl focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${star <= reviewRating ? "fill-sand text-sand" : "text-gray-300 dark:text-gray-600"}`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={t("checkin", "commentPlaceholder", language)}
                  className="w-full px-4 py-3 bg-admin-bg dark:bg-gray-700 border border-softgray dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest mb-4 min-h-[100px] text-text-primary dark:text-gray-100 resize-none transition-colors duration-300"
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowReviewModal(false)}
                    className="flex-1 bg-admin-bg dark:bg-gray-700 text-text-secondary dark:text-gray-300 py-3 rounded-xl font-bold hover:bg-admin-hover dark:hover:bg-gray-600 transition-colors duration-300"
                  >
                    {t("checkin", "cancel", language)}
                  </button>
                  <button
                    onClick={confirmCheckout}
                    disabled={processing}
                    className="flex-1 bg-forest dark:bg-sand text-white dark:text-forest-deep py-3 rounded-xl font-bold hover:bg-forest-deep dark:hover:bg-sand-light transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {processing
                      ? t("checkin", "processing", language)
                      : t("checkin", "submitFinish", language)}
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
    <div className="min-h-[calc(100vh-80px)] bg-ivory dark:bg-gray-900 py-12 px-4 flex items-center justify-center transition-colors duration-300">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-lg w-full"
      >
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-soft border border-softgray dark:border-gray-700 overflow-hidden transition-colors duration-300">
          <div className="bg-forest-deep p-8 text-white text-center">
            <QrCode className="text-sand w-12 h-12 mx-auto mb-4" />
            <h1 className="font-heading text-2xl font-bold">
              {sessionData
                ? t("checkin", "continueTitle", language)
                : t("checkin", "registerTitle", language)}
            </h1>
            <p className="text-gray-300 mt-2 text-sm">
              {sessionData
                ? t("checkin", "scanEachHint", language)
                : t("checkin", "scanGateHint", language)}
            </p>
          </div>

          <div className="p-8">
            {!manualMode ? (
              <div className="space-y-6">
                <div className="relative aspect-square bg-admin-bg dark:bg-gray-700 rounded-xl overflow-hidden border-2 border-dashed border-forest/20 dark:border-gray-600 transition-colors duration-300">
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
                    className="flex items-center justify-center gap-2 bg-admin-bg dark:bg-gray-700 text-text-primary dark:text-gray-100 py-3 rounded-xl font-medium hover:bg-admin-hover dark:hover:bg-gray-600 transition-colors duration-300 text-sm"
                  >
                    <Keyboard className="w-4 h-4" />{" "}
                    {t("checkin", "manualInputBtn", language)}
                  </button>
                  {sessionData ? (
                    <button
                      onClick={initiateCheckout}
                      className="flex items-center justify-center gap-2 bg-status-danger/10 text-status-danger py-3 rounded-xl font-medium hover:bg-status-danger/20 transition text-sm"
                    >
                      <CheckCircle className="w-4 h-4" />{" "}
                      {t("checkin", "endVisitBtn", language)}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setManualCode("ENTRANCE-MAIN-GATE-001");
                        setManualMode(true);
                      }}
                      className="flex items-center justify-center gap-2 bg-sand text-forest-deep py-3 rounded-xl font-medium hover:bg-sand-light transition text-sm"
                    >
                      {t("checkin", "simulateBtn", language)}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary dark:text-gray-400 mb-2 transition-colors duration-300">
                    {t("checkin", "ticketLabel", language)}
                  </label>
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    className="w-full px-4 py-3 bg-admin-bg dark:bg-gray-700 border border-softgray dark:border-gray-600 rounded-xl focus:bg-white dark:focus:bg-gray-800 focus:border-forest focus:ring-2 focus:ring-forest/20 outline-none transition font-mono text-text-primary dark:text-gray-100 duration-300"
                    placeholder={t("checkin", "ticketPlaceholder", language)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setManualMode(false)}
                    className="bg-admin-bg dark:bg-gray-700 text-text-primary dark:text-gray-100 py-3 rounded-xl font-medium hover:bg-admin-hover dark:hover:bg-gray-600 transition-colors duration-300 text-sm"
                  >
                    {t("checkin", "backToCamera", language)}
                  </button>
                  <button
                    type="submit"
                    disabled={processing}
                    className="bg-forest dark:bg-sand text-white dark:text-forest-deep py-3 rounded-xl font-medium hover:bg-forest-deep dark:hover:bg-sand-light transition text-sm disabled:opacity-50 flex items-center justify-center"
                  >
                    {processing ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      t("checkin", "processCode", language)
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-text-secondary dark:text-gray-400 text-xs mt-6 leading-relaxed transition-colors duration-300">
          {t("checkin", "lightingNote", language)}
          <br />
          {t("checkin", "privacyNote", language)}
        </p>
      </motion.div>
    </div>
  );
};

export default VisitorCheckin;
