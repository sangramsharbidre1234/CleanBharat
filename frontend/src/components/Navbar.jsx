import { NavLink, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { Trash2, MapPin, ShieldCheck } from "lucide-react";

const citizenLinks = [
  { to: "/", label: "Home" },
  { to: "/report/pickup", label: "Report Pickup" },
  { to: "/report/littering", label: "Report Littering" },
  { to: "/infra", label: "Demand Bins/Toilets" },
  { to: "/van", label: "Book a Van" },
  { to: "/my-reports", label: "My Reports" },
];

export default function Navbar() {
  const { city, role, setRole, setCity } = useApp();
  const navigate = useNavigate();

  const switchRole = (r) => {
    setRole(r);
    navigate(r === "municipal" ? "/municipal" : "/");
  };

  return (
    <header className="bg-ink text-white sticky top-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <Trash2 className="text-amber" size={26} strokeWidth={2.5} />
            <span className="font-display font-bold text-2xl tracking-wide">
              CLEAN<span className="text-amber">BHARAT</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            {city && (
              <button
                onClick={() => setCity("")}
                title="Change city"
                className="flex items-center gap-1 text-sm bg-white/10 hover:bg-white/20 transition px-3 py-1.5 rounded-full"
              >
                <MapPin size={14} className="text-amber" />
                <span className="capitalize">{city.replace(/_/g, " / ")}</span>
              </button>
            )}
            <div className="flex bg-white/10 rounded-full p-1 text-sm font-medium">
              <button
                onClick={() => switchRole("citizen")}
                className={`px-3 py-1.5 rounded-full transition ${role === "citizen" ? "bg-amber text-ink" : "text-white/80"}`}
              >
                Citizen
              </button>
              <button
                onClick={() => switchRole("municipal")}
                className={`px-3 py-1.5 rounded-full transition flex items-center gap-1 ${role === "municipal" ? "bg-amber text-ink" : "text-white/80"}`}
              >
                <ShieldCheck size={14} /> Municipal
              </button>
            </div>
          </div>
        </div>

        {role === "citizen" && (
          <nav className="flex gap-1 overflow-x-auto pb-2 -mt-1 text-sm font-medium scrollbar-hide">
            {citizenLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `whitespace-nowrap px-3 py-1.5 rounded-full transition ${
                    isActive ? "bg-amber text-ink" : "text-white/70 hover:text-white hover:bg-white/10"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
