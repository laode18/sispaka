import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { Icon, divIcon } from "leaflet";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  MapPin,
  Clock,
  ArrowRight,
  Search,
  Wrench,
  Eye,
  EyeOff,
} from "lucide-react";
import { visitorAPI } from "../services/api";
import { getFullImageUrl } from "../utils/helpers";
import "leaflet/dist/leaflet.css";

import { useAppSettings } from "../context/AppSettingsContext";
import { t } from "../locales/translations";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete Icon.Default.prototype._getIconUrl;
Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const MapController = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom, { duration: 1.5 });
    }
  }, [center, zoom, map]);
  return null;
};

const facilityIcon = divIcon({
  html: `<div style="background-color:#3B82F6; width:28px; height:28px; border-radius:50%; border:2px solid #FFFFFF; box-shadow:0 2px 4px rgba(0,0,0,0.3); display:flex; align-items:center; justify-content:center;">
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
  </div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
  className: "facility-marker",
});

const TourismMap = () => {
  const [destinations, setDestinations] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCenter, setSelectedCenter] = useState(null);
  const [selectedZoom, setSelectedZoom] = useState(13);
  const [showFacilities, setShowFacilities] = useState(true);

  const { language } = useAppSettings();
  const defaultCenter = [-4.7612, 122.4567];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [destRes, facRes] = await Promise.all([
          visitorAPI.getDestinations(),
          visitorAPI.getFacilities(),
        ]);
        setDestinations(destRes.data.filter((d) => d.latitude && d.longitude));
        setFacilities(facRes.data.filter((f) => f.latitude && f.longitude));
      } catch (error) {
        console.error("Gagal memuat data peta:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSelectLocation = (dest) => {
    setSelectedCenter([parseFloat(dest.latitude), parseFloat(dest.longitude)]);
    setSelectedZoom(16);
  };

  const filteredDestinations = destinations.filter((dest) =>
    dest.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col md:flex-row bg-ivory dark:bg-gray-900 overflow-hidden transition-colors duration-300">
      {/* 1. SIDEBAR DAFTAR LOKASI */}
      <div className="w-full md:w-96 bg-white dark:bg-gray-800 shadow-soft z-10 flex flex-col h-[40vh] md:h-full border-r border-softgray dark:border-gray-700 transition-colors duration-300">
        <div className="p-6 border-b border-softgray dark:border-gray-700 bg-forest-deep text-white flex-shrink-0 transition-colors duration-300">
          <h1 className="font-heading text-xl font-bold mb-1 flex items-center gap-2">
            <MapPin className="text-sand w-5 h-5" />{" "}
            {t("tourismMap", "title", language)}
          </h1>
          <p className="text-xs text-gray-300 mb-4">
            {t("tourismMap", "subtitle", language)}
          </p>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder={t("tourismMap", "searchPlaceholder", language)}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-sand text-sm transition-all"
            />
          </div>

          <button
            onClick={() => setShowFacilities(!showFacilities)}
            className="mt-4 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors border border-white/20"
          >
            {showFacilities ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            {showFacilities
              ? t("tourismMap", "hideFacilities", language)
              : t("tourismMap", "showFacilities", language)}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-ivory dark:bg-gray-900 transition-colors duration-300">
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-sand"></div>
            </div>
          ) : filteredDestinations.length === 0 ? (
            <p className="text-center text-text-secondary dark:text-gray-400 text-sm italic py-10 transition-colors duration-300">
              {t("tourismMap", "noLocations", language)}
            </p>
          ) : (
            filteredDestinations.map((dest) => (
              <motion.div
                key={dest.id}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSelectLocation(dest)}
                className={`p-4 rounded-xl border cursor-pointer transition-all duration-300 ${
                  selectedCenter &&
                  selectedCenter[0] === parseFloat(dest.latitude)
                    ? "bg-white dark:bg-gray-800 border-sand shadow-soft"
                    : "bg-white dark:bg-gray-800 border-softgray dark:border-gray-700 hover:border-sage hover:shadow-soft"
                }`}
              >
                <div className="flex gap-3">
                  <img
                    src={getFullImageUrl(dest.image_url)}
                    alt={dest.name}
                    className="w-16 h-16 rounded-lg object-cover flex-shrink-0 shadow-sm"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm truncate mb-1 transition-colors duration-300">
                      {dest.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary dark:text-gray-400 transition-colors duration-300">
                      <Clock className="w-3.5 h-3.5 text-sand" />
                      <span>
                        {dest.estimated_duration}{" "}
                        {t("tourismMap", "minutes", language)}
                      </span>
                    </div>
                    <Link
                      to={`/destinations/${dest.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-forest dark:text-sand hover:text-sand dark:hover:text-forest-deep transition-colors group w-fit"
                    >
                      {t("tourismMap", "viewDetail", language)}{" "}
                      <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* 2. AREA PETA */}
      <div className="flex-1 relative h-[60vh] md:h-full z-0 bg-admin-bg dark:bg-gray-900 transition-colors duration-300">
        <MapContainer
          center={defaultCenter}
          zoom={13}
          scrollWheelZoom={true}
          className="w-full h-full rounded-none md:rounded-l-2xl overflow-hidden"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapController center={selectedCenter} zoom={selectedZoom} />

          {destinations.map((dest) => (
            <Marker
              key={dest.id}
              position={[parseFloat(dest.latitude), parseFloat(dest.longitude)]}
            >
              <Popup closeButton={true} className="custom-leaflet-popup">
                <div className="text-center min-w-[160px] p-1">
                  <img
                    src={getFullImageUrl(dest.image_url)}
                    alt={dest.name}
                    className="w-full h-28 object-cover rounded-lg mb-3 shadow-sm"
                  />
                  <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm mb-1 transition-colors duration-300">
                    {dest.name}
                  </h3>
                  <div className="flex items-center justify-center gap-1.5 text-xs text-text-secondary dark:text-gray-400 mb-3 transition-colors duration-300">
                    <Clock className="w-3 h-3 text-sand" />
                    <span>
                      {dest.estimated_duration}{" "}
                      {t("tourismMap", "minutes", language)}
                    </span>
                  </div>
                  <Link
                    to={`/destinations/${dest.id}`}
                    className="block w-full bg-forest-deep dark:bg-sand text-white dark:text-forest-deep text-xs font-medium py-2 rounded-lg hover:bg-forest dark:hover:bg-sand-light transition-colors duration-300"
                  >
                    {t("tourismMap", "viewDetail", language)}
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}

          {showFacilities &&
            facilities.map((fac) => (
              <Marker
                key={fac.id}
                position={[parseFloat(fac.latitude), parseFloat(fac.longitude)]}
                icon={facilityIcon}
              >
                <Popup closeButton={true}>
                  <div className="text-center min-w-[180px] p-1">
                    <div className="flex items-center justify-center gap-2 mb-2 text-blue-600 dark:text-blue-400">
                      <Wrench className="w-4 h-4" />
                      <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm transition-colors duration-300">
                        {fac.name}
                      </h3>
                    </div>
                    <p className="text-xs text-text-secondary dark:text-gray-400 mb-1 capitalize transition-colors duration-300">
                      {fac.type.replace("_", " ")}
                    </p>
                    <p className="text-xs text-text-secondary dark:text-gray-400 italic mb-2 transition-colors duration-300">
                      {fac.location_description ||
                        t("tourismMap", "facilityDefaultLoc", language)}
                    </p>
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${fac.status === "active" ? "bg-status-success/10 text-status-success" : "bg-status-danger/10 text-status-danger"}`}
                    >
                      {fac.status === "active"
                        ? t("tourismMap", "statusActive", language)
                        : t("tourismMap", "statusMaintenance", language)}
                    </span>
                  </div>
                </Popup>
              </Marker>
            ))}
        </MapContainer>

        {/* Legend / Info Box di Peta */}
        <div className="absolute bottom-6 left-6 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md p-4 rounded-xl shadow-soft border border-softgray dark:border-gray-700 z-[1000] hidden md:block transition-colors duration-300">
          <h4 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm mb-3 transition-colors duration-300">
            {t("tourismMap", "legendTitle", language)}
          </h4>
          <div className="flex items-center gap-2.5 text-xs text-text-secondary dark:text-gray-400 mb-2 transition-colors duration-300">
            <div className="w-3 h-3 rounded-full bg-forest shadow-sm"></div>
            {t("tourismMap", "legendDest", language)}
          </div>
          <div className="flex items-center gap-2.5 text-xs text-text-secondary dark:text-gray-400 mb-2 transition-colors duration-300">
            <div className="w-3 h-3 rounded-full bg-blue-500 shadow-sm border border-white"></div>
            {t("tourismMap", "legendFacility", language)}
          </div>
          <div className="flex items-center gap-2.5 text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
            <div className="w-3 h-3 rounded-full bg-sand ring-2 ring-sand/30 shadow-sm"></div>
            {t("tourismMap", "legendSelected", language)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourismMap;
