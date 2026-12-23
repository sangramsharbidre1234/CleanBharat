import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

const STATUS_COLORS = {
  new: "#10233D",
  in_progress: "#F2A900",
  escalated: "#D7263D",
  resolved: "#1B8A5A",
  requested: "#10233D",
  planned: "#F2A900",
  approved: "#1B8A5A",
};

function makeIcon(color) {
  return L.divIcon({
    className: "",
    html: `<div style="background:${color};width:20px;height:20px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 20],
  });
}

const DEFAULT_CENTER = [20.5937, 78.9629];

export default function MapView({ markers = [], center, zoom = 12, onMarkerClick }) {
  const mapCenter = center || (markers.length ? [markers[0].lat, markers[0].lng] : DEFAULT_CENTER);
  const mapZoom = markers.length ? zoom : 5;

  return (
    <div className="w-full h-full rounded-lg overflow-hidden border border-gray-300">
      <MapContainer center={mapCenter} zoom={mapZoom} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {markers.map((m, i) => (
          <Marker
            key={m.id ?? i}
            position={[m.lat, m.lng]}
            icon={makeIcon(STATUS_COLORS[m.status] || "#10233D")}
            eventHandlers={onMarkerClick ? { click: () => onMarkerClick(m) } : undefined}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-semibold">{m.title}</div>
                {m.subtitle && <div className="text-gray-600">{m.subtitle}</div>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
