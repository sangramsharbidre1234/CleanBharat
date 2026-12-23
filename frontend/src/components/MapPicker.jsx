import { useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import L from "leaflet";
import { LocateFixed } from "lucide-react";

const pinIcon = L.divIcon({
  className: "",
  html: `<div style="background:#F2A900;width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid #10233D;box-shadow:0 2px 5px rgba(0,0,0,0.3)"></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function RecenterButton({ onLocate }) {
  const map = useMap();
  const handle = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude, longitude } = pos.coords;
      map.setView([latitude, longitude], 16);
      onLocate(latitude, longitude);
    });
  };
  return (
    <button
      type="button"
      onClick={handle}
      className="absolute bottom-3 right-3 z-[1000] bg-white shadow-md rounded-full p-2 border border-gray-200 hover:bg-gray-50"
      title="Use my current location"
    >
      <LocateFixed size={18} className="text-ink" />
    </button>
  );
}

// India-center default so the map is useful even before geolocation resolves
const DEFAULT_CENTER = [20.5937, 78.9629];

export default function MapPicker({ lat, lng, onChange, defaultCenter = DEFAULT_CENTER, defaultZoom = 5 }) {
  const [position, setPosition] = useState(lat && lng ? [lat, lng] : null);

  const handlePick = useCallback((la, ln) => {
    setPosition([la, ln]);
    onChange(la, ln);
  }, [onChange]);

  return (
    <div className="relative w-full h-64 rounded-lg overflow-hidden border border-gray-300">
      <MapContainer
        center={position || defaultCenter}
        zoom={position ? 16 : defaultZoom}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={handlePick} />
        {position && <Marker position={position} icon={pinIcon} />}
        <RecenterButton onLocate={handlePick} />
      </MapContainer>
      {!position && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-[1000] bg-ink text-white text-xs px-3 py-1.5 rounded-full font-medium shadow">
          Tap the map to mark the location
        </div>
      )}
    </div>
  );
}
