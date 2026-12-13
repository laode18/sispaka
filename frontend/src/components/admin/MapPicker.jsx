import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { MapPin, Crosshair, Loader2 } from "lucide-react";
import "leaflet/dist/leaflet.css";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const pickIcon = L.divIcon({
  className: "sispata-picker-marker",
  html: `
    <div style="position:relative; width:36px; height:36px; display:flex; align-items:center; justify-content:center;">
      <div style="width:16px; height:16px; background-color:#C75B55; border:3px solid #FFFFFF; border-radius:50%; box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>
      <div style="position:absolute; top:0; left:50%; transform:translateX(-50%); width:2px; height:36px; background:rgba(199,91,85,0.5); z-index:-1;"></div>
    </div>
  `,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function InvalidateSizeFix() {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 200);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
}

const MapPicker = ({
  latitude,
  longitude,
  onChange,
  height = "320px",
  defaultCenter = [-4.7612, 122.4567],
  defaultZoom = 16,
}) => {
  const { language } = useAppSettings();
  const [localCoords, setLocalCoords] = useState({
    lat: latitude ? parseFloat(latitude) : null,
    lng: longitude ? parseFloat(longitude) : null,
  });

  useEffect(() => {
    setLocalCoords({
      lat: latitude ? parseFloat(latitude) : null,
      lng: longitude ? parseFloat(longitude) : null,
    });
  }, [latitude, longitude]);

  const handlePick = (lat, lng) => {
    const rounded = {
      lat: parseFloat(lat.toFixed(6)),
      lng: parseFloat(lng.toFixed(6)),
    };
    setLocalCoords(rounded);
    onChange(rounded.lat, rounded.lng);
  };

  const center =
    localCoords.lat && localCoords.lng
      ? [localCoords.lat, localCoords.lng]
      : defaultCenter;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-text-secondary dark:text-gray-400 flex items-center gap-2 transition-colors duration-300">
          <Crosshair className="w-3.5 h-3.5 text-forest dark:text-sand" />
          <span>
            <span className="font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
              {t("mapPicker", "clickMap", language)}
            </span>{" "}
            {t("mapPicker", "toSetPoint", language)}
          </span>
        </p>
        {localCoords.lat && (
          <button
            type="button"
            onClick={() => {
              setLocalCoords({ lat: null, lng: null });
              onChange("", "");
            }}
            className="text-xs font-semibold text-status-danger hover:underline"
          >
            {t("mapPicker", "reset", language)}
          </button>
        )}
      </div>

      <div
        className="relative rounded-xl overflow-hidden border-2 border-admin-border dark:border-gray-700 focus-within:border-forest dark:focus-within:border-sand transition-colors duration-300"
        style={{ height }}
      >
        <MapContainer
          center={center}
          zoom={localCoords.lat ? defaultZoom + 1 : defaultZoom}
          scrollWheelZoom={true}
          className="w-full h-full z-0"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={handlePick} />
          <InvalidateSizeFix />
          {localCoords.lat && localCoords.lng && (
            <Marker
              position={[localCoords.lat, localCoords.lng]}
              icon={pickIcon}
            />
          )}
        </MapContainer>

        {!localCoords.lat && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="bg-forest-deep/80 backdrop-blur-sm text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-sand" />
              {t("mapPicker", "clickAnywhere", language)}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-admin-bg dark:bg-gray-800 rounded-lg p-3 border border-admin-border dark:border-gray-700 transition-colors duration-300">
          <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
            Latitude
          </p>
          <p
            className={`text-sm font-mono font-semibold transition-colors duration-300 ${localCoords.lat ? "text-text-primary dark:text-gray-100" : "text-text-secondary/50 dark:text-gray-500"}`}
          >
            {localCoords.lat ?? t("mapPicker", "notSelected", language)}
          </p>
        </div>
        <div className="bg-admin-bg dark:bg-gray-800 rounded-lg p-3 border border-admin-border dark:border-gray-700 transition-colors duration-300">
          <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
            Longitude
          </p>
          <p
            className={`text-sm font-mono font-semibold transition-colors duration-300 ${localCoords.lng ? "text-text-primary dark:text-gray-100" : "text-text-secondary/50 dark:text-gray-500"}`}
          >
            {localCoords.lng ?? t("mapPicker", "notSelected", language)}
          </p>
        </div>
      </div>

      {localCoords.lat && localCoords.lng ? (
        <div className="flex items-center gap-2 text-xs font-medium text-status-success">
          <MapPin className="w-3.5 h-3.5" />
          {t("mapPicker", "selectedLoc", language)} {localCoords.lat.toFixed(5)}
          , {localCoords.lng.toFixed(5)}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs font-medium text-status-warning">
          <Loader2 className="w-3.5 h-3.5" />
          {t("mapPicker", "pickToContinue", language)}
        </div>
      )}
    </div>
  );
};

export default MapPicker;
