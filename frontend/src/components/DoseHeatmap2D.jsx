import React, { useEffect, useRef, useState } from "react";
import { turboColor } from "./LinacBunker3D.jsx";

export default function DoseHeatmap2D({ map2d, positions = [], metric = "hstar10" }) {
  const canvasRef = useRef(null);
  const [hoverInfo, setHoverInfo] = useState(null);

  const grid = map2d?.[metric] || [];
  const xs = map2d?.x || [];
  const ys = map2d?.y || [];
  const nx = xs.length;
  const ny = ys.length;

  let maxVal = 1e-6;
  for (let r = 0; r < ny; r++) {
    for (let c = 0; c < nx; c++) {
      if (grid[r]?.[c] > maxVal) maxVal = grid[r][c];
    }
  }
  const minLog = Math.log10(maxVal * 1e-4);
  const maxLog = Math.log10(maxVal);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !nx || !ny) return;
    canvas.width = nx;
    canvas.height = ny;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(nx, ny);

    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        const val = grid[iy]?.[ix] || 0;
        // Flip Y so +y (North) is at top of floorplan and -y (Door) is at bottom
        const py = ny - 1 - iy;
        const pIdx = (py * nx + ix) * 4;
        if (val <= 0) {
          img.data[pIdx] = 11;
          img.data[pIdx + 1] = 22;
          img.data[pIdx + 2] = 44;
          img.data[pIdx + 3] = 255;
        } else {
          const t = (Math.log10(Math.max(val, maxVal * 1e-4)) - minLog) / Math.max(1e-6, maxLog - minLog);
          const col = turboColor(t);
          img.data[pIdx] = Math.round(col.r * 255);
          img.data[pIdx + 1] = Math.round(col.g * 255);
          img.data[pIdx + 2] = Math.round(col.b * 255);
          img.data[pIdx + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [grid, nx, ny, maxVal, minLog, maxLog]);

  if (!nx || !ny) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-slate-400">
        No 2D floorplan grid loaded.
      </div>
    );
  }

  const xMin = -750, xMax = 450, yMin = -400, yMax = 400;
  const toSvgX = (x) => ((x - xMin) / (xMax - xMin)) * 100;
  const toSvgY = (y) => ((yMax - y) / (yMax - yMin)) * 100;

  const walls = [
    [350, -400, 450, 400],
    [-750, -400, -660, 400],
    [-660, 310, 350, 400],
    [-460, -400, 350, -310],
    [-460, -310, -350, 110],
  ];

  const unit = metric === "hstar10" ? "mSv/Gy" : "n/cm²/Gy";

  return (
    <div className="flex items-stretch gap-3 w-full h-full p-3">
      <div className="relative flex-1 bg-[#0b162c] rounded-lg overflow-hidden border border-slate-300">
        <canvas
          ref={canvasRef}
          style={{ imageRendering: "auto" }}
          className="w-full h-full block object-fill"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const fx = (e.clientX - rect.left) / rect.width;
            const fy = (e.clientY - rect.top) / rect.height;
            const ix = Math.min(nx - 1, Math.max(0, Math.floor(fx * nx)));
            const iy = Math.min(ny - 1, Math.max(0, ny - 1 - Math.floor(fy * ny)));
            setHoverInfo({
              x: xs[ix],
              y: ys[iy],
              val: grid[iy]?.[ix] || 0,
            });
          }}
          onMouseLeave={() => setHoverInfo(null)}
        />

        {/* Architectural Floorplan Overlay (Image 2 style) */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
          {walls.map(([x0, y0, x1, y1], i) => (
            <rect
              key={i}
              x={toSvgX(x0)}
              y={toSvgY(y1)}
              width={toSvgX(x1) - toSvgX(x0)}
              height={toSvgY(y0) - toSvgY(y1)}
              fill="rgba(15,23,42,0.42)"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="0.45"
            />
          ))}
          {/* Shielded BPE+Pb Door */}
          <rect
            x={toSvgX(-660)}
            y={toSvgY(-310)}
            width={toSvgX(-460) - toSvgX(-660)}
            height={Math.max(1.2, toSvgY(-325) - toSvgY(-310))}
            fill="#14b8a6"
            stroke="#ffffff"
            strokeWidth="0.4"
          />
          {/* Treatment Couch & LINAC Stand Outline */}
          <rect
            x={toSvgX(-25)}
            y={toSvgY(70)}
            width={toSvgX(25) - toSvgX(-25)}
            height={toSvgY(-130) - toSvgY(70)}
            fill="rgba(15,23,42,0.28)"
            stroke="#e2e8f0"
            strokeWidth="0.4"
          />
          <rect
            x={toSvgX(-62)}
            y={toSvgY(235)}
            width={toSvgX(62) - toSvgX(-62)}
            height={toSvgY(145) - toSvgY(235)}
            fill="rgba(241,245,249,0.28)"
            stroke="#ffffff"
            strokeWidth="0.4"
          />
          {/* P01–P11 Scoring Pins (staggered labels prevent vertical-column overlap) */}
          {positions.map((p) => {
            const labelOffset = {
              P01: [-5.8, -1.2],
              P02: [1.5, -0.5],
              P03: [1.5, 2.2],
              P04: [-5.5, 0.8],
              P05: [1.5, 1.0],
              P06: [1.5, -1.6],
              P07: [1.5, 2.8],
              P08: [1.5, -0.8],
              P09: [1.5, -0.5],
              P10: [1.5, -0.5],
              P11: [1.5, 0.6],
            }[p.pos_id] || [1.4, -0.6];
            const cx = toSvgX(p.x_cm);
            const cy = toSvgY(p.y_cm);
            return (
              <g key={p.pos_id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="1.05"
                  fill="#22d3ee"
                  stroke="#0f172a"
                  strokeWidth="0.35"
                />
                <text
                  x={cx + labelOffset[0]}
                  y={cy + labelOffset[1]}
                  fill="#ffffff"
                  stroke="#0f172a"
                  strokeWidth="0.28"
                  paintOrder="stroke"
                  fontSize="2.6"
                  fontWeight="700"
                >
                  {p.pos_id}
                </text>
              </g>
            );
          })}
        </svg>

        {hoverInfo && (
          <div className="pointer-events-none absolute top-2 left-2 bg-slate-900/90 text-white text-[11px] px-2.5 py-1 rounded border border-slate-600 shadow">
            ({hoverInfo.x.toFixed(0)}, {hoverInfo.y.toFixed(0)} cm):{" "}
            <span className="font-mono font-bold text-amber-300">
              {hoverInfo.val > 0 ? hoverInfo.val.toExponential(2) : "0"} {unit}
            </span>
          </div>
        )}
      </div>

      {/* Vertical Jet/Turbo Colorbar (Dark Glass) */}
      <div className="flex flex-col items-center justify-between w-14 text-[10px] font-semibold text-zinc-200 py-1">
        <div className="text-center leading-tight">
          <div className="text-white">{metric === "hstar10" ? "H*(10)" : "Fluence"}</div>
          <div className="text-[9px] text-zinc-400">{unit}</div>
        </div>
        <div className="flex items-stretch gap-1.5 flex-1 my-1.5 w-full justify-center">
          <div
            className="w-3.5 rounded border border-white/20"
            style={{
              background:
                "linear-gradient(to bottom, #ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #2563eb, #1e1b4b)",
            }}
          />
          <div className="flex flex-col justify-between text-[9px] font-mono text-zinc-300">
            <span>{maxVal.toExponential(1)}</span>
            <span>{(maxVal * 1e-1).toExponential(0)}</span>
            <span>{(maxVal * 1e-2).toExponential(0)}</span>
            <span>{(maxVal * 1e-3).toExponential(0)}</span>
            <span>{(maxVal * 1e-4).toExponential(0)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
