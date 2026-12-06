import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
} from "react-leaflet";
import { Icon } from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete Icon.Default.prototype._getIconUrl;
Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const VisitorTrackingMap = ({ scannedLocations }) => {
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [center, setCenter] = useState([-4.761, 122.4565]);

  useEffect(() => {
    const coords = scannedLocations.map((scan) => ({
      lat: scan.latitude || -4.761,
      lng: scan.longitude || 122.4565,
      name: scan.destination_name || "Lokasi Tidak Dikenal",
      time: scan.time,
    }));

    setRouteCoordinates(coords);

    // Pusatkan peta ke lokasi terakhir yang di-scan
    if (coords.length > 0) {
      setCenter([coords[coords.length - 1].lat, coords[coords.length - 1].lng]);
    }
  }, [scannedLocations]);

  return (
    <div className="w-full h-[400px] rounded-2xl overflow-hidden shadow-soft border-2 border-forest/20 relative z-0 bg-admin-bg">
      <MapContainer
        center={center}
        zoom={15}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Gambar Garis Alur Perjalanan */}
        {routeCoordinates.length > 1 && (
          <Polyline
            pathOptions={{ color: "#183D32", weight: 4, dashArray: "8, 8" }} // Warna forest
            positions={routeCoordinates.map((c) => [c.lat, c.lng])}
          />
        )}

        {/* Marker untuk setiap titik yang di-scan */}
        {routeCoordinates.map((loc, index) => {
          const isLast = index === routeCoordinates.length - 1;

          return (
            <Marker
              key={`${loc.lat}-${loc.lng}-${index}`}
              position={[loc.lat, loc.lng]}
            >
              <Popup>
                <div className="text-center min-w-[150px]">
                  <p className="font-bold text-forest-deep text-sm mb-1">
                    {loc.name}
                  </p>
                  <p className="text-xs text-text-secondary mb-2">{loc.time}</p>
                  {isLast && (
                    <span className="inline-block bg-status-success/10 text-status-success text-[10px] font-semibold px-2 py-1 rounded-full border border-status-success/20">
                      📍 Posisi Anda Sekarang
                    </span>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default VisitorTrackingMap;
