import React, { useMemo, useState } from "react";

// Dedicated Scientific Graph:
// "Neutron Ambient Dose Equivalent versus Distance from Isocentre"
// Preserves exact Geant4 scoring coordinates (x_cm, y_cm, z_cm) and explicitly
// distinguishes Direct Room Geometry (Euclidean r from isocentre) vs. L-Maze Pathway
// (cumulative centerline distance entering through inner maze opening P08).
export default function DoseVsDistanceChart({ positions = [], compact = false }) {
  const [doseQty, setDoseQty] = useState("hstar10"); // "hstar10" | "icru95"
  const [logScale, setLogScale] = useState(true);
  const [hovered, setHovered] = useState(null);

  const computed = useMemo(() => {
    if (!positions || !positions.length) return null;

    const byId = {};
    positions.forEach((p) => {
      byId[p.pos_id] = p;
    });

    const euclidM = (a, b) =>
      Math.hypot(a.x_cm - b.x_cm, a.y_cm - b.y_cm, a.z_cm - b.z_cm) / 100.0;

    const origin = { x_cm: 0, y_cm: 0, z_cm: 0 };
    const p08 = byId["P08"] || { x_cm: -405, y_cm: 210, z_cm: 0 };
    const p09 = byId["P09"] || { x_cm: -560, y_cm: 0, z_cm: 0 };
    const p10 = byId["P10"] || { x_cm: -560, y_cm: -270, z_cm: 0 };

    const dP08 = euclidM(origin, p08); // ~4.56 m (junction between vault & L-maze)
    const dP09 = dP08 + euclidM(p08, p09); // ~7.17 m
    const dP10 = dP09 + euclidM(p09, p10); // ~9.87 m

    const getVal = (p) =>
      doseQty === "icru95" ? p.Hstar_ICRU95_mSv_per_Gy : p.Hstar10_mSv_per_Gy;

    const directIds = ["P01", "P02", "P03", "P04", "P05", "P06", "P07", "P08"];
    const mazeIds = ["P08", "P09", "P10", "P11"];

    const directPts = directIds
      .filter((id) => byId[id])
      .map((id) => {
        const p = byId[id];
        const distM = euclidM(origin, p);
        const val = getVal(p);
        const unc = p.rel_stat_unc_combined ?? p.rel_stat_unc ?? 0;
        return {
          ...p,
          distM,
          val,
          unc,
          region: id === "P08" ? "Junction (Room -> Maze)" : "Direct Room Geometry",
          unresolved: p.stat_status === "unresolved" || val <= 0,
        };
      })
      .sort((a, b) => a.distM - b.distM);

    const mazePts = mazeIds
      .filter((id) => byId[id])
      .map((id) => {
        const p = byId[id];
        let distM = dP08;
        if (id === "P09") distM = dP09;
        else if (id === "P10") distM = dP10;
        else if (id === "P11") distM = dP10 + euclidM(p10, p);
        const val = getVal(p);
        const ub =
          p.upper_bound_95_Hstar10_mSv_per_Gy != null
            ? doseQty === "icru95"
              ? p.upper_bound_95_Hstar10_mSv_per_Gy * 0.72
              : p.upper_bound_95_Hstar10_mSv_per_Gy
            : null;
        const unc = p.rel_stat_unc_combined ?? p.rel_stat_unc ?? 0;
        return {
          ...p,
          distM,
          val,
          ub,
          unc,
          region: id === "P08" ? "Junction (Room -> Maze)" : "L-Maze Pathway (via P08)",
          unresolved: p.stat_status === "unresolved" || val <= 0,
        };
      });

    const doorDistM = dP10 + 0.42; // 6 cm BPE + 3 cm Pb door sits between P10 (y=-270) and P11 (y=-355)
    const maxDistM = Math.max(11.2, ...mazePts.map((p) => p.distM + 0.5));

    const positiveVals = [
      ...directPts.filter((p) => !p.unresolved).map((p) => p.val),
      ...mazePts.filter((p) => !p.unresolved).map((p) => p.val),
      ...mazePts.filter((p) => p.unresolved && p.ub).map((p) => p.ub),
    ];

    const maxV = Math.max(...positiveVals, 1e-3);
    const minV = Math.min(...positiveVals, maxV * 1e-4);
    const logMax = Math.ceil(Math.log10(maxV * 1.6));
    const logMin = Math.floor(Math.log10(Math.max(minV * 0.4, 1e-5)));

    return {
      directPts,
      mazePts,
      dP08,
      doorDistM,
      maxDistM,
      maxV,
      logMax,
      logMin,
    };
  }, [positions, doseQty]);

  if (!computed) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-zinc-400">
        No spatial dosimetry coordinates available.
      </div>
    );
  }

  const { directPts, mazePts, dP08, doorDistM, maxDistM, maxV, logMax, logMin } = computed;

  const w = compact ? 520 : 760;
  const h = compact ? 235 : 300;
  const padL = 62;
  const padR = 22;
  const padT = 26;
  const padB = 42;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toX = (m) => padL + (Math.max(0, Math.min(maxDistM, m)) / maxDistM) * plotW;
  const toY = (v) => {
    if (logScale) {
      const lv = v > 0 ? Math.log10(v) : logMin;
      const t = (Math.max(logMin, Math.min(logMax, lv)) - logMin) / Math.max(1, logMax - logMin);
      return padT + plotH * (1 - t);
    }
    return padT + plotH * (1 - Math.min(1, Math.max(0, v) / (maxV * 1.18)));
  };

  const yTicks = logScale
    ? Array.from({ length: logMax - logMin + 1 }, (_, k) => Math.pow(10, logMin + k))
    : [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxV * 1.18);

  const xTicks = [0, 2, 4, 6, 8, 10].filter((x) => x <= maxDistM);

  const directPath = directPts
    .filter((p) => !p.unresolved)
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.distM).toFixed(1)},${toY(p.val).toFixed(1)}`)
    .join(" ");

  const mazeResolved = mazePts.filter((p) => !p.unresolved);
  const mazePath = mazeResolved
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.distM).toFixed(1)},${toY(p.val).toFixed(1)}`)
    .join(" ");

  const yAxisLabel =
    doseQty === "icru95"
      ? "ICRU 95 Ambient Dose H* [mSv/Gy]"
      : "ICRP 74 Ambient Dose Equivalent H*(10) [mSv/Gy]";

  const xJunction = toX(dP08);
  const xDoor = toX(doorDistM);

  return (
    <div className="space-y-2.5">
      {/* Header Row with Explicit Title & Dose Quantity / Scale Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className={`${compact ? "text-xs" : "text-sm"} font-semibold text-white`}>
            Neutron Ambient Dose Equivalent versus Distance from Isocentre
          </h3>
          {!compact && (
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Exact Geant4 scoring coordinates: Euclidean distance r in direct treatment room (P01 to P08) and cumulative maze centerline distance beyond P08 (4.56 m).
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
          <div className="flex gap-1 bg-black/55 border border-white/14 p-0.5 rounded-lg">
            <button
              onClick={() => setDoseQty("hstar10")}
              className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                doseQty === "hstar10" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              H*(10)
            </button>
            <button
              onClick={() => setDoseQty("icru95")}
              className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                doseQty === "icru95" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              ICRU 95 H*
            </button>
          </div>
          <button
            onClick={() => setLogScale((s) => !s)}
            className="btn-secondary px-2.5 py-0.5 rounded-lg font-semibold cursor-pointer"
          >
            {logScale ? "Log Scale" : "Linear Scale"}
          </button>
        </div>
      </div>

      {/* Main SVG Plot */}
      <div className="w-full">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto block">
          {/* Background Geometric Zone Distinction: Direct Room vs. L-Maze Pathway */}
          <rect
            x={padL}
            y={padT}
            width={Math.max(0, xJunction - padL)}
            height={plotH}
            fill="rgba(7, 92, 59, 0.09)"
          />
          <rect
            x={xJunction}
            y={padT}
            width={Math.max(0, padL + plotW - xJunction)}
            height={plotH}
            fill="rgba(168, 85, 247, 0.08)"
          />

          {/* Zone Header Labels */}
          <text
            x={(padL + xJunction) / 2}
            y={padT + 12}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill="#6ee7b7"
          >
            Direct Room Geometry (Euclidean r)
          </text>
          <text
            x={(xJunction + padL + plotW) / 2}
            y={padT + 12}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fill="#d8b4fe"
          >
            L-Maze Pathway (Centerline via P08)
          </text>

          {/* Horizontal Grid & Y Ticks */}
          {yTicks.map((tv, idx) => {
            const y = toY(tv);
            return (
              <g key={`y-${idx}`}>
                <line
                  x1={padL}
                  x2={padL + plotW}
                  y1={y}
                  y2={y}
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth="0.9"
                />
                <text x={padL - 7} y={y + 3} textAnchor="end" fontSize="8.5" fill="#a1a1aa">
                  {logScale ? tv.toExponential(0) : tv.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Vertical Grid & X Distance Ticks (metres) */}
          {xTicks.map((xm) => {
            const x = toX(xm);
            return (
              <g key={`x-${xm}`}>
                <line
                  x1={x}
                  x2={x}
                  y1={padT}
                  y2={padT + plotH}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="0.9"
                />
                <text x={x} y={padT + plotH + 14} textAnchor="middle" fontSize="8.5" fill="#d4d4d8">
                  {xm.toFixed(0)} m
                </text>
              </g>
            );
          })}

          {/* Architectural Boundaries: Inner Maze Entrance (P08) & BPE+Pb Door */}
          <line
            x1={xJunction}
            x2={xJunction}
            y1={padT}
            y2={padT + plotH}
            stroke="rgba(216, 180, 254, 0.55)"
            strokeDasharray="4 3"
            strokeWidth="1.2"
          />
          <line
            x1={xDoor}
            x2={xDoor}
            y1={padT + 18}
            y2={padT + plotH}
            stroke="rgba(20, 184, 166, 0.65)"
            strokeDasharray="3 3"
            strokeWidth="1.2"
          />
          <text
            x={xDoor - 3}
            y={padT + 27}
            textAnchor="end"
            fontSize="7.5"
            fontWeight="600"
            fill="#5eead4"
          >
            BPE+Pb Door
          </text>

          {/* Curves: Direct Room (Emerald) & Maze Pathway (Violet) */}
          {directPath && (
            <path d={directPath} fill="none" stroke="#34d399" strokeWidth="2.1" strokeOpacity="0.9" />
          )}
          {mazePath && (
            <path d={mazePath} fill="none" stroke="#c084fc" strokeWidth="2.3" strokeOpacity="0.95" />
          )}

          {/* Direct Room Data Points + ±1σ Error Bars */}
          {directPts.map((p) => {
            if (p.unresolved) return null;
            const cx = toX(p.distM);
            const cy = toY(p.val);
            const yTop = toY(p.val * (1 + p.unc));
            const yBot = toY(Math.max(p.val * Math.max(0.05, 1 - p.unc), 1e-6));
            const labelDy = p.pos_id === "P06" || p.pos_id === "P05" ? 13 : -8;
            return (
              <g
                key={`dir-${p.pos_id}`}
                onMouseEnter={() => setHovered(p)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer"
              >
                <line x1={cx} x2={cx} y1={yTop} y2={yBot} stroke="rgba(52,211,153,0.65)" strokeWidth="1.2" />
                <line x1={cx - 3} x2={cx + 3} y1={yTop} y2={yTop} stroke="rgba(52,211,153,0.65)" strokeWidth="1.1" />
                <line x1={cx - 3} x2={cx + 3} y1={yBot} y2={yBot} stroke="rgba(52,211,153,0.65)" strokeWidth="1.1" />
                <circle cx={cx} cy={cy} r="4.2" fill="#075C3B" stroke="#ffffff" strokeWidth="1.4">
                  <title>{`${p.pos_id} (${p.label}) | r = ${p.distM.toFixed(2)} m | ${p.val.toExponential(3)} mSv/Gy (±${(100 * p.unc).toFixed(1)}%)`}</title>
                </circle>
                <text x={cx} y={cy + labelDy} textAnchor="middle" fontSize="8" fontWeight="700" fill="#e4e4e7">
                  {p.pos_id}
                </text>
              </g>
            );
          })}

          {/* Maze Pathway Data Points (P09, P10 resolved; P11 honest 95% Poisson Upper Bound) */}
          {mazePts
            .filter((p) => p.pos_id !== "P08")
            .map((p) => {
              const cx = toX(p.distM);
              if (p.unresolved && p.ub) {
                const cyUb = toY(p.ub);
                return (
                  <g
                    key={`maze-${p.pos_id}`}
                    onMouseEnter={() => setHovered(p)}
                    onMouseLeave={() => setHovered(null)}
                    className="cursor-pointer"
                  >
                    {/* Downward-pointing hollow amber triangle for 95% Poisson Upper Bound */}
                    <polygon
                      points={`${cx - 5},${cyUb - 4} ${cx + 5},${cyUb - 4} ${cx},${cyUb + 5}`}
                      fill="rgba(245,158,11,0.22)"
                      stroke="#f59e0b"
                      strokeWidth="1.4"
                    >
                      <title>{`${p.pos_id} (${p.label}) | d = ${p.distM.toFixed(2)} m | 0 events: 95% Upper Bound < ${p.ub.toExponential(2)} mSv/Gy`}</title>
                    </polygon>
                    <line x1={cx} x2={cx} y1={cyUb + 5} y2={Math.min(padT + plotH - 2, cyUb + 16)} stroke="#f59e0b" strokeWidth="1.1" strokeDasharray="2 1" />
                    <text x={cx} y={cyUb - 8} textAnchor="middle" fontSize="8" fontWeight="700" fill="#fcd34d">
                      {p.pos_id} (UB)
                    </text>
                  </g>
                );
              }
              if (p.unresolved) return null;
              const cy = toY(p.val);
              const yTop = toY(p.val * (1 + p.unc));
              const yBot = toY(Math.max(p.val * Math.max(0.05, 1 - p.unc), 1e-6));
              return (
                <g
                  key={`maze-${p.pos_id}`}
                  onMouseEnter={() => setHovered(p)}
                  onMouseLeave={() => setHovered(null)}
                  className="cursor-pointer"
                >
                  <line x1={cx} x2={cx} y1={yTop} y2={yBot} stroke="rgba(192,132,252,0.72)" strokeWidth="1.2" />
                  <line x1={cx - 3} x2={cx + 3} y1={yTop} y2={yTop} stroke="rgba(192,132,252,0.72)" strokeWidth="1.1" />
                  <line x1={cx - 3} x2={cx + 3} y1={yBot} y2={yBot} stroke="rgba(192,132,252,0.72)" strokeWidth="1.1" />
                  <rect
                    x={cx - 3.8}
                    y={cy - 3.8}
                    width="7.6"
                    height="7.6"
                    transform={`rotate(45 ${cx} ${cy})`}
                    fill="#9333ea"
                    stroke="#ffffff"
                    strokeWidth="1.3"
                  >
                    <title>{`${p.pos_id} (${p.label}) | Maze d = ${p.distM.toFixed(2)} m | ${p.val.toExponential(3)} mSv/Gy (±${(100 * p.unc).toFixed(1)}%)`}</title>
                  </rect>
                  <text x={cx} y={cy - 8} textAnchor="middle" fontSize="8" fontWeight="700" fill="#e9d5ff">
                    {p.pos_id}
                  </text>
                </g>
              );
            })}

          {/* Axes */}
          <line x1={padL} x2={padL + plotW} y1={padT + plotH} y2={padT + plotH} stroke="rgba(255,255,255,0.32)" />
          <line x1={padL} x2={padL} y1={padT} y2={padT + plotH} stroke="rgba(255,255,255,0.32)" />

          {/* Axis Labels */}
          <text
            x={13}
            y={padT + plotH / 2}
            transform={`rotate(-90 13 ${padT + plotH / 2})`}
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill="#e4e4e7"
          >
            {yAxisLabel}
          </text>
          <text
            x={padL + plotW / 2}
            y={h - 6}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fill="#d4d4d8"
          >
            Distance from Isocentre [m] (Direct Room Euclidean r ≤ 4.56 m | L-Maze Centerline Path &gt; 4.56 m)
          </text>
        </svg>
      </div>

      {/* Interactive Legend & Point Readout Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-zinc-400 border-t border-white/10 pt-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5 text-zinc-200">
            <span className="w-2.5 h-2.5 rounded-full bg-[#075C3B] border border-white inline-block" /> Direct Room (P01 to P08)
          </span>
          <span className="flex items-center gap-1.5 text-zinc-200">
            <span className="w-2.5 h-2.5 bg-purple-600 border border-white inline-block rotate-45" /> Maze Pathway (P09, P10)
          </span>
          <span className="flex items-center gap-1.5 text-amber-300">
            <span>▽</span> P11 95% Poisson Upper Bound (0 events)
          </span>
        </div>
        {hovered ? (
          <div className="font-mono text-white bg-white/[0.06] border border-white/15 rounded-lg px-2.5 py-0.5">
            {hovered.pos_id} ({hovered.label}) · d = {hovered.distM.toFixed(2)} m ·{" "}
            {hovered.unresolved
              ? `< ${(hovered.ub || 0).toExponential(2)} mSv/Gy (95% UB)`
              : `${hovered.val.toExponential(3)} mSv/Gy (±${(100 * hovered.unc).toFixed(1)}%)`}
          </div>
        ) : (
          <span className="font-mono text-[10px] text-zinc-500">
            Hover any point for exact coordinates, distance [m], and ±1σ uncertainty
          </span>
        )}
      </div>
    </div>
  );
}
