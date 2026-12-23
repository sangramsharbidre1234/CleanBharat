import { useState, useEffect } from "react";

// Original flat-vector landscape illustrations — no stock photos, so nothing
// to license, host externally, or that can ever fail to load. Each scene is
// self-contained SVG built from layered gradient shapes.

function SunriseValley() {
  return (
    <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="sv-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFD98E" />
          <stop offset="45%" stopColor="#FFA94D" />
          <stop offset="100%" stopColor="#FF7A45" />
        </linearGradient>
        <linearGradient id="sv-river" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BFE8DC" />
          <stop offset="100%" stopColor="#8FCFC0" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#sv-sky)" />
      <circle cx="470" cy="200" r="65" fill="#FFF3D6" opacity="0.9" />
      {/* birds */}
      <path d="M120 90 q10 -12 20 0 q10 -12 20 0" stroke="#7A3B1E" strokeWidth="3" fill="none" opacity="0.5" />
      <path d="M620 70 q10 -12 20 0 q10 -12 20 0" stroke="#7A3B1E" strokeWidth="3" fill="none" opacity="0.5" />
      {/* far hills */}
      <path d="M0 270 Q150 220 300 260 T600 250 T800 270 V450 H0 Z" fill="#3D6B52" opacity="0.55" />
      {/* mid hills */}
      <path d="M0 310 Q200 260 400 300 T800 300 V450 H0 Z" fill="#245240" opacity="0.75" />
      {/* winding river, offset from the sun so it reads clearly as water */}
      <path d="M396,295 Q355,340 400,380 Q435,415 375,450 L445,450 Q490,410 450,378 Q405,338 412,295 Z" fill="url(#sv-river)" opacity="0.9" />
      {/* near hills / foreground */}
      <path d="M0 360 Q180 320 340 360 Q380 300 420 360 Q560 320 800 360 V450 H0 Z" fill="#123832" />
    </svg>
  );
}

function MistyHills() {
  return (
    <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="mh-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DCEFE6" />
          <stop offset="100%" stopColor="#A9D6C4" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#mh-sky)" />
      <circle cx="600" cy="120" r="55" fill="#FFF8E8" opacity="0.7" />
      {/* far ridgeline */}
      <path d="M0 240 Q200 190 400 230 T800 220 V450 H0 Z" fill="#5C9C82" opacity="0.5" />
      {/* pine clusters mid */}
      {[80, 200, 330, 470, 600, 720].map((x, i) => (
        <g key={i} opacity="0.65">
          <polygon points={`${x},260 ${x - 26},320 ${x + 26},320`} fill="#3D7860" />
          <polygon points={`${x},280 ${x - 20},325 ${x + 20},325`} fill="#3D7860" />
        </g>
      ))}
      {/* mist band */}
      <rect x="0" y="300" width="800" height="40" fill="#F3FBF6" opacity="0.55" />
      {/* near pine clusters */}
      {[40, 160, 260, 400, 520, 660, 760].map((x, i) => (
        <g key={i}>
          <polygon points={`${x},330 ${x - 34},410 ${x + 34},410`} fill="#123832" />
          <polygon points={`${x},355 ${x - 26},415 ${x + 26},415`} fill="#0D2C27" />
        </g>
      ))}
      <rect x="0" y="410" width="800" height="40" fill="#123832" />
    </svg>
  );
}

function BackwaterSunset() {
  return (
    <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="bw-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFC98A" />
          <stop offset="40%" stopColor="#FF8A5C" />
          <stop offset="100%" stopColor="#E8557A" />
        </linearGradient>
        <linearGradient id="bw-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E8557A" />
          <stop offset="100%" stopColor="#7A2C4A" />
        </linearGradient>
        <linearGradient id="bw-reflect" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE9C2" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FFE9C2" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#bw-sky)" />
      <circle cx="400" cy="220" r="60" fill="#FFF3D6" opacity="0.85" />
      <rect y="250" width="800" height="200" fill="url(#bw-water)" />
      {/* soft shimmering sun reflection — gradient fade, not a hard block */}
      <rect x="378" y="250" width="44" height="130" fill="url(#bw-reflect)" />
      <rect x="368" y="260" width="10" height="90" fill="url(#bw-reflect)" opacity="0.6" />
      <rect x="424" y="270" width="8" height="70" fill="url(#bw-reflect)" opacity="0.5" />
      {/* palm trees — curved trunk with tapered fronds */}
      {[
        { x: 90, h: 140 }, { x: 150, h: 100 }, { x: 660, h: 120 }, { x: 730, h: 160 },
      ].map((p, i) => {
        const tx = p.x - 4, ty = 300 - p.h;
        return (
          <g key={i}>
            <path d={`M${p.x} 300 Q${p.x - 10} ${300 - p.h * 0.6} ${tx} ${ty}`} stroke="#3A1620" strokeWidth="7" fill="none" strokeLinecap="round" />
            {[0, 1, 2, 3, 4, 5].map((f) => {
              const angle = -75 + f * 30;
              const rad = (angle * Math.PI) / 180;
              const midx = tx + Math.cos(rad) * 22;
              const midy = ty + Math.sin(rad) * 14 - 4;
              const endx = tx + Math.cos(rad) * 42;
              const endy = ty + Math.sin(rad) * 24;
              return <path key={f} d={`M${tx} ${ty} Q${midx} ${midy} ${endx} ${endy}`} stroke="#3A1620" strokeWidth="4" fill="none" strokeLinecap="round" />;
            })}
          </g>
        );
      })}
      {/* small boat with mast and flag, clear of the reflection */}
      <path d="M540 330 Q575 316 615 330 Q600 340 575 340 Q550 340 540 330 Z" fill="#2A1018" opacity="0.85" />
      <line x1="575" y1="330" x2="575" y2="310" stroke="#2A1018" strokeWidth="2" />
      <path d="M575 310 L595 316 L575 320 Z" fill="#2A1018" />
      <rect x="0" y="430" width="800" height="20" fill="#123832" opacity="0.9" />
    </svg>
  );
}

function TerracedDusk() {
  const rows = [
    { y: 260, h: 24, color: "#E5A94A" },
    { y: 284, h: 24, color: "#3D7860" },
    { y: 308, h: 26, color: "#C98F3E" },
    { y: 334, h: 26, color: "#2F6B54" },
    { y: 360, h: 28, color: "#B98136" },
    { y: 388, h: 30, color: "#245240" },
    { y: 418, h: 32, color: "#123832" },
  ];
  return (
    <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      <defs>
        <linearGradient id="td-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4A3B6B" />
          <stop offset="55%" stopColor="#B85C7A" />
          <stop offset="100%" stopColor="#E5945C" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#td-sky)" />
      <circle cx="620" cy="90" r="34" fill="#F6EFE0" opacity="0.9" />
      {[...Array(30)].map((_, i) => (
        <circle key={i} cx={(i * 137) % 800} cy={(i * 53) % 160} r="1.4" fill="#fff" opacity="0.6" />
      ))}
      {/* distant mountain */}
      <path d="M0 240 Q200 180 420 230 T800 210 V260 H0 Z" fill="#5B4A6E" opacity="0.6" />
      {/* terraces — each row a slightly offset trapezoid band, widest at bottom */}
      {rows.map((r, i) => {
        const inset = (rows.length - 1 - i) * 18;
        return <path key={i} d={`M${inset} ${r.y} H${800 - inset} V${r.y + r.h} H${inset} Z`} fill={r.color} />;
      })}
    </svg>
  );
}

const SCENES = [
  { Component: SunriseValley, label: "Sunrise over the valley" },
  { Component: MistyHills, label: "Misty forest hills" },
  { Component: BackwaterSunset, label: "Backwaters at sunset" },
  { Component: TerracedDusk, label: "Terraced fields at dusk" },
];

const INTERVAL_MS = 13000; // midpoint of the requested 10-15s range

export default function LandscapeSlideshow({ className = "" }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % SCENES.length);
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {SCENES.map(({ Component }, i) => (
        <div
          key={i}
          className={`absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${i === index ? "opacity-100" : "opacity-0"}`}
        >
          <div className="w-full h-full landscape-kenburns">
            <Component />
          </div>
        </div>
      ))}
    </div>
  );
}
