import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaMapMarkerAlt, FaClock, FaPrint, FaHome } from "react-icons/fa";
import VisitorTrackingMap from "../components/VisitorTrackingMap";
import { useAppSettings } from "../context/AppSettingsContext";
import { t } from "../locales/translations";

const CheckoutSummary = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { language } = useAppSettings();

  const [data, setData] = useState(location.state || {});

  useEffect(() => {
    if (!location.state) {
      const savedData = sessionStorage.getItem("checkout_summary");
      if (savedData) setData(JSON.parse(savedData));
    } else {
      sessionStorage.removeItem("checkout_summary");
    }
  }, [location.state]);

  const handlePrint = () => window.print();

  if (!data || !data.route) {
    return (
      <div className="min-h-screen bg-ivory dark:bg-gray-900 flex items-center justify-center p-4 transition-colors duration-300">
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold text-forest-deep dark:text-gray-100 mb-3 transition-colors duration-300">
            {t("checkoutSummary", "notFoundTitle", language)}
          </h2>
          <p className="text-text-secondary dark:text-gray-400 mb-6 transition-colors duration-300">
            {t("checkoutSummary", "notFoundDesc", language)}
          </p>
          <button
            onClick={() => navigate("/")}
            className="bg-forest dark:bg-sand text-white dark:text-forest-deep px-6 py-3 rounded-xl font-bold hover:bg-forest-deep dark:hover:bg-sand-light transition flex items-center gap-2 mx-auto"
          >
            <FaHome className="w-4 h-4" />{" "}
            {t("checkoutSummary", "backHome", language)}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory dark:bg-gray-900 py-8 px-4 transition-colors duration-300">
      <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-3xl shadow-elevated overflow-hidden print:shadow-none print:rounded-none transition-colors duration-300">
        <div className="bg-forest-deep text-white p-8 text-center print:bg-white print:text-black print:border-b-2 print:border-black">
          <h1 className="font-heading text-3xl font-bold mb-2">
            {t("checkoutSummary", "title", language)}
          </h1>
          <p className="text-sand print:text-gray-600">
            {t("checkoutSummary", "subtitle", language)}
          </p>
        </div>

        <div className="p-8 space-y-6">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-admin-bg dark:bg-gray-700 p-4 rounded-xl transition-colors duration-300">
              <FaClock className="text-sand text-2xl mx-auto mb-2" />
              <p className="text-xs text-text-secondary dark:text-gray-400 uppercase transition-colors duration-300">
                {t("checkoutSummary", "checkin", language)}
              </p>
              <p className="font-bold text-forest-deep dark:text-gray-100 text-sm transition-colors duration-300">
                {data.startTime || "-"}
              </p>
            </div>
            <div className="bg-admin-bg dark:bg-gray-700 p-4 rounded-xl transition-colors duration-300">
              <FaClock className="text-sand text-2xl mx-auto mb-2" />
              <p className="text-xs text-text-secondary dark:text-gray-400 uppercase transition-colors duration-300">
                {t("checkoutSummary", "checkout", language)}
              </p>
              <p className="font-bold text-forest-deep dark:text-gray-100 text-sm transition-colors duration-300">
                {data.endTime || "-"}
              </p>
            </div>
            <div className="bg-status-success/10 p-4 rounded-xl border border-status-success/20">
              <FaMapMarkerAlt className="text-status-success text-2xl mx-auto mb-2" />
              <p className="text-xs text-status-success uppercase">
                {t("checkoutSummary", "totalDuration", language)}
              </p>
              <p className="font-bold text-status-success text-xl">
                {data.duration || 0} {t("checkoutSummary", "minutes", language)}
              </p>
            </div>
          </div>

          <div className="print:break-inside-avoid">
            <h3 className="font-heading text-xl font-bold text-forest-deep dark:text-gray-100 mb-3 flex items-center gap-2 transition-colors duration-300">
              <FaMapMarkerAlt className="text-sand" />{" "}
              {t("checkoutSummary", "routeMapTitle", language)}
            </h3>
            <VisitorTrackingMap scannedLocations={data.route || []} />
          </div>

          <div className="print:break-inside-avoid">
            <h3 className="font-heading text-xl font-bold text-forest-deep dark:text-gray-100 mb-3 transition-colors duration-300">
              {t("checkoutSummary", "locationHistory", language)}
            </h3>
            <div className="space-y-2">
              {data.route && data.route.length > 0 ? (
                data.route.map((loc, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center p-3 bg-admin-bg dark:bg-gray-700 rounded-lg border-l-4 border-sand transition-colors duration-300"
                  >
                    <span className="font-medium text-forest-deep dark:text-gray-100 transition-colors duration-300">
                      {loc.destination_name ||
                        loc.qr_code ||
                        `${t("checkoutSummary", "scanSpotPrefix", language)}${idx + 1}`}
                    </span>
                    <span className="text-sm text-text-secondary dark:text-gray-400 font-mono transition-colors duration-300">
                      {loc.time}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-text-secondary dark:text-gray-400 italic transition-colors duration-300">
                  {t("checkoutSummary", "noLocationData", language)}
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-4 pt-6 border-t border-softgray dark:border-gray-700 print:hidden transition-colors duration-300">
            <button
              onClick={handlePrint}
              className="flex-1 bg-forest-deep dark:bg-forest text-white py-3 rounded-xl font-bold hover:bg-forest dark:hover:bg-forest-deep transition flex items-center justify-center gap-2"
            >
              <FaPrint className="w-4 h-4" />{" "}
              {t("checkoutSummary", "printPdf", language)}
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem("checkout_summary");
                navigate("/");
              }}
              className="flex-1 bg-admin-bg dark:bg-gray-700 text-text-secondary dark:text-gray-300 py-3 rounded-xl font-bold hover:bg-admin-hover dark:hover:bg-gray-600 transition flex items-center justify-center gap-2"
            >
              <FaHome className="w-4 h-4" />{" "}
              {t("checkoutSummary", "backHome", language)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSummary;
