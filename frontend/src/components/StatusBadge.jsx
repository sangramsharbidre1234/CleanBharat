const STYLES = {
  new: { color: "#10233D", bg: "#EAF0F7", label: "New" },
  in_progress: { color: "#C98600", bg: "#FEF3DC", label: "In Progress" },
  escalated: { color: "#D7263D", bg: "#FBE4E7", label: "Escalated" },
  resolved: { color: "#1B8A5A", bg: "#E1F3EA", label: "Resolved" },
  requested: { color: "#10233D", bg: "#EAF0F7", label: "Requested" },
  planned: { color: "#C98600", bg: "#FEF3DC", label: "Planned" },
  approved: { color: "#1B8A5A", bg: "#E1F3EA", label: "Approved" },
  completed: { color: "#1B8A5A", bg: "#E1F3EA", label: "Completed" },
  scheduled: { color: "#C98600", bg: "#FEF3DC", label: "Scheduled" },
  cancelled: { color: "#6B7280", bg: "#F1F1F1", label: "Cancelled" },
};

export default function StatusBadge({ status, className = "" }) {
  const s = STYLES[status] || STYLES.new;
  return (
    <span
      className={`stamp-badge ${className}`}
      style={{ color: s.color, backgroundColor: s.bg, borderColor: s.color }}
    >
      {s.label}
    </span>
  );
}
