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

/* ============================================================
   FIX MARKER: Gunakan L.divIcon (HTML+CSS) agar kebal bug encoding
============================================================ */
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

const LAYERS = [
  { id: "all", label: "Semua", icon: Layers },
  { id: "dest", label: "Destinasi", icon: MapPin },
  { id: "facilities", label: "Fasilitas", icon: Toilet },
];

// Konfigurasi tampilan berdasarkan tipe fasilitas dari database
const FACILITY_CONFIG = {
  toilet: { color: "#5282A8", label: "Toilet", icon: Toilet },
  parking: { color: "#183D32", label: "Area Parkir", icon: Car },
  health: { color: "#C75B55", label: "Pos P3K", icon: Heart },
  food: { color: "#B99A6B", label: "Kuliner", icon: Coffee },
  prayer: { color: "#78917A", label: "Musholla", icon: MapPin },
  other: { color: "#727A73", label: "Lainnya", icon: MapPin },
};

const AdminMap = () => {
  const [activeLayer, setActiveLayer] = useState("all");

  // State untuk data real dari database
  const [destinations, setDestinations] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMapData = async () => {
      setIsLoading(true);
      try {
        // 1. Fetch Destinasi (hanya yang punya koordinat)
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

        // 2. Fetch Fasilitas (hanya yang aktif dan punya koordinat)
        const facRes = await adminAPI.getFacilities();
        const validFacs = facRes.data
          .filter((f) => f.latitude && f.longitude && f.status === "active")
          .map((f) => {
            const config = FACILITY_CONFIG[f.type] || FACILITY_CONFIG.other;
            return {
              id: `f${f.id}`,
              name: f.name,
              lat: parseFloat(f.latitude),
              lng: parseFloat(f.longitude),
              type: f.type,
              color: config.color,
              label: config.label,
              icon: config.icon,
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
  }, []);

  const showDest = activeLayer === "all" || activeLayer === "dest";
  const showFac = activeLayer === "all" || activeLayer === "facilities";

  return (
    <div className="flex flex-col h-[calc(100vh-128px)]">
      {/* ✅ BREADCRUMB via PageHeader */}
      <PageHeader
        title="Peta Sebaran Kawasan"
        description="Visualisasi lokasi destinasi dan fasilitas umum untuk perencanaan tata ruang."
        breadcrumb={[{ label: "Monitoring" }, { label: "Peta Sebaran" }]}
      />

      {/* Toolbar Filter Layer */}
      <div className="inline-flex bg-white p-1 rounded-lg border border-admin-border mb-4 w-fit">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          const active = activeLayer === layer.id;
          return (
            <button
              key={layer.id}
              onClick={() => setActiveLayer(layer.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                active
                  ? "bg-forest text-white shadow-soft"
                  : "text-text-secondary hover:bg-admin-hover"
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
        className="flex-1 bg-white rounded-xl border border-admin-border overflow-hidden relative z-0 min-h-[420px]"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-full">
            <Loader2 className="w-8 h-8 text-forest animate-spin mb-3" />
            <span className="text-sm text-text-secondary">
              Memuat data peta...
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

            {/* Marker Destinasi (Data Real) */}
            {showDest &&
              destinations.map((d) => (
                <Marker
                  key={d.id}
                  position={[d.lat, d.lng]}
                  icon={makeMarkerIcon("#183D32")}
                >
                  <Popup>
                    <div className="text-center min-w-[140px]">
                      <p className="font-semibold text-sm text-text-primary">
                        {d.name}
                      </p>
                      <p className="text-xs text-text-secondary">
                        Destinasi Gua
                      </p>
                    </div>
                  </Popup>
                </Marker>
              ))}

            {/* Marker Fasilitas (Data Real) */}
            {showFac &&
              facilities.map((f) => (
                <Marker
                  key={f.id}
                  position={[f.lat, f.lng]}
                  icon={makeMarkerIcon(f.color)}
                >
                  <Popup>
                    <div className="text-center min-w-[140px]">
                      <p className="font-semibold text-sm text-text-primary">
                        {f.name}
                      </p>
                      <p className="text-xs text-text-secondary">{f.label}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}
          </MapContainer>
        )}

        {/* Legend Overlay (Hanya muncul jika tidak loading) */}
        {!isLoading && (
          <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur p-3 rounded-lg shadow-soft border border-admin-border z-[1000]">
            <h4 className="text-xs font-semibold text-text-primary mb-2 flex items-center gap-2">
              <MapIcon className="w-3.5 h-3.5" /> Legenda
            </h4>
            <div className="space-y-1.5 text-[11px] text-text-secondary">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#183D32] ring-2 ring-white shadow"></span>{" "}
                Destinasi Gua
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#5282A8] ring-2 ring-white shadow"></span>{" "}
                Toilet
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#183D32] ring-2 ring-white shadow"></span>{" "}
                Area Parkir
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#C75B55] ring-2 ring-white shadow"></span>{" "}
                Pos P3K
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#B99A6B] ring-2 ring-white shadow"></span>{" "}
                Kuliner
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default AdminMap;
