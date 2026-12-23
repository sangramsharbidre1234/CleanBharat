import { useState, useEffect, useMemo } from "react";
import { listCities } from "../api";
import { useApp } from "../context/AppContext";
import { MapPin, Search } from "lucide-react";

function formatName(key) {
  return key
    .replace(/_/g, " / ")
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function CityPickerModal() {
  const { city, setCity } = useApp();
  const [cities, setCities] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listCities()
      .then(setCities)
      .catch(() => setCities([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => cities.filter((c) => formatName(c).toLowerCase().includes(query.toLowerCase())),
    [cities, query]
  );

  if (city) return null;

  return (
    <div className="fixed inset-0 bg-ink/80 backdrop-blur-sm z-[2000] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[80vh] flex flex-col">
        <div className="p-6 border-b border-gray-100">
          <h2 className="font-display font-bold text-3xl text-ink">Welcome to CleanBharat</h2>
          <p className="text-gray-600 mt-1 text-sm">
            Pick your city to see local pollution facts, report issues, and track municipal action near you.
          </p>
          <div className="relative mt-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your city..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber text-sm"
            />
          </div>
        </div>
        <div className="overflow-y-auto flex-1 p-3">
          {loading && <p className="text-center text-gray-400 py-8 text-sm">Loading cities...</p>}
          {!loading && filtered.length === 0 && (
            <p className="text-center text-gray-400 py-8 text-sm">No matching city found.</p>
          )}
          <div className="grid grid-cols-1 gap-1">
            {filtered.map((c) => (
              <button
                key={c}
                onClick={() => setCity(c)}
                className="flex items-center gap-2 text-left px-4 py-3 rounded-lg hover:bg-amber/10 transition text-ink font-medium"
              >
                <MapPin size={16} className="text-amber shrink-0" />
                {formatName(c)}
              </button>
            ))}
          </div>
        </div>
        <div className="p-4 border-t border-gray-100 text-xs text-gray-400 text-center">
          Not on the list? Pick the nearest major city — you can change this anytime.
        </div>
      </div>
    </div>
  );
}

export { formatName };
