import { useEffect, useState } from "react";
import { useApp } from "../../context/AppContext";
import { listReports, fileFormalComplaint, resolveUpload } from "../../api";
import StatusBadge from "../../components/StatusBadge";
import { FileWarning, Clock, MapPin, Loader2 } from "lucide-react";

function ReportCard({ report, onFileComplaint, filing }) {
  const overdue = report.hours_remaining < 0;
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <p className="text-xs text-gray-400 font-mono-ref">
            {report.complaint_ref || `#${report.id}`} · {report.type === "pickup" ? "Pickup Request" : "Littering Evidence"}
          </p>
          <p className="text-sm text-ink font-medium mt-0.5">{report.description}</p>
        </div>
        <StatusBadge status={report.status} />
      </div>

      {report.photo_path && (
        <img src={resolveUpload(report.photo_path)} alt="report" className="w-full h-36 object-cover rounded-lg mb-2" />
      )}

      <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
        {report.address && (
          <span className="flex items-center gap-1"><MapPin size={12} /> {report.address}</span>
        )}
        <span className="flex items-center gap-1">
          <Clock size={12} />
          {overdue ? `${Math.abs(report.hours_remaining)}h overdue` : `${report.hours_remaining}h left (${report.sla_hours}h SLA)`}
        </span>
      </div>

      {report.fine_issued && (
        <p className="text-xs bg-alert-light text-alert font-medium px-2 py-1 rounded inline-block mb-2">
          Fine issued: ₹{report.fine_amount}
        </p>
      )}

      {report.can_file_formal_complaint && (
        <button
          onClick={() => onFileComplaint(report.id)}
          disabled={filing === report.id}
          className="flex items-center gap-1.5 text-sm font-semibold text-alert border border-alert rounded-lg px-3 py-1.5 hover:bg-alert-light transition disabled:opacity-50"
        >
          {filing === report.id ? <Loader2 size={14} className="animate-spin" /> : <FileWarning size={14} />}
          File Formal Complaint
        </button>
      )}
      {report.formal_complaint && (
        <p className="text-xs text-alert font-medium mt-1">Formal complaint filed — ref {report.complaint_ref}</p>
      )}
    </div>
  );
}

export default function MyReports() {
  const { city, reporterName } = useApp();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filing, setFiling] = useState(null);
  const [letter, setLetter] = useState(null);

  const load = () => {
    listReports({ city }).then((all) => {
      setReports(all.filter((r) => r.reporter_name === reporterName));
      setLoading(false);
    });
  };

  useEffect(() => { load(); }, [city, reporterName]);

  const handleFileComplaint = async (id) => {
    setFiling(id);
    try {
      const res = await fileFormalComplaint(id);
      setLetter(res.letter);
      load();
    } catch (e) {
      alert(e?.response?.data?.detail || "Could not file complaint yet.");
    } finally {
      setFiling(null);
    }
  };

  if (!reporterName) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center text-gray-500">
        <p>File a report first — we'll use your name to show you its status here.</p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="font-display font-bold text-3xl text-ink mb-1">My Reports</h1>
      <p className="text-gray-500 text-sm mb-6">Tracking reports filed as {reporterName}</p>

      {loading && <p className="text-center text-gray-400 py-10">Loading...</p>}
      {!loading && reports.length === 0 && (
        <p className="text-center text-gray-400 py-10">No reports filed yet.</p>
      )}

      <div className="space-y-3">
        {reports.map((r) => (
          <ReportCard key={r.id} report={r} onFileComplaint={handleFileComplaint} filing={filing} />
        ))}
      </div>

      {letter && (
        <div className="fixed inset-0 bg-ink/80 flex items-center justify-center p-4 z-[2000]" onClick={() => setLetter(null)}>
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display font-bold text-2xl text-ink mb-3">Formal Complaint Filed</h2>
            <pre className="whitespace-pre-wrap font-mono-ref text-xs bg-gray-50 p-4 rounded-lg border border-gray-200">{letter}</pre>
            <button onClick={() => setLetter(null)} className="mt-4 w-full bg-ink text-white font-semibold py-2.5 rounded-lg">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
