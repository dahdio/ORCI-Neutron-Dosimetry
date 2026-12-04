import React from "react";

/**
 * Permanent Room & IEC 61217 Coordinate System Reference Diagram (Audit Problem 10)
 * Explicitly defines X/Y/Z room coordinates, isocentre (0,0,0), couch/gantry axis (Y),
 * gantry rotation directions (0°, 90°, 180°, 270°), L-maze (-X) & East primary wall (+X).
 */
export default function IECCoordinateDiagram() {
  return (
    <div className="glass-panel-dense p-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="text-xs font-semibold uppercase tracking-widest text-zinc-200">
          ORCI Bunker &amp; IEC 61217 Gantry Coordinate Convention
        </h4>
        <span className="text-[10px] font-mono glass-chip px-2.5 py-0.5 rounded-full text-zinc-300">
          Origin (0, 0, 0) = Isocentre (z = 129.5 cm above floor)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        {/* Left: Cross-section looking along +Y (toward gantry stand) showing Gantry Rotation */}
        <svg viewBox="0 0 360 220" className="w-full h-auto bg-slate-950/70 rounded-lg border border-slate-800">
          <text x="12" y="18" fill="#94a3b8" fontSize="10" fontWeight="700">
            Transverse Plane (X–Z, looking along +Y couch axis)
          </text>
          {/* Vault outline */}
          <rect x="75" y="42" width="210" height="140" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="4 3" />
          {/* Left Maze side (-X) & Right Primary Wall (+X) */}
          <rect x="20" y="42" width="55" height="140" fill="rgba(168,85,247,0.12)" stroke="#a855f7" strokeWidth="1" />
          <text x="47" y="108" textAnchor="middle" fill="#d8b4fe" fontSize="9" fontWeight="700">L-MAZE</text>
          <text x="47" y="121" textAnchor="middle" fill="#c084fc" fontSize="8">(-X side)</text>

          <rect x="285" y="42" width="55" height="140" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" strokeWidth="1" />
          <text x="312" y="108" textAnchor="middle" fill="#fcd34d" fontSize="9" fontWeight="700">PRIMARY</text>
          <text x="312" y="121" textAnchor="middle" fill="#fbbf24" fontSize="8">WALL (+X)</text>

          {/* Axes at Isocentre (180, 112) */}
          <line x1="180" y1="112" x2="275" y2="112" stroke="#ef4444" strokeWidth="2" />
          <polygon points="275,112 267,108 267,116" fill="#ef4444" />
          <text x="258" y="104" fill="#fca5a5" fontSize="10" fontWeight="700">+X</text>

          <line x1="180" y1="112" x2="180" y2="48" stroke="#3b82f6" strokeWidth="2" />
          <polygon points="180,48 176,56 184,56" fill="#3b82f6" />
          <text x="187" y="57" fill="#93c5fd" fontSize="10" fontWeight="700">+Z (Up)</text>

          {/* Gantry orbit circle */}
          <circle cx="180" cy="112" r="46" fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeDasharray="3 3" />
          {/* Isocentre dot */}
          <circle cx="180" cy="112" r="4" fill="#22d3ee" />
          <text x="186" y="125" fill="#67e8f9" fontSize="9" fontWeight="700">Iso (0,0,0)</text>

          {/* Gantry 0° (head at +Z pointing down) */}
          <circle cx="180" cy="66" r="5" fill="#10b981" />
          <text x="180" y="37" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontWeight="700">0° (Head +Z, Beam Down)</text>

          {/* Gantry 90° (head at +X pointing -X toward maze) */}
          <circle cx="226" cy="112" r="5" fill="#f97316" />
          <text x="234" y="137" fill="#fdba74" fontSize="8.5" fontWeight="700">90° (Beam → Maze)</text>

          {/* Gantry 180° (head at -Z pointing up) */}
          <circle cx="180" cy="158" r="5" fill="#eab308" />
          <text x="180" y="198" textAnchor="middle" fill="#fde047" fontSize="9" fontWeight="700">180° (Head -Z, Beam Up)</text>

          {/* Gantry 270° (head at -X pointing +X toward primary wall) */}
          <circle cx="134" cy="112" r="5" fill="#38bdf8" />
          <text x="86" y="137" fill="#7dd3fc" fontSize="8.5" fontWeight="700">270° (→ +X Wall)</text>
        </svg>

        {/* Right: Exact Coordinate Rules Table */}
        <div className="space-y-2 text-xs">
          <div className="bg-slate-800/70 rounded-lg p-3 border border-slate-700">
            <div className="font-bold text-sky-300 mb-1.5">Geant4 Room Axes (TreatmentRoomConstruction.cc)</div>
            <ul className="space-y-1 text-[11px] text-slate-300">
              <li><span className="text-red-400 font-mono font-bold">+X</span> : East toward 2.2 m Primary Concrete Wall (<code className="text-sky-300">+350..+570 cm</code>)</li>
              <li><span className="text-red-400 font-mono font-bold">-X</span> : West toward Inner Maze Wall &amp; L-Maze (<code className="text-sky-300">-350..-660 cm</code>)</li>
              <li><span className="text-emerald-400 font-mono font-bold">+Y</span> : North along couch axis toward LINAC Stand (<code className="text-sky-300">+165..+310 cm</code>)</li>
              <li><span className="text-emerald-400 font-mono font-bold">-Y</span> : South along couch foot &amp; Maze Entrance Door (<code className="text-sky-300">-310..-319 cm</code>)</li>
              <li><span className="text-sky-400 font-mono font-bold">+Z</span> : Vertical upward toward Ceiling (<code className="text-sky-300">+170.5 cm</code>; floor at <code className="text-sky-300">-129.5 cm</code>)</li>
            </ul>
          </div>
          <div className="bg-slate-800/70 rounded-lg p-3 border border-slate-700 text-[11px] text-slate-300">
            <div className="font-bold text-amber-300 mb-1">Independent 4-Gantry Geant4 Source Rotations</div>
            Each gantry scenario rotates the Stage A leakage phase space via{" "}
            <code className="text-sky-300">pos.rotateY(θ); dir.rotateY(θ)</code> inside Geant4 C++ (
            <code className="text-sky-300">PhaseSpaceSource.cc</code>) and executes an independent Monte Carlo room transport run, never post-rotated heatmaps.
          </div>
        </div>
      </div>
    </div>
  );
}
