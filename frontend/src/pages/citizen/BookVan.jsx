import { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import { createVanBooking, listVanBookings } from "../../api";
import MapPicker from "../../components/MapPicker";
import StatusBadge from "../../components/StatusBadge";
import { Truck, CheckCircle2 } from "lucide-react";

const WASTE_TYPES = ["Bulk household", "Construction debris", "E-waste", "Garden/green waste", "Other"];

export default function BookVan() {
  const { city, reporterName, setReporterName } = useApp();
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [address, setAddress] = useState("");
  const [wasteType, setWasteType] = useState(WASTE_TYPES[0]);
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [name, setName] = useState(reporterName);
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const [myBookings, setMyBookings] = useState([]);

  useEffect(() => {
    if (reporterName) {
      listVanBookings({ city }).then((all) => setMyBookings(all.filter((b) => b.requester_name === reporterName)));
    }
  }, [city, reporterName, done]);

  const canSubmit = coords.lat && wasteType && date && name.trim() && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    const fd = new FormData();
    fd.append("city", city);
    fd.append("lat", coords.lat);
    fd.append("lng", coords.lng);
    fd.append("address", address);
    fd.append("waste_type", wasteType);
    fd.append("preferred_date", date);
    fd.append("notes", notes);
    fd.append("requester_name", name);
    if (phone) fd.append("requester_phone", phone);
    const booking = await createVanBooking(fd);
    setReporterName(name);
    setDone(booking);
    setSubmitting(false);
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="font-display font-bold text-3xl text-ink mb-1">Book a Garbage Van</h1>
      <p className="text-gray-500 text-sm mb-6">Schedule a pickup for bulk waste, construction debris, or e-waste.</p>

      {done && (
        <div className="bg-success-light border border-success rounded-xl p-4 mb-6 flex items-start gap-3">
          <CheckCircle2 size={20} className="text-success shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-ink">Van booking requested</p>
            <p className="text-sm text-gray-600">We'll confirm your slot for {done.preferred_date}.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-4 space-y-4 mb-8">
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Pickup location <span className="text-alert">*</span></label>
          <MapPicker lat={coords.lat} lng={coords.lng} onChange={(lat, lng) => setCoords({ lat, lng })} />
        </div>
        <input
          value={address} onChange={(e) => setAddress(e.target.value)}
          placeholder="Landmark / address"
          className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber"
        />
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Waste type</label>
          <select
            value={wasteType} onChange={(e) => setWasteType(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber"
          >
            {WASTE_TYPES.map((w) => <option key={w}>{w}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Preferred date <span className="text-alert">*</span></label>
          <input
            type="date" value={date} onChange={(e) => setDate(e.target.value)}
            min={new Date().toISOString().split("T")[0]}
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber"
          />
        </div>
        <textarea
          value={notes} onChange={(e) => setNotes(e.target.value)}
          placeholder="Any notes (quantity, access instructions...)" rows={2}
          className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name"
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber"
          />
          <input
            value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)"
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber"
          />
        </div>
        <button
          type="submit" disabled={!canSubmit}
          className="w-full flex items-center justify-center gap-2 bg-amber disabled:bg-gray-200 disabled:text-gray-400 text-ink font-bold py-3 rounded-lg hover:bg-amber-dark transition"
        >
          <Truck size={18} /> {submitting ? "Booking..." : "Book Van"}
        </button>
      </form>

      {myBookings.length > 0 && (
        <div>
          <h2 className="font-display font-bold text-xl text-ink mb-3">My Bookings</h2>
          <div className="space-y-2">
            {myBookings.map((b) => (
              <div key={b.id} className="bg-white rounded-lg border border-gray-200 p-3 flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-ink">{b.waste_type}</p>
                  <p className="text-xs text-gray-500">{b.preferred_date} · {b.address}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
