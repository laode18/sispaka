import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { motion } from "framer-motion";
import {
  Map as MapIcon,
  Layers,
  Toilet,
  Car,
  Heart,
  Coffee,
  MapPin,
  Loader2,
} from "lucide-react";
import "leaflet/dist/leaflet.css";

import PageHeader from "../../components/admin/PageHeader";
import { adminAPI } from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const makeMarkerIcon = (color) =>
  L.divIcon({
    className: "sispata-marker",
    html: `
      <div style="
        background-color:${color};
        width:22px;
        height:22px;
        border-radius:50%;
        border:3px solid #FFFFFF;
        box-shadow:0 0 0 1px rgba(0,0,0,0.25), 0 2px 6px rgba(0,0,0,0.35);
      "></div>
    `,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -12],
  });

const AdminMap = () => {
  const { language } = useAppSettings();
  const [activeLayer, setActiveLayer] = useState("all");

  const [destinations, setDestinations] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMapData = async () => {
      setIsLoading(true);
      try {
        const destRes = await adminAPI.getDestinations();
        const validDests = destRes.data
          .filter((d) => d.latitude && d.longitude)
          .map((d) => ({
            id: `d${d.id}`,
            name: d.name,
            lat: parseFloat(d.latitude),
            lng: parseFloat(d.longitude),
            type: "dest",
          }));
        setDestinations(validDests);

        const facRes = await adminAPI.getFacilities();
        const validFacs = facRes.data
          .filter((f) => f.latitude && f.longitude && f.status === "active")
          .map((f) => {
            return {
              id: `f${f.id}`,
              name: f.name,
              lat: parseFloat(f.latitude),
              lng: parseFloat(f.longitude),
              type: f.type,
              color:
                f.type === "toilet"
                  ? "#5282A8"
                  : f.type === "parking"
                    ? "#183D32"
                    : f.type === "health"
                      ? "#C75B55"
                      : f.type === "food"
                        ? "#B99A6B"
                        : f.type === "prayer"
                          ? "#78917A"
                          : "#727A73",
              label: t(`adminMap.${f.type}`, language) || f.type,
              icon:
                f.type === "toilet"
                  ? Toilet
                  : f.type === "parking"
                    ? Car
                    : f.type === "health"
                      ? Heart
                      : f.type === "food"
                        ? Coffee
                        : MapPin,
            };
          });
        setFacilities(validFacs);
      } catch (error) {
        console.error("Gagal memuat data peta:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMapData();
  }, [language]);

  const showDest = activeLayer === "all" || activeLayer === "dest";
  const showFac = activeLayer === "all" || activeLayer === "facilities";

  const LAYERS = [
    { id: "all", label: t("adminMap", "allLayers", language), icon: Layers },
    { id: "dest", label: t("adminMap", "destLayer", language), icon: MapPin },
    {
      id: "facilities",
      label: t("adminMap", "facLayer", language),
      icon: Toilet,
    },
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-128px)]">
      <PageHeader
        title={t("adminMap", "title", language)}
        description={t("adminMap", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupMonitoring", language) },
          { label: t("adminMap", "title", language) },
        ]}
      />

      {/* Toolbar Filter Layer */}
      <div className="inline-flex bg-white dark:bg-gray-800 p-1 rounded-lg border border-admin-border dark:border-gray-700 mb-4 w-fit transition-colors duration-300">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          const active = activeLayer === layer.id;
          return (
            <button
              key={layer.id}
              onClick={() => setActiveLayer(layer.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-300 ${
                active
                  ? "bg-forest dark:bg-sand text-white dark:text-forest-deep shadow-soft"
                  : "text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700"
              }`}
            >
              <Icon className="w-4 h-4" /> {layer.label}
            </button>
          );
        })}
      </div>

      {/* Map Container */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 overflow-hidden relative z-0 min-h-[420px] transition-colors duration-300"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-full">
            <Loader2 className="w-8 h-8 text-forest dark:text-sand animate-spin mb-3 transition-colors duration-300" />
            <span className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
              {t("adminMap", "loadingMap", language)}
            </span>
          </div>
        ) : (
          <MapContainer
            center={[-4.7612, 122.4567]}
            zoom={16}
            scrollWheelZoom={true}
            className="w-full h-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {showDest &&
              destinations.map((d) => (
                <Marker
                  key={d.id}
                  position={[d.lat, d.lng]}
                  icon={makeMarkerIcon("#183D32")}
                >
                  <Popup>
                    <div className="text-center min-w-[140px]">
                      <p className="font-semibold text-sm text-text-primary dark:text-gray-100 transition-colors duration-300">
                        {d.name}
                      </p>
                      <p className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                        {t("adminMap", "destType", language)}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              ))}

            {showFac &&
              facilities.map((f) => (
                <Marker
                  key={f.id}
                  position={[f.lat, f.lng]}
                  icon={makeMarkerIcon(f.color)}
                >
                  <Popup>
                    <div className="text-center min-w-[140px]">
                      <p className="font-semibold text-sm text-text-primary dark:text-gray-100 transition-colors duration-300">
                        {f.name}
                      </p>
                      <p className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                        {f.label}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              ))}
          </MapContainer>
        )}

        {/* Legend Overlay */}
        {!isLoading && (
          <div className="absolute bottom-4 left-4 bg-white/95 dark:bg-gray-800/95 backdrop-blur p-3 rounded-lg shadow-soft border border-admin-border dark:border-gray-700 z-[1000] transition-colors duration-300">
            <h4 className="text-xs font-semibold text-text-primary dark:text-gray-100 mb-2 flex items-center gap-2 transition-colors duration-300">
              <MapIcon className="w-3.5 h-3.5" />{" "}
              {t("adminMap", "legendTitle", language)}
            </h4>
            <div className="space-y-1.5 text-[11px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#183D32] ring-2 ring-white dark:ring-gray-800 shadow"></span>{" "}
                {t("adminMap", "destLayer", language)}
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#5282A8] ring-2 ring-white dark:ring-gray-800 shadow"></span>{" "}
                {t("adminMap", "toilet", language)}
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#183D32] ring-2 ring-white dark:ring-gray-800 shadow"></span>{" "}
                {t("adminMap", "parking", language)}
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#C75B55] ring-2 ring-white dark:ring-gray-800 shadow"></span>{" "}
                {t("adminMap", "health", language)}
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#B99A6B] ring-2 ring-white dark:ring-gray-800 shadow"></span>{" "}
                {t("adminMap", "food", language)}
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default AdminMap;
