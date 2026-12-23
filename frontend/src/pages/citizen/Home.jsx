import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { getCityData, getEducationContent } from "../../api";
import { formatName } from "../../components/CityPickerModal";
import LandscapeSlideshow from "../../components/LandscapeSlideshow";
import { Camera, AlertTriangle, Droplets, Recycle, Trophy, PawPrint, ArrowRight } from "lucide-react";

function Section({ icon: Icon, title, accent = "ink", children }) {
  return (
    <section className="bg-white rounded-xl border border-gray-200 p-5 sm:p-6">
      <div className="flex items-center gap-2 mb-3">
        <Icon size={20} className={accent === "alert" ? "text-alert" : accent === "amber" ? "text-amber-dark" : "text-ink"} />
        <h2 className="font-display font-bold text-xl text-ink tracking-wide">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export default function Home() {
  const { city } = useApp();
  const [cityData, setCityData] = useState(null);
  const [edu, setEdu] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      city ? getCityData(city).catch(() => null) : Promise.resolve(null),
      getEducationContent().catch(() => null),
    ]).then(([cd, ed]) => {
      setCityData(cd);
      setEdu(ed);
      setLoading(false);
    });
  }, [city]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      {/* Hero / quick actions */}
      <div className="relative rounded-2xl p-6 text-white overflow-hidden min-h-[280px] flex flex-col justify-end">
        <LandscapeSlideshow />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-ink/30" />
        <div className="relative z-10">
          <p className="text-amber text-xs font-semibold tracking-widest uppercase mb-1">
            {city ? formatName(city) : "India"} · Clean Bharat
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl leading-tight mb-4">
            See garbage? Report it. See action? Track it.
          </h1>
          <div className="flex flex-wrap gap-3">
            <Link to="/report/pickup" className="flex items-center gap-2 bg-amber text-ink font-semibold px-4 py-2.5 rounded-lg hover:bg-amber-dark transition">
              <Camera size={18} /> Report for Pickup
            </Link>
            <Link to="/report/littering" className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-4 py-2.5 rounded-lg transition">
              <AlertTriangle size={18} /> Report Littering
            </Link>
          </div>
        </div>
      </div>

      {loading && <p className="text-center text-gray-400 py-10">Loading local data...</p>}

      {/* City water body facts */}
      {cityData && (
        <Section icon={Droplets} title={`${formatName(city)}'s Water Crisis`} accent="alert">
          <p className="text-sm text-gray-500 mb-3">
            Water bodies: <span className="font-medium text-ink">{(cityData.water_bodies || []).join(", ")}</span>
          </p>
          <ul className="space-y-2 mb-4">
            {(cityData.pollution_facts || []).slice(0, 4).map((f, i) => (
              <li key={i} className="text-sm text-gray-700 flex gap-2">
                <span className="text-alert mt-1">•</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
          {cityData.health_effects?.length > 0 && (
            <div className="bg-alert-light rounded-lg p-3 text-sm text-ink">
              <span className="font-semibold">Health impact: </span>
              {cityData.health_effects[0]}
            </div>
          )}
          {cityData.sources && (
            <p className="text-xs text-gray-400 mt-3">Sources: {cityData.sources.join(", ")}</p>
          )}
        </Section>
      )}

      {/* National waste stats */}
      {edu?.national_waste_stats && (
        <Section icon={AlertTriangle} title="India's Waste Problem, by the Numbers" accent="amber">
          <ul className="space-y-3">
            {edu.national_waste_stats.facts.slice(0, 3).map((f, i) => (
              <li key={i} className="text-sm">
                <p className="text-ink font-medium">{f.stat}</p>
                {f.detail && <p className="text-gray-500 mt-0.5">{f.detail}</p>}
                <p className="text-xs text-gray-400 mt-0.5">{f.source} · {f.year}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Bin segregation guide */}
      {edu?.bin_segregation_guide && (
        <Section icon={Recycle} title="Know Your Bins — 2026 Rules">
          <p className="text-sm text-gray-600 mb-3">
            The Solid Waste Management Rules, 2026 (in force since April 2026) mandate four-stream segregation at source:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {edu.bin_segregation_guide.current_2026_system.streams.map((s, i) => (
              <div key={i} className="border border-gray-200 rounded-lg p-3">
                <p className="font-semibold text-ink text-sm">{s.name}</p>
                <p className="text-xs text-gray-500 mt-1">{s.examples}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-3">{edu.bin_segregation_guide.note_for_app}</p>
        </Section>
      )}

      {/* Animal impact */}
      {edu?.animal_impact && (
        <Section icon={PawPrint} title="Who Else Pays the Price">
          <ul className="space-y-2 mb-3">
            {edu.animal_impact.facts.slice(0, 3).map((f, i) => (
              <li key={i} className="text-sm text-gray-700 flex gap-2">
                <span className="text-ink mt-1">•</span>
                <span>
                  {f.stat} <span className="text-xs text-gray-400">({f.source}, {f.year})</span>
                </span>
              </li>
            ))}
          </ul>
          <Link to="/report/littering" className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-amber-dark">
            Seen an animal affected by waste? Add it to a report <ArrowRight size={14} />
          </Link>
        </Section>
      )}

      {/* Indore proof of concept */}
      {edu?.proof_of_concept_indore && (
        <Section icon={Trophy} title="This Already Works — Ask Indore" accent="amber">
          <ul className="space-y-2">
            {edu.proof_of_concept_indore.facts.slice(0, 3).map((f, i) => (
              <li key={i} className="text-sm text-gray-700 flex gap-2">
                <span className="text-amber-dark mt-1">•</span>
                <span>{f.stat}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
