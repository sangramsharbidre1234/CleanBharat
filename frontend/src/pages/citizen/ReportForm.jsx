import { useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { createReport } from "../../api";
import MapPicker from "../../components/MapPicker";
import { Camera, CheckCircle2, PawPrint, X } from "lucide-react";

const COPY = {
  pickup: {
    title: "Report for Pickup",
    subtitle: "Photograph the garbage that needs collecting. GHMC-style pickup requests auto-escalate after 48 hours if unresolved.",
    descPlaceholder: "e.g. Overflowing bin at the corner of 5th cross, uncollected for 3 days",
    sla: "48-hour",
  },
  littering: {
    title: "Report Littering",
    subtitle: "Photo evidence of someone littering or illegal dumping. Eligible for spot-fine action under SWM Rules 2026. Auto-escalates after 24 hours.",
    descPlaceholder: "e.g. Shopkeeper dumping waste directly onto the street outside their store",
    sla: "24-hour",
  },
};

function PhotoField({ label, file, onChange, required }) {
  const inputRef = useRef();
  const preview = file ? URL.createObjectURL(file) : null;
  return (
    <div>
      <label className="block text-sm font-medium text-ink mb-1.5">
        {label} {required && <span className="text-alert">*</span>}
      </label>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => onChange(e.target.files?.[0] || null)}
      />
      {!preview ? (
        <button
          type="button"
          onClick={() => inputRef.current.click()}
          className="w-full flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg py-8 text-gray-400 hover:border-amber hover:text-amber-dark transition"
        >
          <Camera size={28} />
          <span className="text-sm font-medium">Tap to take or upload a photo</span>
        </button>
      ) : (
        <div className="relative">
          <img src={preview} alt="preview" className="w-full h-48 object-cover rounded-lg" />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute top-2 right-2 bg-ink/80 text-white rounded-full p-1.5 hover:bg-alert"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

export default function ReportForm() {
  const { type } = useParams(); // "pickup" | "littering"
  const copy = COPY[type] || COPY.pickup;
  const navigate = useNavigate();
  const { city, reporterName, setReporterName } = useApp();

  const [photo, setPhoto] = useState(null);
  const [animalPhoto, setAnimalPhoto] = useState(null);
  const [showAnimalField, setShowAnimalField] = useState(false);
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [name, setName] = useState(reporterName);
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);

  const canSubmit = photo && coords.lat && description.trim() && name.trim() && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("type", type);
      fd.append("city", city);
      fd.append("lat", coords.lat);
      fd.append("lng", coords.lng);
      fd.append("address", address);
      fd.append("description", description);
      fd.append("reporter_name", name);
      if (phone) fd.append("reporter_phone", phone);
      fd.append("photo", photo);
      if (animalPhoto) fd.append("animal_impact_photo", animalPhoto);

      const report = await createReport(fd);
      setReporterName(name);
      setDone(report);
    } catch (err) {
      setError(err?.response?.data?.detail || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <CheckCircle2 size={56} className="text-success mx-auto mb-4" />
        <h1 className="font-display font-bold text-3xl text-ink mb-2">Report filed</h1>
        <p className="text-gray-600 mb-1">
          We'll escalate this automatically if it's not addressed within {copy.sla} window.
        </p>
        <p className="text-xs text-gray-400 font-mono-ref mb-6">Report ID: #{done.id}</p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => navigate("/my-reports")} className="bg-ink text-white font-semibold px-5 py-2.5 rounded-lg">
            Track my reports
          </button>
          <button onClick={() => window.location.reload()} className="bg-gray-100 text-ink font-semibold px-5 py-2.5 rounded-lg">
            File another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="font-display font-bold text-3xl text-ink mb-1">{copy.title}</h1>
      <p className="text-gray-500 text-sm mb-6">{copy.subtitle}</p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <PhotoField label="Evidence photo" file={photo} onChange={setPhoto} required />

        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Location <span className="text-alert">*</span></label>
          <MapPicker lat={coords.lat} lng={coords.lng} onChange={(lat, lng) => setCoords({ lat, lng })} />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Landmark / address (optional)</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. Near Ameerpet metro station gate 2"
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">What's happening? <span className="text-alert">*</span></label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={copy.descPlaceholder}
            rows={3}
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber text-sm"
          />
        </div>

        {type === "littering" && (
          <div>
            {!showAnimalField ? (
              <button
                type="button"
                onClick={() => setShowAnimalField(true)}
                className="flex items-center gap-1.5 text-sm text-ink font-medium hover:text-amber-dark"
              >
                <PawPrint size={16} /> An animal was affected here too? Add a photo
              </button>
            ) : (
              <PhotoField label="Animal impact photo (optional)" file={animalPhoto} onChange={setAnimalPhoto} />
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">Your name <span className="text-alert">*</span></label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">Phone (optional)</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="For updates"
              className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-amber text-sm"
            />
          </div>
        </div>

        {error && <p className="text-alert text-sm">{error}</p>}

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full bg-amber disabled:bg-gray-200 disabled:text-gray-400 text-ink font-bold py-3 rounded-lg hover:bg-amber-dark transition"
        >
          {submitting ? "Filing report..." : "File Report"}
        </button>
      </form>
    </div>
  );
}
