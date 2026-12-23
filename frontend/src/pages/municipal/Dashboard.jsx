import { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import { listReports, updateReport, listInfraDemands, updateInfraDemand, getStats, resolveUpload } from "../../api";
import MapView from "../../components/MapView";
import StatusBadge from "../../components/StatusBadge";
import { formatName } from "../../components/CityPickerModal";
import { AlertOctagon, ListChecks, MapPin as MapPinIcon, Trash, Bath, Loader2 } from "lucide-react";

function StatCard({ label, value, accent }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className={`text-2xl font-display font-bold mt-1 ${accent || "text-ink"}`}>{value}</p>
    </div>
  );
}

function TicketRow({ report, onUpdate }) {
  const [busy, setBusy] = useState(false);
  const [fineAmount, setFineAmount] = useState("");

  const act = async (fd) => {
    setBusy(true);
    await updateReport(report.id, fd);
    onUpdate();
    setBusy(false);
  };

  const setStatus = (status) => { const fd = new FormData(); fd.append("status", status); act(fd); };
  const issueFine = () => {
    if (!fineAmount) return;
    const fd = new FormData();
    fd.append("fine_issued", "true");
    fd.append("fine_amount", fineAmount);
    act(fd);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <p className="text-xs text-gray-400 font-mono-ref">
            #{report.id} · {report.type === "pickup" ? "Pickup" : "Littering"} · {report.reporter_name}
          </p>
          <p className="text-sm font-medium text-ink mt-0.5">{report.description}</p>
          {report.address && <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5"><MapPinIcon size={11} />{report.address}</p>}
        </div>
        <StatusBadge status={report.status} />
      </div>
      {report.photo_path && <img src={resolveUpload(report.photo_path)} className="w-full h-32 object-cover rounded-lg mb-2" />}
      <p className="text-xs text-gray-500 mb-3">
        {report.hours_remaining < 0 ? `${Math.abs(report.hours_remaining)}h overdue` : `${report.hours_remaining}h left of ${report.sla_hours}h SLA`}
      </p>

      <div className="flex flex-wrap gap-2 items-center">
        {report.status !== "in_progress" && report.status !== "resolved" && (
          <button onClick={() => setStatus("in_progress")} disabled={busy} className="text-xs font-semibold bg-amber/20 text-amber-dark px-3 py-1.5 rounded-lg hover:bg-amber/30">
            Mark In Progress
          </button>
        )}
        {report.status !== "resolved" && (
          <button onClick={() => setStatus("resolved")} disabled={busy} className="text-xs font-semibold bg-success-light text-success px-3 py-1.5 rounded-lg hover:opacity-80">
            Mark Resolved
          </button>
        )}
        {report.type === "littering" && !report.fine_issued && (
          <div className="flex items-center gap-1">
            <input
              type="number" placeholder="₹ fine" value={fineAmount} onChange={(e) => setFineAmount(e.target.value)}
              className="w-20 text-xs px-2 py-1.5 border border-gray-300 rounded-lg"
            />
            <button onClick={issueFine} disabled={busy || !fineAmount} className="text-xs font-semibold bg-alert-light text-alert px-3 py-1.5 rounded-lg hover:opacity-80">
              Issue Fine
            </button>
          </div>
        )}
        {busy && <Loader2 size={14} className="animate-spin text-gray-400" />}
      </div>
      {report.fine_issued && <p className="text-xs text-alert font-medium mt-2">Fine issued: ₹{report.fine_amount}</p>}
    </div>
  );
}

const TABS = [
  { id: "overview", label: "Overview", icon: ListChecks },
  { id: "tickets", label: "Tickets", icon: AlertOctagon },
  { id: "infra", label: "Infra Demands", icon: Trash },
];

export default function Dashboard() {
  const { city } = useApp();
  const [tab, setTab] = useState("overview");
  const [reports, setReports] = useState([]);
  const [demands, setDemands] = useState([]);
  const [stats, setStats] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const load = () => {
    listReports({ city }).then(setReports);
    listInfraDemands({ city }).then(setDemands);
    getStats(city).then(setStats);
  };
  useEffect(() => { load(); }, [city]);

  const filteredReports = reports.filter(
    (r) => (!statusFilter || r.status === statusFilter) && (!typeFilter || r.type === typeFilter)
  );

  const markers = filteredReports.map((r) => ({
    id: r.id, lat: r.lat, lng: r.lng, status: r.status,
    title: r.type === "pickup" ? "Pickup Request" : "Littering Evidence",
    subtitle: r.description,
  }));

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-display font-bold text-3xl text-ink">Municipal Dashboard</h1>
      </div>
      <p className="text-gray-500 text-sm mb-5">
        {city ? formatName(city) : "All cities"} · Live report tracking and escalation queue
      </p>

      <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1 mb-5 w-fit">
        {TABS.map((t) => (
          <button
            key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition ${tab === t.id ? "bg-ink text-white" : "text-gray-500 hover:bg-gray-50"}`}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && stats && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Total Reports" value={stats.total_reports} />
            <StatCard label="Escalated" value={stats.by_status.escalated} accent="text-alert" />
            <StatCard label="Resolved" value={stats.by_status.resolved} accent="text-success" />
            <StatCard label="Fines Issued" value={stats.fines_issued} accent="text-amber-dark" />
            <StatCard label="Formal Complaints" value={stats.formal_complaints_filed} accent="text-alert" />
            <StatCard label="Pickup Requests" value={stats.by_type.pickup} />
            <StatCard label="Littering Reports" value={stats.by_type.littering} />
            <StatCard label="Open Infra Demands" value={stats.infra_demands_open} />
          </div>
          <div className="h-96">
            <MapView markers={markers} />
          </div>
        </div>
      )}

      {tab === "tickets" && (
        <div>
          <div className="flex gap-2 mb-4">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-sm px-3 py-2 rounded-lg border border-gray-300">
              <option value="">All statuses</option>
              <option value="new">New</option>
              <option value="in_progress">In Progress</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
            </select>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="text-sm px-3 py-2 rounded-lg border border-gray-300">
              <option value="">All types</option>
              <option value="pickup">Pickup</option>
              <option value="littering">Littering</option>
            </select>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {filteredReports.map((r) => <TicketRow key={r.id} report={r} onUpdate={load} />)}
            {filteredReports.length === 0 && <p className="text-gray-400 text-sm col-span-2 text-center py-10">No tickets match this filter.</p>}
          </div>
        </div>
      )}

      {tab === "infra" && (
        <div className="space-y-3">
          {demands.map((d) => (
            <div key={d.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {d.kind === "bin" ? <Trash size={18} className="text-ink" /> : <Bath size={18} className="text-ink" />}
                <div>
                  <p className="font-semibold text-ink capitalize">{d.kind} · {d.upvotes} upvotes</p>
                  <p className="text-xs text-gray-500">{d.address}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={d.status} />
                <select
                  defaultValue=""
                  onChange={(e) => { if (e.target.value) { updateInfraDemand(d.id, e.target.value).then(load); } }}
                  className="text-xs border border-gray-300 rounded-lg px-2 py-1.5"
                >
                  <option value="">Update...</option>
                  <option value="planned">Mark Planned</option>
                  <option value="approved">Mark Approved</option>
                  <option value="completed">Mark Completed</option>
                </select>
              </div>
            </div>
          ))}
          {demands.length === 0 && <p className="text-gray-400 text-sm text-center py-10">No infrastructure demands yet.</p>}
        </div>
      )}
    </div>
  );
}
