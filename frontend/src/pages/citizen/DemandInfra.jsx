import { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import { createInfraDemand, listInfraDemands, upvoteInfraDemand } from "../../api";
import MapPicker from "../../components/MapPicker";
import StatusBadge from "../../components/StatusBadge";
import { Trash, Bath, ThumbsUp, Plus, X } from "lucide-react";

export default function DemandInfra() {
  const { city, reporterName, setReporterName } = useApp();
  const [demands, setDemands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [kind, setKind] = useState("bin");
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [name, setName] = useState(reporterName);
  const [submitting, setSubmitting] = useState(false);

  const load = () => listInfraDemands({ city }).then((d) => { setDemands(d); setLoading(false); });
  useEffect(() => { load(); }, [city]);

  const handleUpvote = async (id) => {
    const voter = reporterName || prompt("Enter your name to upvote:");
    if (!voter) return;
    try {
      await upvoteInfraDemand(id, voter);
      load();
    } catch (e) {
      alert(e?.response?.data?.detail || "Could not upvote.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!coords.lat || !name.trim()) return;
    setSubmitting(true);
    const fd = new FormData();
    fd.append("kind", kind);
    fd.append("city", city);
    fd.append("lat", coords.lat);
    fd.append("lng", coords.lng);
    fd.append("address", address);
    fd.append("description", description);
    fd.append("requester_name", name);
    await createInfraDemand(fd);
    setReporterName(name);
    setShowForm(false);
    setCoords({ lat: null, lng: null });
    setAddress(""); setDescription("");
    setSubmitting(false);
    load();
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="font-display font-bold text-3xl text-ink mb-1">Demand Bins & Toilets</h1>
      <p className="text-gray-500 text-sm mb-4">
        The Swachh Bharat Mission guideline calls for 1 public toilet per 7km — many areas fall far short. Flag a gap, and upvote ones others have already raised.
      </p>

      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 bg-amber text-ink font-bold py-3 rounded-lg mb-6 hover:bg-amber-dark transition"
        >
          <Plus size={18} /> Demand New Infrastructure
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-4 mb-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-display font-bold text-xl text-ink">New Demand</h2>
            <button type="button" onClick={() => setShowForm(false)}><X size={18} className="text-gray-400" /></button>
          </div>
          <div className="flex gap-2">
            {["bin", "toilet", "other"].map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => setKind(k)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize border ${kind === k ? "bg-ink text-white border-ink" : "border-gray-300 text-gray-600"}`}
              >
                {k}
              </button>
            ))}
          </div>
          <MapPicker lat={coords.lat} lng={coords.lng} onChange={(lat, lng) => setCoords({ lat, lng })} />
          <input
            value={address} onChange={(e) => setAddress(e.target.value)}
            placeholder="Landmark / address"
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber"
          />
          <textarea
            value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="Why is this needed here?" rows={2}
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber"
          />
          <input
            value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber"
          />
          <button
            type="submit" disabled={!coords.lat || !name.trim() || submitting}
            className="w-full bg-ink disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold py-2.5 rounded-lg"
          >
            {submitting ? "Submitting..." : "Submit Demand"}
          </button>
        </form>
      )}

      {loading && <p className="text-center text-gray-400 py-8">Loading...</p>}
      <div className="space-y-3">
        {demands.map((d) => (
          <div key={d.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-start gap-3">
            <div className="mt-0.5">
              {d.kind === "bin" ? <Trash size={20} className="text-ink" /> : <Bath size={20} className="text-ink" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-ink capitalize">{d.kind}</p>
                <StatusBadge status={d.status} />
              </div>
              {d.address && <p className="text-sm text-gray-500">{d.address}</p>}
              {d.description && <p className="text-sm text-gray-700 mt-1">{d.description}</p>}
            </div>
            <button
              onClick={() => handleUpvote(d.id)}
              className="flex flex-col items-center gap-0.5 bg-gray-50 hover:bg-amber/20 rounded-lg px-3 py-2 text-ink font-bold"
            >
              <ThumbsUp size={14} />
              <span className="text-xs">{d.upvotes}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
