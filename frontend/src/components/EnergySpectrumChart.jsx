import React from "react";

// Dark-Glass Shaded-Regime Neutron Energy Spectrum (Thermal / Epithermal / Fast)
export default function EnergySpectrumChart({ spectra, selectedPos = "P02" }) {
  const bins = spectra?.bins || [];
  const vals = spectra?.by_position?.[selectedPos] || [];

  if (!bins.length || !vals.length) {
    return (
      <div className="h-48 flex items-center justify-center text-xs text-zinc-400">
        No spectrum data available for {selectedPos}.
      </div>
    );
  }

  const maxV = Math.max(...vals, 1e-6);
  const w = 520;
  const h = 195;
  const padL = 48;
  const padR = 14;
  const padT = 24;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const logMin = -9;
  const logMax = Math.log10(15);
  const toX = (eMeV) => padL + ((Math.log10(Math.max(eMeV, 1e-9)) - logMin) / (logMax - logMin)) * plotW;

  const xThermalEnd = toX(5e-7); // 0.5 eV
  const xEpiEnd = toX(0.1);      // 100 keV

  const barColors = {
    Thermal: "#38bdf8",
    Epithermal: "#34d399",
    Fast: "#fbbf24",
  };

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full">
      {/* Subtle dark-glass regime bands */}
      <rect x={padL} y={padT} width={xThermalEnd - padL} height={plotH} fill="rgba(56,189,248,0.06)" />
      <rect x={xThermalEnd} y={padT} width={xEpiEnd - xThermalEnd} height={plotH} fill="rgba(52,211,153,0.06)" />
      <rect x={xEpiEnd} y={padT} width={padL + plotW - xEpiEnd} height={plotH} fill="rgba(251,191,36,0.06)" />

      {/* Top Regime Header Strips */}
      <rect x={padL} y={6} width={xThermalEnd - padL} height={15} fill="rgba(56,189,248,0.16)" rx="3" />
      <text x={(padL + xThermalEnd) / 2} y={16.5} textAnchor="middle" fontSize="9" fontWeight="700" fill="#bae6fd">
        Thermal (&lt;0.5 eV)
      </text>

      <rect x={xThermalEnd} y={6} width={xEpiEnd - xThermalEnd} height={15} fill="rgba(52,211,153,0.16)" rx="3" />
      <text x={(xThermalEnd + xEpiEnd) / 2} y={16.5} textAnchor="middle" fontSize="9" fontWeight="700" fill="#a7f3d0">
        Epithermal
      </text>

      <rect x={xEpiEnd} y={6} width={padL + plotW - xEpiEnd} height={15} fill="rgba(251,191,36,0.16)" rx="3" />
      <text x={(xEpiEnd + padL + plotW) / 2} y={16.5} textAnchor="middle" fontSize="9" fontWeight="700" fill="#fde68a">
        Fast (&gt;0.1 MeV)
      </text>

      {/* Horizontal gridlines */}
      {[0, 0.25, 0.5, 0.75, 1.0].map((frac) => {
        const y = padT + plotH * (1 - frac);
        return (
          <g key={frac}>
            <line x1={padL} x2={padL + plotW} y1={y} y2={y} stroke="rgba(255,255,255,0.10)" strokeDasharray="2 2" strokeWidth="0.8" />
            <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="#a1a1aa">
              {(maxV * frac).toExponential(1)}
            </text>
          </g>
        );
      })}

      {/* Histogram Bars */}
      {bins.map((b, i) => {
        const v = vals[i] || 0;
        const x0 = toX(b.e_low_MeV);
        const x1 = toX(b.e_high_MeV);
        const barH = (v / maxV) * plotH;
        return (
          <rect
            key={i}
            x={x0 + 0.4}
            y={padT + plotH - barH}
            width={Math.max(1.5, x1 - x0 - 0.8)}
            height={Math.max(0, barH)}
            fill={barColors[b.regime] || "#ffffff"}
            opacity="0.9"
          >
            <title>
              {`${b.regime} | E = ${b.e_mid_MeV.toExponential(2)} MeV | E dΦ/dE = ${v.toExponential(2)} n/cm²/Gy`}
            </title>
          </rect>
        );
      })}

      {/* Axes & Decades */}
      <line x1={padL} x2={padL + plotW} y1={padT + plotH} y2={padT + plotH} stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
      <line x1={padL} x2={padL} y1={padT} y2={padT + plotH} stroke="rgba(255,255,255,0.28)" strokeWidth="1" />

      {[-9, -6, -3, 0, 1].map((exp) => {
        const x = toX(Math.pow(10, exp));
        return (
          <g key={exp}>
            <line x1={x} x2={x} y1={padT + plotH} y2={padT + plotH + 4} stroke="rgba(255,255,255,0.35)" />
            <text x={x} y={padT + plotH + 14} textAnchor="middle" fontSize="9" fill="#d4d4d8">
              10^{exp}
            </text>
          </g>
        );
      })}
      <text x={padL + plotW / 2} y={h - 4} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#e4e4e7">
        Neutron Energy (MeV): Position {selectedPos}
      </text>
    </svg>
  );
}
