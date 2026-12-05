import React, { useState } from "react";
import LinacBunker3D from "./LinacBunker3D";
import { VIZ_MODES } from "./bunkerVizModes";
import DoseHeatmap2D from "./DoseHeatmap2D";
import EnergySpectrumChart from "./EnergySpectrumChart";
import DoseByPositionChart from "./DoseByPositionChart";
import IECCoordinateDiagram from "./IECCoordinateDiagram";
import LinacInternal3D from "./LinacInternal3D";

const STATUS_BADGE = {
  Verified: "bg-[#075C3B]/80 text-white border-white/25",
  Reference: "bg-white/10 text-white border-white/20",
  Assumed: "bg-amber-500/15 text-amber-200 border-amber-400/30",
  Hypothetical: "bg-white/5 text-zinc-300 border-white/15",
};

export function ProvenanceBadge({ status }) {
  const cls = STATUS_BADGE[status] || "bg-white/10 text-zinc-200 border-white/15";
  return (
    <span className={`inline-block text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${cls}`}>
      {status}
    </span>
  );
}

// =============================================================================
// PAGE 02: FACILITY & GEOMETRY (4 Sub-tabs: LINAC | Room+IEC | Patient Phantom | Materials)
// =============================================================================
export function FacilityGeometryPage({ provenance, stageB }) {
  const [tab, setTab] = useState("phantom");
  const [anatomyVis, setAnatomyVis] = useState({ body: true, spine: true, lungs: true, heart: true, tumour: true });
  const [displayMode, setDisplayMode] = useState("transparent");
  const [bodyOpacity, setBodyOpacity] = useState(0.42);
  const params = provenance?.facility_parameters || [];
  const materials = provenance?.materials || [];

  const applyDisplayMode = (mode) => {
    setDisplayMode(mode);
    if (mode === "external") {
      setBodyOpacity(0.95);
      setAnatomyVis({ body: true, spine: false, lungs: false, heart: false, tumour: false });
    } else if (mode === "transparent") {
      setBodyOpacity(0.38);
      setAnatomyVis({ body: true, spine: true, lungs: true, heart: true, tumour: true });
    } else if (mode === "anatomical") {
      setBodyOpacity(0.14);
      setAnatomyVis({ body: true, spine: true, lungs: true, heart: true, tumour: true });
    } else if (mode === "dose") {
      setBodyOpacity(0.35);
      setAnatomyVis({ body: true, spine: true, lungs: true, heart: true, tumour: true });
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 02</div>
          <h2 className="text-base font-semibold text-white">Facility Model, Bunker Geometry, Patient Phantom &amp; Materials</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Explicit provenance separation between verified regulatory data, literature references, assumed baseline dimensions, and ICRP 110 tissue-equivalent phantom geometry.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-black/50 border border-white/12 p-1 rounded-xl text-xs">
          {[
            { id: "linac", label: "LINAC Geometry" },
            { id: "geometry", label: "Bunker & IEC" },
            { id: "phantom", label: "Patient Phantom" },
            { id: "materials", label: "Materials & S(α,β)" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer transition ${
                tab === t.id ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-panel border-amber-400/25 px-4 py-3 text-xs text-amber-200/90">
        <strong className="text-white">Facility-Data Provenance Notice:</strong> Bunker walls, L-maze dimensions, door layers, and weekly workload are currently modeled as a{" "}
        <strong className="text-white">representative ORCI baseline</strong> (NCRP Report No. 151 / IAEA SRS-47) pending official ORCI/TAEC engineering blueprints and commissioning logs.
      </div>

      {tab === "linac" && (
        <div className="glass-panel-dense overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
            Facility &amp; LINAC Parameter Provenance Registry
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="text-left px-4 py-2.5">Category</th>
                  <th className="text-left px-4 py-2.5">Parameter</th>
                  <th className="text-left px-4 py-2.5">Modelled Value</th>
                  <th className="text-left px-4 py-2.5">Provenance</th>
                  <th className="text-left px-4 py-2.5">Basis / Required Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {params.map((p, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-2.5 font-semibold text-zinc-300">{p.category}</td>
                    <td className="px-4 py-2.5 text-white font-medium">{p.parameter}</td>
                    <td className="px-4 py-2.5 font-mono text-zinc-200">{p.value}</td>
                    <td className="px-4 py-2.5"><ProvenanceBadge status={p.status} /></td>
                    <td className="px-4 py-2.5 text-zinc-400">{p.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "geometry" && (
        <div className="space-y-4">
          <IECCoordinateDiagram />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 glass-panel overflow-hidden">
              <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex justify-between">
                <span className="text-white">Interactive 3D Reconstructed Treatment Room (Overlap-Free)</span>
                <span className="text-zinc-400">Drag to rotate · Scroll to zoom</span>
              </div>
              <div className="h-[390px]">
                <LinacBunker3D
                  gantryAngleDeg={stageB?.meta?.gantry_angle_deg || 0}
                  positions={stageB?.positions || []}
                  trajectories={stageB?.trajectories || []}
                  volume3d={stageB?.volume3d}
                  phantomMode={stageB?.phantom_mode || "anthro"}
                />
              </div>
            </div>
            <div className="lg:col-span-5 glass-panel p-5 space-y-3 text-xs">
              <h3 className="font-semibold uppercase tracking-widest text-[11px] text-zinc-300">
                Structural Geometry Summary
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  ["Main Vault Clear", "7.0 × 6.2 × 3.0 m³", "Assumed"],
                  ["East Primary Wall", "2.20 m Concrete", "Assumed"],
                  ["Floor / Ceiling", "0.80 m / 1.90 m", "Assumed"],
                  ["Inner Maze Baffle", "1.10 m Concrete", "Assumed"],
                  ["L-Maze Corridor", "2.0 m wide × 6.2 m", "Assumed"],
                  ["Shielded Door", "6 cm BPE + 3 cm Pb", "Assumed"],
                  ["Isocentre Height", "129.5 cm above floor", "Reference"],
                  ["Scoring Spheres", "P01-P03 R=12; P04-P11 R=25 cm", "Reference"],
                ].map(([k, v, st]) => (
                  <div key={k} className="bg-white/[0.03] border border-white/10 rounded-xl p-3">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-medium text-zinc-400">{k}</span>
                      <ProvenanceBadge status={st} />
                    </div>
                    <div className="font-mono font-semibold text-white text-[11px]">{v}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "phantom" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 70% Left Viewport: Synchronized 3D Geant4 Anthropomorphic Phantom */}
          <div className="lg:col-span-8 glass-panel overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex justify-between">
              <span className="text-white">Geant4 Anthropomorphic Human Phantom on Couch (Supine, 31/31 Overlap-Free)</span>
              <span className="font-mono text-zinc-400">MODE: {displayMode.toUpperCase()}</span>
            </div>
            <div className="h-[480px]">
              <LinacBunker3D
                gantryAngleDeg={stageB?.meta?.gantry_angle_deg || 0}
                positions={stageB?.positions || []}
                trajectories={displayMode === "dose" ? [] : (stageB?.trajectories || [])}
                volume3d={stageB?.volume3d}
                initialRenderMode={displayMode === "dose" ? "fog" : "tracks"}
                phantomMode="anthro"
                anatomyVisibility={anatomyVis}
                bodyOpacity={bodyOpacity}
              />
            </div>
          </div>

          {/* 30% Right Panel: Patient Phantom Configuration, Anatomy Checkboxes & Display Modes */}
          <div className="lg:col-span-4 glass-panel p-5 space-y-5 text-xs">
            <div>
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400 mb-2.5">
                Patient Phantom Configuration
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["Patient Model", "ICRP 110 Tissue Phantom"],
                  ["Position", "Supine (z = -15.4..+4.6 cm)"],
                  ["Geometry", "10 Geant4 C++ Volumes"],
                  ["Scoring", "Separate Organ + P01-P11"],
                ].map(([k, v]) => (
                  <div key={k} className="bg-white/[0.03] border border-white/10 rounded-xl p-2.5">
                    <div className="text-[10px] text-zinc-400">{k}</div>
                    <div className="font-semibold text-white text-[11px] mt-0.5">{v}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400 mb-2.5">
                Anatomy Visibility (Live 3D Sync)
              </h3>
              <div className="space-y-2">
                {[
                  ["body", "External Body (ORCI_SoftTissue_TS, 1.04 g/cm³)"],
                  ["spine", "Skeleton / Spine (ORCI_Bone_TS, 1.92 g/cm³)"],
                  ["lungs", "Lungs L+R (ORCI_Lung_TS, 0.26 g/cm³)"],
                  ["heart", "Heart & Liver (Soft Organ Regions)"],
                  ["tumour", "Tumour Target at Isocentre (0, 0, 0)"],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2.5 cursor-pointer text-zinc-200">
                    <input
                      type="checkbox"
                      checked={anatomyVis[key]}
                      onChange={(e) => setAnatomyVis((prev) => ({ ...prev, [key]: e.target.checked }))}
                      className="accent-[#075C3B]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between font-medium text-zinc-300 mb-1.5">
                <span>Body Transparency / Opacity</span>
                <span className="font-mono text-white">{Math.round(bodyOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={Math.round(bodyOpacity * 100)}
                onChange={(e) => setBodyOpacity(Number(e.target.value) / 100)}
                className="w-full accent-[#075C3B] cursor-pointer"
              />
            </div>

            <div>
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400 mb-2">
                Visualization Modes
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["external", "External View"],
                  ["transparent", "Transparent View"],
                  ["anatomical", "Anatomical View"],
                  ["dose", "Dose Overlay"],
                ].map(([id, lbl]) => (
                  <button
                    key={id}
                    onClick={() => applyDisplayMode(id)}
                    className={`px-3 py-2 rounded-xl font-semibold text-[11px] cursor-pointer ${
                      displayMode === id ? "btn-primary" : "btn-secondary"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3 text-[10.5px] text-zinc-400 leading-relaxed">
              <strong className="text-zinc-200">Static Computational Phantom:</strong> Positioned in exact Geant4 room coordinates (supine, no respiratory motion). Organ absorbed dose is scored independently of P01 to P11 ambient dose equivalent H*(10).
            </div>
          </div>
        </div>
      )}

      {tab === "materials" && (
        <div className="glass-panel-dense overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex justify-between">
            <span className="uppercase tracking-widest text-zinc-200">Material Composition &amp; Geant4 Thermal Scattering Law S(α,β)</span>
            <span className="font-mono text-zinc-400">G4ThermalNeutrons + G4NDL4.7.1</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="text-left px-4 py-2.5">Geant4 Material</th>
                  <th className="text-right px-4 py-2.5">ρ [g/cm³]</th>
                  <th className="text-left px-4 py-2.5">Elemental Composition (wt%)</th>
                  <th className="text-left px-4 py-2.5">Thermal Scattering Kernel</th>
                  <th className="text-left px-4 py-2.5">Physical Justification &amp; Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {materials.map((m) => (
                  <tr key={m.material} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-2.5 font-mono font-semibold text-white">
                      {m.material}
                      <div className="text-[10px] font-sans font-normal text-zinc-400 mt-0.5">{m.role}</div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-zinc-200">{m.density_g_cm3.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-[11px] text-zinc-300 max-w-xs">{m.composition}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-emerald-300">{m.ts_element}</td>
                    <td className="px-4 py-2.5 text-[11px] text-zinc-400">
                      <div>{m.ts_justification}</div>
                      <div className="mt-1 text-[10px] font-semibold text-zinc-300">Status: {m.status}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// PAGE 03: SIMULATION SETUP (4 Run Modes + Deep Green Launch Button)
// =============================================================================
export function SimulationSetupPage({
  runEnergy, setRunEnergy,
  runGantry, setRunGantry,
  runConcreteH, setRunConcreteH,
  runParticles, setRunParticles,
  runMode, setRunMode,
  runFieldSize, setRunFieldSize,
  runPhantomMode, setRunPhantomMode,
  runSeed, setRunSeed,
  runStatus,
  onLaunch,
}) {
  const presets = [
    { mode: "Preview", n: 2000, desc: "Fast visual check (~15 s). Not for quantitative reporting." },
    { mode: "Development", n: 15000, desc: "Geometry & physics debugging (~1.5 min)." },
    { mode: "Production", n: 60000, desc: "Research calculation aiming for ≤10% at vault positions (~4-5 min)." },
    { mode: "Validation", n: 100000, desc: "High-precision benchmark & maze convergence (~8 min)." },
  ];

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5">
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 03</div>
        <h2 className="text-base font-semibold text-white">Geant4 Monte Carlo Simulation Setup</h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Configure accelerator, patient phantom, concrete shielding, and Monte Carlo run-mode parameters before launching a live Geant4 11.5.0 MT execution.
        </p>
      </div>

      {/* Run Mode Presets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {presets.map((p) => (
          <button
            key={p.mode}
            onClick={() => { setRunMode(p.mode); setRunParticles(p.n); }}
            className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
              runMode === p.mode
                ? "bg-[#075C3B]/80 border-white/30 shadow-[0_0_24px_rgba(7,92,59,0.4)]"
                : "glass-panel hover:bg-white/[0.06]"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-white">{p.mode}</span>
              <span className="font-mono text-xs font-semibold text-zinc-200">N = {p.n.toLocaleString()}</span>
            </div>
            <p className="text-[11px] text-zinc-300 leading-snug">{p.desc}</p>
          </button>
        ))}
      </div>

      {/* Parameter Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-panel p-5 space-y-3.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-300">
            A · LINAC Beam &amp; Patient Geometry Parameters
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <label className="space-y-1.5">
              <span className="text-zinc-300 font-medium block">Photon Beam Energy</span>
              <select value={runEnergy} onChange={(e) => setRunEnergy(Number(e.target.value))} className="w-full glass-input px-3 py-2">
                <option value={15}>15 MV (VitalBeam High-Energy)</option>
                <option value={10}>10 MV (Intermediate Energy)</option>
                <option value={6}>6 MV: Low-Energy Negative Control (Model-Specific)</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-300 font-medium block">Gantry Orientation (IEC Y-Axis)</span>
              <select value={runGantry} onChange={(e) => setRunGantry(Number(e.target.value))} className="w-full glass-input px-3 py-2">
                <option value={0}>0°: Head +Z (Beam Downward)</option>
                <option value={90}>90°: Head +X (Beam Toward L-Maze)</option>
                <option value={180}>180°: Head -Z (Beam Upward)</option>
                <option value={270}>270°: Head -X (Beam Toward Primary Wall)</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-300 font-medium block">Reference Field Size (100 cm SAD)</span>
              <select value={runFieldSize} onChange={(e) => setRunFieldSize(Number(e.target.value))} className="w-full glass-input px-3 py-2">
                <option value={10}>10 × 10 cm² (Reference)</option>
                <option value={20}>20 × 20 cm² (Large Field)</option>
                <option value={5}>5 × 5 cm² (Small Field)</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-300 font-medium block">Patient Phantom Mode (Stage B)</span>
              <select value={runPhantomMode} onChange={(e) => setRunPhantomMode(e.target.value)} className="w-full glass-input px-3 py-2">
                <option value="anthro">Patient-Present: Anthropomorphic Phantom</option>
                <option value="room_only">Room-Only: No Patient Phantom</option>
                <option value="slab">Calibration: 30×30×15 cm³ Water Slab</option>
              </select>
            </label>
          </div>
        </div>

        <div className="glass-panel p-5 space-y-3.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-300">
            B · Bunker Concrete &amp; Monte Carlo Settings
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <label className="space-y-1.5">
              <span className="text-zinc-300 font-medium block">Concrete Hydrogen Mass Fraction</span>
              <select value={runConcreteH} onChange={(e) => setRunConcreteH(Number(e.target.value))} className="w-full glass-input px-3 py-2">
                <option value={1.0}>1.0 wt% H: Ordinary Portland (Reference)</option>
                <option value={2.0}>2.0 wt% H: Elevated H Sensitivity</option>
                <option value={0.5}>0.5 wt% H: Dry Concrete Sensitivity</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-300 font-medium block">Transport Histories (Stage B)</span>
              <input
                type="number"
                min={500}
                max={200000}
                step={1000}
                value={runParticles}
                onChange={(e) => setRunParticles(Number(e.target.value))}
                className="w-full glass-input px-3 py-2 font-mono"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-300 font-medium block">Optional RNG Seed</span>
              <input
                type="text"
                placeholder="Default Geant4 seed"
                value={runSeed}
                onChange={(e) => setRunSeed(e.target.value)}
                className="w-full glass-input px-3 py-2 font-mono"
              />
            </label>
            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3 text-[11px] text-zinc-400">
              <div className="font-semibold text-white">Physics Engine (Locked)</div>
              Geant4 11.5.0 MT · QGSP_BIC_HP + EM Opt4 + G4ThermalNeutrons S(α,β) · 4 Threads
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-zinc-400">
          Selected configuration:{" "}
          <strong className="text-white font-mono">
            {runMode} · {runEnergy} MV · Gantry {runGantry}° · {runPhantomMode} · {runConcreteH.toFixed(1)} wt% H · N = {runParticles.toLocaleString()}
          </strong>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setRunMode("Development");
              setRunEnergy(15);
              setRunGantry(0);
              setRunConcreteH(1.0);
              setRunParticles(15000);
              setRunFieldSize(10);
              setRunPhantomMode("anthro");
              setRunSeed("");
            }}
            disabled={runStatus.status === "running"}
            className="btn-danger text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            Reset Defaults
          </button>
          <button
            onClick={onLaunch}
            disabled={runStatus.status === "running"}
            className="btn-primary text-xs font-semibold px-6 py-2.5 rounded-xl cursor-pointer"
          >
            {runStatus.status === "running"
              ? `Geant4 Running (${runStatus.progress_pct}%)...`
              : `Run ${runMode} Simulation`}
          </button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// PAGE 04: LINAC HEAD & NEUTRON SOURCE (Stage A + 8-Stage Internal Animation)
// =============================================================================
export function LinacSourcePage({ stageA15, stageA10, stageA06 }) {
  const [viewMode, setViewMode] = useState("animation");
  const [selectedEnergy, setSelectedEnergy] = useState("15MV");
  const active = selectedEnergy === "15MV" ? stageA15 : selectedEnergy === "10MV" ? stageA10 : stageA06;
  const s = active?.summary || {};
  const ps = active?.phase_space_stats || {};
  const comps = active?.component_stats || [];

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 04</div>
          <h2 className="text-base font-semibold text-white">LINAC Internal Beam Generation &amp; Stage A Photoneutron Source</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Interactive 8-stage electron-to-photoneutron cutaway animation paired with exact GB01 weight-preserving Geant4 Stage A yields.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1 bg-black/50 border border-white/12 p-1 rounded-xl text-xs">
            <button
              onClick={() => setViewMode("animation")}
              className={`px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer ${viewMode === "animation" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"}`}
            >
              8-Stage LINAC Animation
            </button>
            <button
              onClick={() => setViewMode("data")}
              className={`px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer ${viewMode === "data" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"}`}
            >
              Stage A Source Data
            </button>
          </div>
          {viewMode === "data" && (
            <div className="flex gap-1 bg-black/50 border border-white/12 p-1 rounded-xl text-xs">
              {[
                { id: "15MV", label: "15 MV" },
                { id: "10MV", label: "10 MV" },
                { id: "06MV", label: "6 MV Control" },
              ].map((e) => (
                <button
                  key={e.id}
                  onClick={() => setSelectedEnergy(e.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                    selectedEnergy === e.id ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {e.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {viewMode === "animation" && <LinacInternal3D stageABirths={stageA15?.births || []} />}

      {viewMode === "data" && (
        <>
          {active?.control_note && (
            <div className="glass-panel border-emerald-500/30 px-4 py-3 text-xs text-zinc-200">
              <strong className="text-white">6 MV: Low-Energy Negative Control (Model-Specific):</strong> {active.control_note}
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            {[
              ["Primary Electrons (Nₑ)", (s.n_primary_electrons || 0).toLocaleString(), `GB01 Bias ×${s.photo_nuclear_bias_factor || 1}`],
              ["Photoneutrons Born", `${(s.photoneutrons_born_raw || 0).toLocaleString()} raw`, `Weighted sum = ${(s.photoneutrons_born_weighted || 0).toFixed(2)}`],
              ["Phase-Space Records", `${(ps.n_leakage_records || 0).toLocaleString()}`, `ESS = ${ps.effective_sample_size || 0} | Src 1σ ±${ps.source_rel_unc_pct || 0}%`],
              ["Head Leakage Fraction", `${(100 * (s.leakage_fraction || 0)).toFixed(1)}%`, `Head capture = ${(100 * (s.head_capture_fraction || 0)).toFixed(1)}%`],
              ["Normalized Qₙ [n/Gy]", s.normalized_Qn_n_per_Gy ? s.normalized_Qn_n_per_Gy.toExponential(2) : "0", `D_γ,iso = ${s.iso_photon_dose_Gy_per_e ? s.iso_photon_dose_Gy_per_e.toExponential(2) : "0"} Gy/e⁻`],
            ].map(([label, val, sub]) => (
              <div key={label} className="glass-panel p-4">
                <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">{label}</div>
                <div className="text-xl font-bold font-mono text-white mt-1">{val}</div>
                <div className="text-[10px] text-zinc-400 mt-1">{sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 glass-panel overflow-hidden">
              <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex justify-between">
                <span className="text-white">3D LINAC Head Cutaway &amp; Geant4 (γ,n) Birth Vertices</span>
                <span className="text-zinc-400">Yellow dots: Stage A births</span>
              </div>
              <div className="h-[350px]">
                <LinacBunker3D
                  gantryAngleDeg={0}
                  stageABirths={active?.births || []}
                  initialXray={true}
                  trajectories={[]}
                />
              </div>
            </div>

            <div className="lg:col-span-6 glass-panel-dense overflow-hidden">
              <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
                Accelerator-Head Component Photoneutron Yield (±1σ)
              </div>
              <div className="p-5 space-y-3.5">
                {comps.length === 0 ? (
                  <div className="text-xs text-zinc-400 py-10 text-center">
                    Zero photoneutrons generated under this 6 MV low-energy negative control configuration.
                  </div>
                ) : (
                  comps.map((c) => (
                    <div key={c.component}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-medium text-white">{c.component}</span>
                        <span className="font-mono text-zinc-300">
                          <strong className="text-white">{c.fraction_pct.toFixed(1)}%</strong> ± {c.abs_unc_pct.toFixed(1)}%
                          <span className="text-[10px] text-zinc-500 ml-1.5">(wt={c.weighted_yield.toFixed(2)})</span>
                        </span>
                      </div>
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-[#075C3B] rounded-full" style={{ width: `${Math.min(100, c.fraction_pct)}%` }} />
                      </div>
                    </div>
                  ))
                )}
                <div className="pt-3 border-t border-white/10 text-[11px] text-zinc-400">
                  <strong className="text-zinc-200">Note:</strong> Weighted sum reflects GB01 importance-sampling weight conservation. Leakage surface is a spherical shell surrounding the LINAC head; weights transfer verbatim into Stage B.
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// =============================================================================
// PAGE 05: NEUTRON TRANSPORT & MAZE (4 Display Modes + Body Transparency)
// =============================================================================
export function NeutronTransportPage({ stageB, stageA15 }) {
  const [viewMode, setViewMode] = useState("fog");
  const [bodyOpacity, setBodyOpacity] = useState(0.40);
  const activeModeInfo = VIZ_MODES.find((m) => m.id === viewMode) || VIZ_MODES[0];

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 05</div>
          <h2 className="text-base font-semibold text-white">Stage B: 3D Particle Spread &amp; Transport Explorer (13 Modes)</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Switch seamlessly across all 10 Geant4 neutron spread representations, the 3D Mach-Cone wake, straight-line tracks, and discrete 3D voxels.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
            className="glass-input text-xs font-semibold px-3 py-1.5 cursor-pointer"
          >
            {VIZ_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.num} · {m.label} ({m.scope})
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-[11px] text-zinc-300 glass-chip rounded-xl px-3 py-1.5">
            Body Opacity
            <input
              type="range"
              min={10}
              max={95}
              value={Math.round(bodyOpacity * 100)}
              onChange={(e) => setBodyOpacity(Number(e.target.value) / 100)}
              className="w-16 accent-[#075C3B] cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Quick 13-Mode Pill Grid for Instant One-Click Switching */}
      <div className="glass-panel p-3 flex flex-wrap gap-1.5">
        {VIZ_MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setViewMode(m.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
              viewMode === m.id
                ? "btn-primary"
                : "btn-secondary text-zinc-300"
            }`}
          >
            {m.short}
          </button>
        ))}
      </div>

      <div className="glass-panel overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex flex-wrap justify-between gap-2">
          <span className="text-white">
            Active Mode {activeModeInfo.num}: {activeModeInfo.label}
          </span>
          <span className="font-mono text-zinc-400">Scope: {activeModeInfo.scope}</span>
        </div>
        <div className="h-[540px]">
          <LinacBunker3D
            gantryAngleDeg={stageB?.meta?.gantry_angle_deg || 0}
            positions={stageB?.positions || []}
            trajectories={stageB?.trajectories || []}
            volume3d={stageB?.volume3d}
            stageABirths={stageA15?.births || []}
            phantomMode={stageB?.phantom_mode || "anthro"}
            initialRenderMode={viewMode}
            onRenderModeChange={setViewMode}
            bodyOpacity={bodyOpacity}
          />
        </div>
      </div>

      <div className="glass-panel px-5 py-3.5 text-xs text-zinc-300">
        <strong className="text-white">Scientific Scope &amp; Provenance:</strong> Modes 01 to 10, 12, and 13 visualize real Geant4 11.5.0 MT spatial fluence, dose, and scatter data across{" "}
        <strong className="text-white font-mono">{(stageB?.meta?.n_stageB_histories || 0).toLocaleString()}</strong> Stage B neutron histories (48×32×14 grid &amp; sampled tracks). Mode 11 (<strong className="text-white">3D Mach-Cone Wake</strong>) is an interactive conceptual / detector-scale 3D visualization (blue leading front, red expanding V-shaped wake cone, green central core track) scaled to room dimensions for educational comparison.
      </div>
    </div>
  );
}

// =============================================================================
// PAGE 06: SPATIAL NEUTRON RESULTS (Tabs: P01-P11 | 2D Maps | 3D Voxels | Spectra)
// =============================================================================
export function SpatialResultsPage({ stageB }) {
  const [tab, setTab] = useState("table");
  const [map2dMetric, setMap2dMetric] = useState("hstar10");
  const [voxelMetric, setVoxelMetric] = useState("hstar10");
  const [volStyle, setVolStyle] = useState("fog");
  const [maxZLayer, setMaxZLayer] = useState(11);
  const [maxRelUnc, setMaxRelUnc] = useState(1.0);
  const [specPosA, setSpecPosA] = useState("P02");
  const [specPosB, setSpecPosB] = useState("P09");

  const positions = stageB?.positions || [];
  const vol = stageB?.volume3d || {};
  const totalVox = vol.total_voxels || 21504;
  const scoredVox = vol.scored_voxels || vol.voxels?.length || 0;
  const reliableVox = vol.reliable_voxels || 0;

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 06</div>
          <h2 className="text-base font-semibold text-white">Spatial Neutron Fluence, Spectra &amp; 3D Voxel Mapping</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Dedicated spatial results workspace with orthogonal History vs. Energy breakdowns, true per-event uncertainties, and zero-event 95% upper bounds.
          </p>
        </div>
        <div className="flex flex-wrap gap-1 bg-black/50 border border-white/12 p-1 rounded-xl text-xs">
          {[
            { id: "table", label: "P01-P11 Table" },
            { id: "map2d", label: "2D Spatial Maps" },
            { id: "voxels3d", label: "3D Voxel Mapping" },
            { id: "spectra", label: "Neutron Spectra" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                tab === t.id ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "table" && (
        <div className="space-y-4">
          <div className="glass-panel-dense overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex justify-between">
              <span className="uppercase tracking-widest text-zinc-200">P01 to P11 Spatial Fluence, Orthogonal Classifications &amp; Statistical Quality</span>
              <span className="text-zinc-400">History (Uncol+RScat = 100%) | Energy (Th+Epi+Fast = 100%)</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="text-left px-3 py-2.5">Pos</th>
                    <th className="text-left px-3 py-2.5">Location (XYZ cm, R)</th>
                    <th className="text-right px-3 py-2.5">Φ [n/cm²/Gy]</th>
                    <th className="text-right px-3 py-2.5">Ē [MeV]</th>
                    <th className="text-right px-3 py-2.5">Uncol / R-Scat</th>
                    <th className="text-right px-3 py-2.5">Th / Epi / Fast</th>
                    <th className="text-right px-3 py-2.5">Comb. 1σ (B)</th>
                    <th className="text-right px-3 py-2.5">Evts</th>
                    <th className="text-left px-3 py-2.5 whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {positions.map((p) => (
                    <tr key={p.pos_id} className="hover:bg-white/[0.03]">
                      <td className="px-3 py-2.5 font-mono font-bold text-white">{p.pos_id}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-white">{p.label}</div>
                        <div className="text-[10px] font-mono text-zinc-500">
                          ({p.x_cm}, {p.y_cm}, {p.z_cm}) R={p.radius_cm} cm
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold whitespace-nowrap text-zinc-100">
                        {p.stat_status === "unresolved" ? (
                          <span className="text-amber-300">&lt; {(p.upper_bound_95_phi_per_Gy || 0).toExponential(1)} (UB)</span>
                        ) : (
                          p.phi_total_per_Gy.toExponential(2)
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-zinc-300">
                        {p.stat_status === "unresolved" ? "N/A" : p.mean_energy_MeV.toFixed(3)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap text-zinc-300">
                        {p.stat_status === "unresolved" ? "N/A" : `${p.uncollided_pct.toFixed(0)}% / ${p.room_scattered_pct.toFixed(0)}%`}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap text-zinc-300">
                        {p.stat_status === "unresolved" ? "N/A" : `${p.thermal_pct.toFixed(0)}/${p.epithermal_pct.toFixed(0)}/${p.fast_pct.toFixed(0)}%`}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap text-zinc-200">
                        {p.stat_status === "unresolved"
                          ? "Unresolved"
                          : `±${(100 * p.rel_stat_unc_combined).toFixed(1)}% (${(100 * p.rel_stat_unc_stageB).toFixed(1)}%)`}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-zinc-400">{p.scoring_events}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span
                          className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            p.stat_status === "target_met"
                              ? "bg-[#075C3B]/80 text-white border-white/25"
                              : p.stat_status === "acceptable_preliminary"
                              ? "bg-white/10 text-zinc-200 border-white/20"
                              : p.stat_status === "unresolved"
                              ? "bg-red-500/15 text-red-200 border-red-400/30"
                              : "bg-amber-500/15 text-amber-200 border-amber-400/30"
                          }`}
                        >
                          {p.stat_status === "target_met"
                            ? "≤10% Met"
                            : p.stat_status === "acceptable_preliminary"
                            ? "Prelim (<25%)"
                            : p.stat_status === "unresolved"
                            ? "0 Events (UB)"
                            : "High Unc"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass-panel p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-300 mb-3">
              Spatial Profile: Ambient Dose Equivalent H*(10) Across P01 to P11
            </h3>
            <div className="h-56">
              <DoseByPositionChart positions={positions} />
            </div>
          </div>
        </div>
      )}

      {tab === "map2d" && (
        <div className="glass-panel overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <span className="text-white">2D Isocentre-Plane Spatial Map (z ∈ [-25, +25] cm, 25×25 cm² grid)</span>
            <select
              value={map2dMetric}
              onChange={(e) => setMap2dMetric(e.target.value)}
              className="glass-input px-3 py-1 text-xs"
            >
              <option value="hstar10">Ambient Dose Equivalent H*(10) [mSv/Gy]</option>
              <option value="phi_total">Total Neutron Fluence Φ [n/cm²/Gy]</option>
              <option value="phi_fast">Fast Neutron Fluence (≥0.1 MeV)</option>
              <option value="phi_thermal">Thermal Neutron Fluence (&lt;0.5 eV)</option>
            </select>
          </div>
          <div className="p-5 h-[480px]">
            <DoseHeatmap2D map2d={stageB?.map2d} positions={positions} metric={map2dMetric} />
          </div>
        </div>
      )}

      {tab === "voxels3d" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              ["Total 3D Grid Voxels", totalVox.toLocaleString(), "48 × 32 × 14 (25 cm cubic voxels)"],
              ["Scored Voxels (≥1 hit)", scoredVox.toLocaleString(), `${((100 * scoredVox) / totalVox).toFixed(1)}% of room+wall volume`],
              ["Reliable Voxels (1σ <25%)", reliableVox.toLocaleString(), "Statistically converged spatial cells"],
              ["Scoring Provenance", "Geant4 Inline", "Geant4 transport + inline ICRP 74 scoring + WebGL render"],
            ].map(([k, v, sub]) => (
              <div key={k} className="glass-panel p-4">
                <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">{k}</div>
                <div className="text-xl font-bold font-mono text-white mt-1">{v}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">{sub}</div>
              </div>
            ))}
          </div>

          <div className="glass-panel overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-xs flex flex-wrap items-center justify-between gap-3">
              <span className="font-semibold text-white">Interactive 3D Volumetric Fog / Voxel Cutaway &amp; Uncertainty Mask</span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-300">
                <div className="flex gap-1 bg-black/50 border border-white/12 p-0.5 rounded-lg">
                  <button
                    onClick={() => setVolStyle("fog")}
                    className={`px-2.5 py-0.5 rounded-md font-semibold cursor-pointer ${volStyle === "fog" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"}`}
                  >
                    3D Fog
                  </button>
                  <button
                    onClick={() => setVolStyle("voxels")}
                    className={`px-2.5 py-0.5 rounded-md font-semibold cursor-pointer ${volStyle === "voxels" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"}`}
                  >
                    Discrete Voxels
                  </button>
                </div>
                <label className="flex items-center gap-1.5">
                  Metric:
                  <select value={voxelMetric} onChange={(e) => setVoxelMetric(e.target.value)} className="glass-input px-2 py-1 text-[11px]">
                    <option value="hstar10">H*(10) [mSv/Gy]</option>
                    <option value="phi_total">Total Fluence Φ</option>
                    <option value="phi_fast">Fast Fluence (≥0.1 MeV)</option>
                    <option value="phi_thermal">Thermal Fluence (&lt;0.5 eV)</option>
                    <option value="rel_unc">Relative Uncertainty (1σ)</option>
                  </select>
                </label>
                <label className="flex items-center gap-1.5">
                  Z-Layer ({maxZLayer}/14):
                  <input type="range" min={2} max={14} value={maxZLayer} onChange={(e) => setMaxZLayer(Number(e.target.value))} className="w-24 accent-[#075C3B]" />
                </label>
                <label className="flex items-center gap-1.5">
                  Mask:
                  <select value={maxRelUnc} onChange={(e) => setMaxRelUnc(Number(e.target.value))} className="glass-input px-2 py-1 text-[11px]">
                    <option value={1.0}>All Scored</option>
                    <option value={0.5}>≤ 50% Unc</option>
                    <option value={0.25}>≤ 25% Reliable</option>
                  </select>
                </label>
              </div>
            </div>
            <div className="h-[480px]">
              <LinacBunker3D
                gantryAngleDeg={stageB?.meta?.gantry_angle_deg || 0}
                positions={positions}
                trajectories={[]}
                volume3d={vol}
                initialRenderMode={volStyle}
                voxelMetric={voxelMetric}
                maxZLayer={maxZLayer}
                maxRelUnc={maxRelUnc}
              />
            </div>
          </div>
        </div>
      )}

      {tab === "spectra" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[
            { label: "Location A (Vault / Patient)", val: specPosA, set: setSpecPosA },
            { label: "Location B (Inner / Mid Maze)", val: specPosB, set: setSpecPosB },
          ].map((panel) => (
            <div key={panel.label} className="glass-panel overflow-hidden">
              <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex items-center justify-between">
                <span className="text-white">{panel.label}</span>
                <select value={panel.val} onChange={(e) => panel.set(e.target.value)} className="glass-input px-2.5 py-1 text-xs">
                  {positions.map((p) => (
                    <option key={p.pos_id} value={p.pos_id}>
                      {p.pos_id} ({p.label})
                    </option>
                  ))}
                </select>
              </div>
              <div className="p-4 h-72">
                <EnergySpectrumChart spectra={stageB?.spectra} selectedPos={panel.val} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
