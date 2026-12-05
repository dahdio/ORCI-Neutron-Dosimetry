import React, { useEffect, useState } from "react";
import {
  Activity,
  Building2,
  FileText,
  FlaskConical,
  Home,
  Layers,
  Map as MapIcon,
  Radiation,
  Settings,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import LinacBunker3D from "./components/LinacBunker3D";
import { VIZ_MODES } from "./components/bunkerVizModes";
import DoseHeatmap2D from "./components/DoseHeatmap2D";
import DoseByPositionChart from "./components/DoseByPositionChart";
import DoseVsDistanceChart from "./components/DoseVsDistanceChart";
import {
  FacilityGeometryPage,
  LinacSourcePage,
  NeutronTransportPage,
  SimulationSetupPage,
  SpatialResultsPage,
} from "./components/WorkspacesPart1";
import {
  DosimetryAssessmentPage,
  ParametricStudiesPage,
  ReportsDataPage,
  RunManagerConsolePage,
  ValidationUncertaintyPage,
} from "./components/WorkspacesPart2";

const API = "";

// Icons are permitted ONLY inside the left sidebar navigation (Design Rule 03)
const NAV_ITEMS = [
  { id: "overview", num: "01", label: "Overview", icon: Home },
  { id: "facility", num: "02", label: "Facility & Geometry", icon: Building2 },
  { id: "setup", num: "03", label: "Simulation Setup", icon: Settings },
  { id: "source", num: "04", label: "LINAC & Neutron Source", icon: Radiation },
  { id: "transport", num: "05", label: "Neutron Transport", icon: Activity },
  { id: "spatial", num: "06", label: "Spatial Results", icon: MapIcon },
  { id: "dosimetry", num: "07", label: "Dosimetry & Assessment", icon: ShieldCheck },
  { id: "parametric", num: "08", label: "Parametric Studies", icon: Layers },
  { id: "validation", num: "09", label: "Validation & Uncertainty", icon: FlaskConical },
  { id: "console", num: "10", label: "Run Manager & Console", icon: Terminal },
  { id: "reports", num: "11", label: "Reports & Data", icon: FileText },
];

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activePage, setActivePage] = useState("overview");
  const [overview3dMode, setOverview3dMode] = useState("fog");
  const [overviewChartTab, setOverviewChartTab] = useState("distance");
  const [health, setHealth] = useState(null);
  const [provenance, setProvenance] = useState(null);
  const [measurements, setMeasurements] = useState({ points: [] });
  const [scenarios, setScenarios] = useState([]);
  const [scenarioId, setScenarioId] = useState("orci_room_15MV_g0");
  const [stageB, setStageB] = useState(null);
  const [stageA15, setStageA15] = useState(null);
  const [stageA10, setStageA10] = useState(null);
  const [stageA06, setStageA06] = useState(null);
  const [gantryMaps, setGantryMaps] = useState({});
  const [fieldSizeData, setFieldSizeData] = useState({ stageA: {}, stageB: {} });
  const [concreteH2Data, setConcreteH2Data] = useState(null);
  const [energy10Data, setEnergy10Data] = useState(null);
  const [anthroData, setAnthroData] = useState(null);
  const [roomOnlyData, setRoomOnlyData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Simulation Setup state (Page 03)
  const [runMode, setRunMode] = useState("Development");
  const [runEnergy, setRunEnergy] = useState(15);
  const [runGantry, setRunGantry] = useState(0);
  const [runConcreteH, setRunConcreteH] = useState(1.0);
  const [runParticles, setRunParticles] = useState(15000);
  const [runFieldSize, setRunFieldSize] = useState(10);
  const [runPhantomMode, setRunPhantomMode] = useState("anthro");
  const [runSeed, setRunSeed] = useState("");
  const [runStatus, setRunStatus] = useState({ status: "idle", progress_pct: 0, logs: [] });

  // Initial metadata & Stage A fetch
  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/health`).then((r) => r.json()).catch(() => null),
      fetch(`${API}/api/provenance`).then((r) => r.json()).catch(() => null),
      fetch(`${API}/api/measurements`).then((r) => r.json()).catch(() => ({ points: [] })),
      fetch(`${API}/api/scenarios`).then((r) => r.json()).catch(() => ({ scenarios: [] })),
      fetch(`${API}/api/stageA/vitalbeam_15MV`).then((r) => r.json()).catch(() => null),
      fetch(`${API}/api/stageA/vitalbeam_10MV`).then((r) => r.json()).catch(() => null),
      fetch(`${API}/api/stageA/vitalbeam_06MV_control`).then((r) => r.json()).catch(() => null),
    ]).then(([h, prov, meas, sc, a15, a10, a06]) => {
      setHealth(h);
      setProvenance(prov);
      setMeasurements(meas || { points: [] });
      setScenarios(sc?.scenarios || []);
      setStageA15(a15);
      setStageA10(a10);
      setStageA06(a06);
    });
  }, []);

  // Load selected Stage B scenario
  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/stageB/${scenarioId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setStageB(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [scenarioId]);

  // Eagerly prefetch 4-gantry & field-size comparison datasets so Section 08 never displays empty/zero rows
  useEffect(() => {
    const gantryIds = ["orci_room_15MV_g0", "orci_room_15MV_g90", "orci_room_15MV_g180", "orci_room_15MV_g270"];
    gantryIds.forEach((id) => {
      fetch(`${API}/api/stageB/${id}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) setGantryMaps((prev) => ({ ...prev, [id]: d }));
        })
        .catch(() => {});
    });

    const fsStageAIds = ["vitalbeam_15MV_fs00", "vitalbeam_15MV_fs05", "vitalbeam_15MV_fs20"];
    fsStageAIds.forEach((id) => {
      fetch(`${API}/api/stageA/${id}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) setFieldSizeData((prev) => ({ ...prev, stageA: { ...prev.stageA, [id]: d } }));
        })
        .catch(() => {});
    });

    const fsStageBIds = ["orci_room_15MV_fs00", "orci_room_15MV_fs05", "orci_room_15MV_fs20"];
    fsStageBIds.forEach((id) => {
      fetch(`${API}/api/stageB/${id}?lite=1`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) setFieldSizeData((prev) => ({ ...prev, stageB: { ...prev.stageB, [id]: d } }));
        })
        .catch(() => {});
    });
  }, []);

  // Lazy-load sensitivity & Patient-Present vs Room-Only datasets
  useEffect(() => {
    if (activePage !== "parametric" && activePage !== "dosimetry") return;
    if (!anthroData) {
      fetch(`${API}/api/stageB/orci_room_15MV_anthro`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) setAnthroData(d); })
        .catch(() => {});
    }
    if (!roomOnlyData) {
      fetch(`${API}/api/stageB/orci_room_15MV_room_only`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) setRoomOnlyData(d); })
        .catch(() => {});
    }
    if (activePage !== "parametric") return;
    if (!concreteH2Data) {
      fetch(`${API}/api/stageB/orci_room_15MV_H2pct?lite=1`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) setConcreteH2Data(d); })
        .catch(() => {});
    }
    if (!energy10Data) {
      fetch(`${API}/api/stageB/orci_room_10MV_g0?lite=1`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) setEnergy10Data(d); })
        .catch(() => {});
    }
  }, [activePage]);

  // Poll live Geant4 runner while running
  useEffect(() => {
    if (runStatus.status !== "running") return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`${API}/api/run/status`);
        const st = await res.json();
        setRunStatus(st);
        if (st.status === "completed") {
          const sc = await fetch(`${API}/api/scenarios`).then((r) => r.json());
          setScenarios(sc?.scenarios || []);
          if (st.scenario_id && !st.scenario_id.startsWith("live_6MV")) {
            setScenarioId(st.scenario_id);
          }
        }
      } catch {
        // ignore transient poll errors
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [runStatus.status]);

  const handleLaunchRun = async () => {
    try {
      const payload = {
        energy_mv: runEnergy,
        gantry_deg: runGantry,
        concrete_h_pct: runConcreteH,
        n_particles: runParticles,
        run_mode: runMode,
        field_size_cm: runFieldSize,
        phantom_mode: runPhantomMode,
        seed: runSeed.trim() ? parseInt(runSeed.trim(), 10) : null,
      };
      const res = await fetch(`${API}/api/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return;
      const st = await fetch(`${API}/api/run/status`).then((r) => r.json());
      setRunStatus(st);
      setActivePage("console");
    } catch {
      // handled in UI
    }
  };

  const handleImportMeasurements = async (payload) => {
    const res = await fetch(`${API}/api/measurements/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const out = await res.json();
      setMeasurements(out.data);
      const h = await fetch(`${API}/api/health`).then((r) => r.json());
      setHealth(h);
    }
  };

  // Overview KPI calculations
  const positions = stageB?.positions || [];
  const resolved = positions.filter((p) => p.Hstar10_mSv_per_Gy > 0);
  const maxPos = resolved.length
    ? resolved.reduce((a, b) => (b.Hstar10_mSv_per_Gy > a.Hstar10_mSv_per_Gy ? b : a), resolved[0])
    : null;
  const qual = stageB?.quality_summary || {};
  const saSummary = stageB?.stage_a_summary || stageA15?.summary || {};
  const qnVal = saSummary.normalized_Qn_n_per_Gy || 0;
  const leakFrac = 100 * (saSummary.leakage_fraction || 0);
  const qualityMode = qual.run_mode || stageB?.meta?.run_mode || "Preliminary";
  const allTargetMet = qual.target_met_10pct === 11;
  const srcUncPct = stageB?.meta?.stageA_source_rel_unc
    ? 100 * stageB.meta.stageA_source_rel_unc
    : stageA15?.phase_space_stats?.source_rel_unc_pct || 0;
  const phspRecords =
    stageB?.meta?.n_stageA_phsp_records || stageA15?.phase_space_stats?.n_leakage_records || 0;

  const phantomLabel =
    stageB?.phantom_mode === "anthro"
      ? "Present (Multi-Organ ICRP 110)"
      : stageB?.phantom_mode === "room_only"
      ? "Not Included (Room-Only)"
      : "Water Calibration Slab";

  return (
    <div className="h-screen w-screen flex overflow-hidden orci-backdrop text-white">
      {/* FIXED NON-SCROLLING LEFT SIDEBAR WITH SMOOTH SLIDE-LEFT COLLAPSE */}
      <aside
        className={`h-screen shrink-0 bg-black/72 backdrop-blur-2xl border-r border-white/12 flex flex-col justify-between transition-all duration-300 ease-in-out overflow-hidden ${
          sidebarOpen ? "w-64 translate-x-0 opacity-100" : "w-0 -translate-x-full opacity-0 border-r-0 pointer-events-none"
        }`}
      >
        <div className="w-64 flex flex-col min-h-0 flex-1">
          {/* Compact ORCI Neutron Lab Brand Header */}
          <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold tracking-[0.2em] text-white uppercase">
                ORCI NEUTRON LAB
              </div>
              <div className="text-[10px] tracking-[0.12em] text-zinc-400 uppercase mt-0.5">
                Monte Carlo Spatial Dosimetry
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-[10px] font-semibold px-2.5 py-1 rounded-lg btn-danger cursor-pointer"
              title="Slide sidebar left for full-width display"
            >
              Hide
            </button>
          </div>

          {/* 11 Research Workspaces (Icons permitted ONLY here in left sidebar) */}
          <nav className="p-3 space-y-1 overflow-y-auto flex-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActivePage(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-[#075C3B] text-white border border-white/20 shadow-[0_0_20px_rgba(7,92,59,0.45)]"
                      : "text-zinc-400 hover:bg-white/[0.06] hover:text-white border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 opacity-90" />
                  <span className="font-mono text-[10px] opacity-60">{item.num}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Fixed Bottom Facility & Engine Status Area */}
        <div className="w-64 px-5 py-4 border-t border-white/10 bg-black/50 text-[10.5px] space-y-1">
          <div className="font-semibold tracking-wide text-white uppercase">
            Ocean Road Cancer Institute
          </div>
          <div className="text-zinc-400">Dar es Salaam, Tanzania</div>
          <div className="flex items-center justify-between pt-1.5 text-[10px] font-mono text-zinc-400">
            <span>GEANT4 11.5.0 MT</span>
            <span className="text-emerald-400">ONLINE</span>
          </div>
        </div>
      </aside>

      {/* RIGHT WORKSPACE COLUMN (Header stays pinned; only <main> scrolls smoothly with invisible scrollbar) */}
      <div className="flex-1 flex flex-col h-screen min-w-0 overflow-hidden">
        {/* Minimal Floating-Style Dark Glass Top Bar (ZERO icons) */}
        <header className="shrink-0 bg-black/55 backdrop-blur-2xl border-b border-white/10 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 z-10">
          <div className="flex items-center gap-4 min-w-0">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="btn-primary px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
              >
                Show Menu
              </button>
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-white truncate">
                Spatial Neutron Dosimetry: Ocean Road Cancer Institute LINAC Treatment Room
              </div>
              <div className="text-[11px] text-zinc-400 truncate">
                Photoneutron Generation · Bunker Transport · Spatial Fluence · ICRP 74 / ICRU 95 Dosimetry · Validation
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${
                allTargetMet
                  ? "bg-[#075C3B]/75 border-white/25 text-white"
                  : "bg-white/[0.06] border-white/15 text-zinc-200"
              }`}
            >
              {qualityMode.toUpperCase()} · {qual.target_met_10pct ?? 0}/11 ≤10%
            </span>
            <select
              value={scenarioId}
              onChange={(e) => setScenarioId(e.target.value)}
              className="glass-input text-xs px-3 py-1.5 cursor-pointer max-w-[300px]"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} (N={s.n_histories?.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Scrollable Workspace Content (Scrollbar completely hidden, smooth scrolling intact) */}
        <main className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {loading && !stageB ? (
            <div className="glass-panel p-12 text-center text-sm text-zinc-300">
              Loading Geant4 11.5.0 MT spatial dosimetry dataset...
            </div>
          ) : (
            <>
              {/* PAGE 01: IMMERSIVE GLASSMORPHISM HERO OVERVIEW */}
              {activePage === "overview" && (
                <div className="space-y-5">
                  {/* Top Research Context & Provenance Strip */}
                  <div className="glass-panel px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-zinc-400">
                        Research Overview
                      </span>
                      <span className="text-white/20">|</span>
                      <span className="font-mono text-[11px] text-white font-semibold">
                        Run: {stageB?.scenario_id}
                      </span>
                      <span className="glass-chip px-2.5 py-0.5 rounded-full text-[11px] text-zinc-200">
                        Patient Phantom: {phantomLabel}
                      </span>
                      <span className="glass-chip px-2.5 py-0.5 rounded-full text-[11px] text-amber-200/90">
                        Geometry: Assumed ORCI Baseline
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400">
                      N = {(stageB?.meta?.n_stageB_histories || 0).toLocaleString()} Stage B Histories
                    </span>
                  </div>

                  {/* 5 Floating Glass KPI Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                    <div className="glass-panel p-4">
                      <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                        Neutron Source Qₙ
                      </div>
                      <div className="text-2xl font-bold font-mono text-white mt-1.5">
                        {qnVal ? qnVal.toExponential(2) : "N/A"}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-1">
                        n/Gy · Src 1σ ±{srcUncPct.toFixed(1)}%
                      </div>
                    </div>

                    <div className="glass-panel p-4">
                      <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                        Head Leakage
                      </div>
                      <div className="text-2xl font-bold font-mono text-white mt-1.5">
                        {leakFrac.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-1">
                        {phspRecords.toLocaleString()} phase-space records
                      </div>
                    </div>

                    <div className="glass-panel p-4">
                      <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                        Scoring Positions
                      </div>
                      <div className="text-2xl font-bold font-mono text-white mt-1.5">11</div>
                      <div className="text-[11px] text-zinc-400 mt-1">
                        P01 to P11 · Vault &amp; L-Maze
                      </div>
                    </div>

                    <div className="glass-panel p-4">
                      <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                        Peak H*(10)
                      </div>
                      <div className="text-2xl font-bold font-mono text-white mt-1.5">
                        {maxPos ? maxPos.Hstar10_mSv_per_Gy.toExponential(2) : "N/A"}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-1">
                        {maxPos ? `${maxPos.pos_id} · ±${(100 * maxPos.rel_stat_unc_combined).toFixed(1)}% 1σ` : "N/A"}
                      </div>
                    </div>

                    <div className="glass-panel p-4">
                      <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                        Precision Target
                      </div>
                      <div className="text-2xl font-bold font-mono text-white mt-1.5">
                        {qual.target_met_10pct ?? 0} / {qual.total_positions ?? 11}
                      </div>
                      <div className="text-[11px] text-amber-300/90 mt-1">
                        {qual.unresolved_zero_events ? `${qual.unresolved_zero_events} unresolved (0 events)` : "≤10% target"}
                      </div>
                    </div>
                  </div>

                  {/* IMMERSIVE CENTRAL HERO STAGE (Inspired by Reference Glassmorphism Layout) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    {/* Hero 3D ORCI Treatment Room (8 Columns) */}
                    <section className="lg:col-span-8 glass-panel overflow-hidden flex flex-col">
                      <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                            ORCI Treatment Room
                          </div>
                          <div className="text-sm font-semibold text-white">
                            Interactive 3D Bunker, Patient Phantom &amp; Volumetric Neutron Fog · Gantry {stageB?.meta?.gantry_angle_deg ?? 0}°
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={overview3dMode}
                            onChange={(e) => setOverview3dMode(e.target.value)}
                            className="glass-input text-[11px] font-semibold px-3 py-1.5 cursor-pointer max-w-[260px]"
                            title="Switch between all 8 particle transport and spreading visualization modes"
                          >
                            {VIZ_MODES.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.num} · {m.label}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => setActivePage("transport")}
                            className="btn-secondary px-3 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                          >
                            Open Transport Explorer
                          </button>
                        </div>
                      </div>
                      <div className="h-[460px] flex-1">
                        <LinacBunker3D
                          gantryAngleDeg={stageB?.meta?.gantry_angle_deg || 0}
                          positions={positions}
                          trajectories={stageB?.trajectories || []}
                          volume3d={stageB?.volume3d}
                          stageABirths={stageA15?.births || []}
                          phantomMode={stageB?.phantom_mode || "anthro"}
                          initialRenderMode={overview3dMode}
                          onRenderModeChange={setOverview3dMode}
                        />
                      </div>
                    </section>

                    {/* Right Floating Glass Summary Column (4 Columns) */}
                    <div className="lg:col-span-4 flex flex-col gap-4">
                      {/* Simulation Summary & Run Quality */}
                      <section className="glass-panel p-5 space-y-3">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                          Simulation Summary
                        </div>
                        <ul className="space-y-2.5 text-xs text-zinc-300 leading-relaxed">
                          {(stageB?.key_findings || []).map((f, i) => (
                            <li key={i} className="border-l-2 border-[#075C3B] pl-3">
                              {f}
                            </li>
                          ))}
                        </ul>
                        <div className="pt-2 flex gap-2">
                          <button
                            onClick={() => setActivePage("setup")}
                            className="flex-1 btn-primary py-2 rounded-xl text-xs font-semibold cursor-pointer"
                          >
                            Open Simulation Setup
                          </button>
                          <button
                            onClick={() => setActivePage("spatial")}
                            className="flex-1 btn-secondary py-2 rounded-xl text-xs font-semibold cursor-pointer"
                          >
                            Spatial Results
                          </button>
                        </div>
                      </section>

                      {/* Dedicated Dose versus Distance from Isocentre + P01-P11 Profile Toggle */}
                      <section className="glass-panel p-4 flex-1 flex flex-col">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                            {overviewChartTab === "distance" ? "Dose vs Distance [m]" : "Position Index (P01 to P11)"}
                          </div>
                          <div className="flex gap-1 bg-black/55 border border-white/14 p-0.5 rounded-lg text-[10px]">
                            <button
                              onClick={() => setOverviewChartTab("distance")}
                              className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                                overviewChartTab === "distance" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"
                              }`}
                            >
                              Distance [m]
                            </button>
                            <button
                              onClick={() => setOverviewChartTab("positions")}
                              className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                                overviewChartTab === "positions" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"
                              }`}
                            >
                              P01-P11
                            </button>
                          </div>
                        </div>
                        <div className="flex-1 min-h-[195px]">
                          {overviewChartTab === "distance" ? (
                            <DoseVsDistanceChart positions={positions} compact={true} />
                          ) : (
                            <DoseByPositionChart positions={positions} />
                          )}
                        </div>
                      </section>
                    </div>
                  </div>

                  {/* Secondary Bottom Row: 2D Spatial Heatmap + Quick Workspace Access */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <section className="lg:col-span-7 glass-panel overflow-hidden flex flex-col">
                      <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                            Neutron Dosimetry Overview
                          </div>
                          <div className="text-xs font-semibold text-white">
                            2D Isocentre-Plane Ambient Dose Equivalent H*(10)
                          </div>
                        </div>
                        <button
                          onClick={() => setActivePage("spatial")}
                          className="btn-secondary px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          Full Spatial Maps
                        </button>
                      </div>
                      <div className="p-4 h-[330px]">
                        <DoseHeatmap2D map2d={stageB?.map2d} positions={positions} metric="hstar10" />
                      </div>
                    </section>

                    <section className="lg:col-span-5 glass-panel p-5 flex flex-col justify-between gap-4">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400 mb-3">
                          Direct Research Workspaces
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          {[
                            ["facility", "02 · Patient Phantom & Geometry"],
                            ["source", "04 · 8-Stage LINAC Animation"],
                            ["dosimetry", "07 · ICRP 74 / ICRU 95 & Organs"],
                            ["parametric", "08 · 4-Gantry & Patient vs Room"],
                            ["validation", "09 · NCRP-151 & Measurements"],
                            ["reports", "11 · Reports & Provenance"],
                          ].map(([pid, lbl]) => (
                            <button
                              key={pid}
                              onClick={() => setActivePage(pid)}
                              className="text-left px-3.5 py-3 rounded-xl btn-secondary text-xs font-medium cursor-pointer"
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="text-[11px] text-zinc-400 border-t border-white/10 pt-3">
                        Every scientific map preserves false-colour scales for numerical clarity while keeping the workspace monochrome dark glass.
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {activePage === "facility" && <FacilityGeometryPage provenance={provenance} stageB={stageB} />}
              {activePage === "setup" && (
                <SimulationSetupPage
                  runEnergy={runEnergy} setRunEnergy={setRunEnergy}
                  runGantry={runGantry} setRunGantry={setRunGantry}
                  runConcreteH={runConcreteH} setRunConcreteH={setRunConcreteH}
                  runParticles={runParticles} setRunParticles={setRunParticles}
                  runMode={runMode} setRunMode={setRunMode}
                  runFieldSize={runFieldSize} setRunFieldSize={setRunFieldSize}
                  runPhantomMode={runPhantomMode} setRunPhantomMode={setRunPhantomMode}
                  runSeed={runSeed} setRunSeed={setRunSeed}
                  runStatus={runStatus}
                  onLaunch={handleLaunchRun}
                />
              )}
              {activePage === "source" && <LinacSourcePage stageA15={stageA15} stageA10={stageA10} stageA06={stageA06} />}
              {activePage === "transport" && <NeutronTransportPage stageB={stageB} stageA15={stageA15} />}
              {activePage === "spatial" && <SpatialResultsPage stageB={stageB} />}
              {activePage === "dosimetry" && (
                <DosimetryAssessmentPage
                  stageB={stageB}
                  provenance={provenance}
                  anthroData={anthroData}
                  roomOnlyData={roomOnlyData}
                />
              )}
              {activePage === "parametric" && (
                <ParametricStudiesPage
                  stageB={stageB}
                  gantryMaps={gantryMaps}
                  fieldSizeData={fieldSizeData}
                  stageA15={stageA15}
                  stageA10={stageA10}
                  stageA06={stageA06}
                  concreteH2Data={concreteH2Data}
                  energy10Data={energy10Data}
                  anthroData={anthroData}
                  roomOnlyData={roomOnlyData}
                />
              )}
              {activePage === "validation" && (
                <ValidationUncertaintyPage
                  stageB={stageB}
                  measurements={measurements}
                  onImportMeasurements={handleImportMeasurements}
                />
              )}
              {activePage === "console" && (
                <RunManagerConsolePage health={health} runStatus={runStatus} stageB={stageB} stageA15={stageA15} />
              )}
              {activePage === "reports" && (
                <ReportsDataPage scenarioId={scenarioId} stageB={stageB} provenance={provenance} />
              )}
            </>
          )}

          {/* Minimal Transparent Provenance Footer inside scrollable main */}
          <footer className="border-t border-white/10 pt-4 pb-2 text-[11px] text-zinc-500 flex flex-wrap justify-between gap-2">
            <span>
              Provenance: Geant4 11.5.0 MT particle transport &amp; inline scoring · ICRP 74 / ICRU 95 conversion · NCRP-151 analytical benchmarking · Assumed ORCI bunker baseline pending TAEC/ORCI drawings.
            </span>
            <span className="font-mono text-zinc-500">
              {stageB?.meta?.run_timestamp_utc || "N/A"} · {qualityMode}
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
