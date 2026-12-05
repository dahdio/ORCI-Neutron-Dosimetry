import React, { useState } from "react";
import LinacBunker3D from "./LinacBunker3D";
import IECCoordinateDiagram from "./IECCoordinateDiagram";

// =============================================================================
// PAGE 07: DOSIMETRY & ASSESSMENT (Workspace A: Room Protection | Workspace B: Patient Organs)
// =============================================================================
export function DosimetryAssessmentPage({ stageB, provenance, anthroData }) {
  const [workspaceTab, setWorkspaceTab] = useState("room");
  const [doseStandard, setDoseStandard] = useState("icrp74");
  const [weeklyGy, setWeeklyGy] = useState(1000);
  const [heSharePct, setHeSharePct] = useState(25);
  const [occupancyT, setOccupancyT] = useState(1.0);
  const [weeksPerYr, setWeeksPerYr] = useState(50);
  const [imrtFactor, setImrtFactor] = useState(1);
  const [courseGy, setCourseGy] = useState(70);

  const positions = stageB?.positions || [];
  const p10 = positions.find((p) => p.pos_id === "P10") || {};
  const p11 = positions.find((p) => p.pos_id === "P11") || {};
  const taec = provenance?.taec_2023_limits || {};
  const organSource = stageB?.organ_doses?.length ? stageB : anthroData;
  const organRows = (organSource?.organ_doses || []).filter((o) => o.mass_kg > 0);
  const patientSummary = organSource?.patient_dosimetry_summary || {};
  const effWR = patientSummary.effective_wR || 12.5;
  const fluWR = patientSummary.fluence_weighted_wR || 7.5;
  const totalBodyMass = organRows.reduce((acc, o) => acc + o.mass_kg, 0);
  const wholeBodyDose = totalBodyMass > 0
    ? organRows.reduce((acc, o) => acc + o.absorbed_dose_mGy_per_Gy * o.mass_kg, 0) / totalBodyMass
    : 0;
  const effDosePerGy = patientSummary.effective_dose_mSv_per_Gy || organRows.reduce((acc, o) => acc + (o.effective_dose_contrib_mSv_per_Gy || 0), 0);
  const lungOrgan = organRows.find((o) => o.organ_name?.toLowerCase().includes("lung"));

  const annualFactor = weeksPerYr * occupancyT * weeklyGy * (heSharePct / 100.0) * imrtFactor;
  const p10NeutronPerGy = doseStandard === "icrp74" ? (p10.Hstar10_mSv_per_Gy || 0) : (p10.Hstar_ICRU95_mSv_per_Gy || 0);
  const p10GammaPerGy = p10.Hstar10_capture_gamma_mSv_per_Gy || 0;
  const p10TotalAnnual = (p10NeutronPerGy + p10GammaPerGy) * annualFactor;

  const p11DosePerGy = doseStandard === "icrp74" ? (p11.Hstar10_mSv_per_Gy || 0) : (p11.Hstar_ICRU95_mSv_per_Gy || 0);
  const p11GammaPerGy = p11.Hstar10_capture_gamma_mSv_per_Gy || 0;
  const p11Unresolved = p11.stat_status === "unresolved";
  const p11Annual = p11DosePerGy * annualFactor;
  const p11GammaAnnual = p11GammaPerGy * annualFactor;
  const p11UBAnnual = (p11.upper_bound_95_Hstar10_mSv_per_Gy || 0) * annualFactor;
  const p11TotalUBAnnual = (p11Unresolved ? p11UBAnnual : p11Annual) + p11GammaAnnual;

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 07</div>
          <h2 className="text-base font-semibold text-white">Neutron Dosimetry &amp; Radiation-Protection Assessment</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Strict scientific separation between Workspace A (bunker neutron + capture-gamma H*(10) / H*) and Workspace B (ICRP 103 patient organ absorbed D_T [mGy/Gy] &amp; equivalent dose H_T [mSv/Gy]).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1 bg-black/50 border border-white/12 p-1 rounded-xl text-xs">
            <button
              onClick={() => setWorkspaceTab("room")}
              className={`px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer ${workspaceTab === "room" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"}`}
            >
              Workspace A · Radiation Protection
            </button>
            <button
              onClick={() => setWorkspaceTab("patient")}
              className={`px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer ${workspaceTab === "patient" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"}`}
            >
              Workspace B · Patient Organ Dosimetry
            </button>
          </div>
          {workspaceTab === "room" && (
            <div className="flex gap-1 bg-black/50 border border-white/12 p-1 rounded-xl text-xs">
              <button
                onClick={() => setDoseStandard("icrp74")}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${doseStandard === "icrp74" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"}`}
              >
                ICRP 74 H*(10)
              </button>
              <button
                onClick={() => setDoseStandard("icru95")}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${doseStandard === "icru95" ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"}`}
              >
                ICRU 95 H*
              </button>
            </div>
          )}
        </div>
      </div>

      {workspaceTab === "room" && (
        <>
          <div className="glass-panel border-amber-400/30 p-4 text-xs text-amber-200/90 space-y-1">
            <div className="font-semibold text-white">Operational Exposure Screening Only: Not a Formal Regulatory Compliance Determination</div>
            <p className="leading-relaxed">
              Simulated <span className="font-mono text-white">H*(10)/D_γ,iso</span> and <span className="font-mono text-white">H*/D_γ,iso</span> [mSv/Gy] are normalized operational quantities, not annual effective doses.{" "}
              {taec.regulation || "Tanzanian Atomic Energy Regulations, 2023 (Second Schedule)"} specify{" "}
              <strong className="text-white">20 mSv/yr averaged over 5 consecutive years</strong> (max <strong className="text-white">50 mSv</strong> in any single year) for adult occupational exposure and{" "}
              <strong className="text-white">1 mSv/yr</strong> for public exposure. Formal compliance requires verified ORCI workload/occupancy records, converged P10-P11 statistics, and RPO/TAEC review.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 glass-panel p-5 space-y-4 text-xs">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-300">
                Annual Exposure Screening Calculator
              </h3>
              <p className="text-[11px] font-mono bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-zinc-200">
                H_annual,screen(r) = {weeksPerYr} · T_r · W_k · M_IMRT · [H*_n(r) + H*_γ(r)]
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-zinc-400 block">Weekly Workload W [Gy/wk]</span>
                  <input type="number" value={weeklyGy} onChange={(e) => setWeeklyGy(Number(e.target.value))} className="w-full glass-input px-2.5 py-1.5 font-mono" />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400 block">High-Energy Share [%]</span>
                  <input type="number" value={heSharePct} onChange={(e) => setHeSharePct(Number(e.target.value))} className="w-full glass-input px-2.5 py-1.5 font-mono" />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400 block">Occupancy Factor T_r</span>
                  <select value={occupancyT} onChange={(e) => setOccupancyT(Number(e.target.value))} className="w-full glass-input px-2.5 py-1.5">
                    <option value={1.0}>1.0 (Full: Control Console)</option>
                    <option value={0.2}>0.2 (Corridor / Adjacent Room)</option>
                    <option value={0.05}>0.05 (Unattended Outdoor Area)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400 block">Operating Weeks / Year</span>
                  <input type="number" value={weeksPerYr} onChange={(e) => setWeeksPerYr(Number(e.target.value))} className="w-full glass-input px-2.5 py-1.5 font-mono" />
                </label>
                <label className="col-span-2 space-y-1">
                  <span className="text-zinc-400 block">Delivery Technique / MU Modulation Factor (M_IMRT)</span>
                  <select value={imrtFactor} onChange={(e) => setImrtFactor(Number(e.target.value))} className="w-full glass-input px-2.5 py-1.5">
                    <option value={1}>1× · Standard 3D-CRT (Baseline MU/Gy)</option>
                    <option value={3}>3× · Intensity-Modulated Radiotherapy (IMRT)</option>
                    <option value={5}>5× · High-Modulation VMAT / Complex IMRT</option>
                  </select>
                </label>
              </div>

              <div className={`rounded-xl p-4 border ${p11Unresolved ? "bg-amber-500/10 border-amber-400/30" : "bg-[#075C3B]/20 border-[#075C3B]/60"}`}>
                <div className="text-[11px] font-semibold text-zinc-200 mb-1">
                  Outside Shielded Door (P11): {doseStandard === "icrp74" ? "ICRP 74 H*(10)" : "ICRU 95 H*"} + Capture-γ Screening
                </div>
                {p11Unresolved ? (
                  <div className="text-xs text-amber-100 space-y-1">
                    <div className="font-bold text-white">Neutrons Unresolved (0 Scored) · Capture-γ Resolved</div>
                    <div className="font-mono">Neutron 95% UB: &lt; {p11UBAnnual.toFixed(3)} mSv/yr</div>
                    <div className="font-mono text-emerald-300">Capture-γ H*_γ(10): {p11GammaAnnual.toFixed(3)} mSv/yr ({Math.round(p11.phi_gamma_per_Gy || 0).toLocaleString()} γ/cm²/Gy)</div>
                    <div className="font-mono text-white font-semibold">Total Induced UB: &lt; {p11TotalUBAnnual.toFixed(3)} mSv/yr</div>
                    <div className="text-[10px] text-zinc-400">Zero neutron events do not prove zero physical transmission; variance-reduced door transport or physical survey required for formal sign-off.</div>
                  </div>
                ) : (
                  <div className="text-xs text-zinc-200 space-y-1">
                    <div className="text-xl font-mono font-bold text-white">
                      {p11TotalUBAnnual.toFixed(3)} mSv/yr <span className="text-xs font-normal text-zinc-400">(n: {p11Annual.toFixed(3)} + γ: {p11GammaAnnual.toFixed(3)})</span>
                    </div>
                    <div className="text-[11px] text-zinc-300">
                      TAEC 2023 Reference: 20 mSv/yr (5-yr avg occ.) · 50 mSv (single-yr max) · 1 mSv/yr (public).
                    </div>
                    <div className="text-[10px] text-amber-200">
                      Status: Preliminary Operational Screening Only (Pending Official ORCI Workload &amp; TAEC Review)
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 glass-panel-dense overflow-hidden">
              <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
                P01 to P11 Dual Dosimetry + Capture-γ Table: Neutron H*(10), ICRU 95 H* &amp; Total Induced Dose
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                    <tr>
                      <th className="text-left px-3 py-2.5">Pos</th>
                      <th className="text-left px-3 py-2.5">Location</th>
                      <th className="text-right px-3 py-2.5">Neutron H*(10)</th>
                      <th className="text-right px-3 py-2.5">ICRU 95 H*</th>
                      <th className="text-right px-3 py-2.5">Capture-γ H*_γ(10)</th>
                      <th className="text-right px-3 py-2.5">Total Induced</th>
                      <th className="text-right px-3 py-2.5">Annual [mSv/yr]</th>
                      <th className="text-right px-3 py-2.5">Comb. 1σ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {positions.map((p) => {
                      const unres = p.stat_status === "unresolved";
                      const activeNeutron = doseStandard === "icrp74" ? p.Hstar10_mSv_per_Gy : p.Hstar_ICRU95_mSv_per_Gy;
                      const cg = p.Hstar10_capture_gamma_mSv_per_Gy || 0;
                      const totPerGy = (unres ? (p.upper_bound_95_Hstar10_mSv_per_Gy || 0) : activeNeutron) + cg;
                      return (
                        <tr key={p.pos_id} className="hover:bg-white/[0.03]">
                          <td className="px-3 py-2 font-mono font-bold text-white">{p.pos_id}</td>
                          <td className="px-3 py-2 text-zinc-300">{p.label}</td>
                          <td className="px-3 py-2 text-right font-mono text-zinc-100 whitespace-nowrap">
                            {unres ? <span className="text-amber-300">&lt; {(p.upper_bound_95_Hstar10_mSv_per_Gy || 0).toExponential(1)} (UB)</span> : p.Hstar10_mSv_per_Gy.toExponential(2)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-zinc-300 whitespace-nowrap">
                            {unres ? "Unresolved" : p.Hstar_ICRU95_mSv_per_Gy.toExponential(2)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-emerald-300 whitespace-nowrap">
                            {cg > 0 ? cg.toExponential(2) : "0"}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold text-white whitespace-nowrap">
                            {unres ? `< ${totPerGy.toExponential(2)}` : totPerGy.toExponential(2)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold text-white whitespace-nowrap">
                            {unres ? `< ${(totPerGy * annualFactor).toFixed(2)}` : (totPerGy * annualFactor).toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-zinc-400 whitespace-nowrap">
                            {unres ? "0 n evts" : `±${(100 * p.rel_stat_unc_combined).toFixed(1)}%`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-2.5 border-t border-white/10 text-[10.5px] text-zinc-400">
                Capture-gamma conversion per ICRP 74 Table A.21: 8.30 pSv·cm² (2.22 MeV H(n,γ) concrete capture in vault/maze) and 5.50 pSv·cm² (mixed 478 keV ¹⁰B(n,αγ) + 2.22 MeV H(n,γ) at BPE+Pb door P10/P11).
              </div>
            </div>
          </div>

          {/* ORCI Maze Door Shielding Trade-Off & TAEC 2023 Safety Verdict Card */}
          <div className="glass-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  Critical Engineering Verdict
                </div>
                <h3 className="text-sm font-semibold text-white">
                  ORCI Maze Door Shielding Trade-Off: Unshielded (P10) vs. 6 cm BPE + 3 cm Pb Door (P11)
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="text-zinc-400">15 MV Share:</span>
                {[15, 25, 50, 100].map((pct) => (
                  <button
                    key={pct}
                    onClick={() => setHeSharePct(pct)}
                    className={`px-2.5 py-1 rounded-lg font-mono font-semibold cursor-pointer ${
                      heSharePct === pct ? "bg-[#075C3B] text-white" : "btn-secondary text-zinc-300"
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
                <span className="text-zinc-400 ml-2">Technique:</span>
                {[[1, "1× 3D-CRT"], [3, "3× IMRT"], [5, "5× VMAT"]].map(([f, lbl]) => (
                  <button
                    key={f}
                    onClick={() => setImrtFactor(f)}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                      imrtFactor === f ? "bg-[#075C3B] text-white" : "btn-secondary text-zinc-300"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className={`rounded-xl p-4 border space-y-2 ${p10TotalAnnual > 20 ? "bg-red-500/12 border-red-400/40" : p10TotalAnnual > 1 ? "bg-amber-500/10 border-amber-400/35" : "bg-white/[0.03] border-white/12"}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">Option A: Unshielded / Lead-Only Door (P10 Direct)</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    p10TotalAnnual > 20 ? "bg-[#CC0000] text-white" : p10TotalAnnual > 1 ? "bg-amber-500/30 text-amber-100" : "bg-[#075C3B] text-white"
                  }`}>
                    {p10TotalAnnual > 20 ? "EXCEEDS STAFF (20 mSv/yr)" : p10TotalAnnual > 1 ? "EXCEEDS PUBLIC (1 mSv/yr)" : "BELOW 1 mSv/yr"}
                  </span>
                </div>
                <div className="text-2xl font-mono font-bold text-white">
                  {p10TotalAnnual.toFixed(2)} <span className="text-xs font-normal text-zinc-400">mSv/yr total induced</span>
                </div>
                <div className="font-mono text-[11px] text-zinc-300">
                  Neutron: {(p10NeutronPerGy * annualFactor).toFixed(2)} mSv/yr · Capture-γ: {(p10GammaPerGy * annualFactor).toFixed(2)} mSv/yr
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Without borated polyethylene (BPE), thermalized neutrons reaching the outer maze face ({(p10.thermal_pct || 0).toFixed(0)}% thermal) stream directly into the corridor, exceeding the TAEC 1 mSv/yr public limit at standard ORCI workloads and exceeding the 20 mSv/yr occupational limit under high-share 15 MV IMRT.
                </p>
              </div>

              <div className={`rounded-xl p-4 border space-y-2 ${p11TotalUBAnnual > 1 ? "bg-amber-500/10 border-amber-400/35" : "bg-[#075C3B]/20 border-[#075C3B]/60"}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">Option B: Shielded 6 cm BPE + 3 cm Pb Door (P11)</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#075C3B] text-white">
                    {p11Unresolved ? "0 NEUTRONS SCORED (UB)" : "RESOLVED"}
                  </span>
                </div>
                <div className="text-2xl font-mono font-bold text-white">
                  {p11Unresolved ? `< ${p11TotalUBAnnual.toFixed(2)}` : p11TotalUBAnnual.toFixed(2)} <span className="text-xs font-normal text-zinc-400">mSv/yr ({p11Unresolved ? "95% UB + γ" : "total"})</span>
                </div>
                <div className="font-mono text-[11px] text-zinc-300">
                  Neutron: {p11Unresolved ? `< ${p11UBAnnual.toFixed(2)} mSv/yr (95% UB)` : `${p11Annual.toFixed(2)} mSv/yr`} · Capture-γ: <span className="text-emerald-300">{p11GammaAnnual.toFixed(2)} mSv/yr</span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  The 6 cm Borated PE (5 wt% B) layer captures thermal neutrons via ¹⁰B(n,α)⁷Li, while the 3 cm outer Lead layer attenuates the secondary 478 keV boron capture gammas and 2.22 MeV concrete H(n,γ) photons. Residual capture-gamma dose ({p11GammaAnnual.toFixed(2)} mSv/yr) remains measurable even when neutron transmission drops below statistical detection.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {workspaceTab === "patient" && (
        <div className="space-y-4">
          {/* Interactive Treatment Course & IMRT Modulation Controls */}
          <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                Clinical Radiotherapy Course Calculator (ICRP Publication 103)
              </div>
              <div className="text-xs text-zinc-300 mt-0.5">
                Scales Geant4 per-Gy organ absorbed dose D_T [mGy/Gy] by spectrum-averaged neutron w_R = <strong className="font-mono text-white">{effWR.toFixed(2)}</strong>, prescribed target dose, and MU modulation factor.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">
                <span className="text-zinc-400">Prescribed Course [Gy]:</span>
                <input
                  type="number"
                  min={10}
                  max={100}
                  step={2}
                  value={courseGy}
                  onChange={(e) => setCourseGy(Math.max(1, Number(e.target.value)))}
                  className="w-20 glass-input px-2.5 py-1 font-mono text-right"
                />
              </label>
              <div className="flex gap-1 bg-black/50 border border-white/12 p-1 rounded-xl">
                {[[1, "1× 3D-CRT"], [3, "3× IMRT"], [5, "5× VMAT"]].map(([f, lbl]) => (
                  <button
                    key={f}
                    onClick={() => setImrtFactor(f)}
                    className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                      imrtFactor === f ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="glass-panel p-4">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">ICRP 103 Spectrum w_R</div>
              <div className="text-2xl font-bold font-mono text-white mt-1">
                {effWR.toFixed(2)}
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5">
                Dose-weighted (Fluence-avg: {fluWR.toFixed(2)}) from P02+P03 60-bin spectrum
              </div>
            </div>
            <div className="glass-panel p-4">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">Whole-Body Effective Dose E</div>
              <div className="text-2xl font-bold font-mono text-emerald-300 mt-1">
                {(effDosePerGy * courseGy * imrtFactor).toFixed(1)} <span className="text-xs font-normal text-zinc-400">mSv</span>
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5">
                {effDosePerGy.toExponential(2)} mSv/Gy · {courseGy} Gy × {imrtFactor}× MU
              </div>
            </div>
            <div className="glass-panel p-4">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">Lungs Equivalent Dose H_T</div>
              <div className="text-2xl font-bold font-mono text-white mt-1">
                {lungOrgan ? ((lungOrgan.equivalent_dose_mSv_per_Gy || lungOrgan.absorbed_dose_mGy_per_Gy * effWR) * courseGy * imrtFactor).toFixed(1) : "N/A"} <span className="text-xs font-normal text-zinc-400">mSv</span>
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5">
                {lungOrgan ? `${(lungOrgan.equivalent_dose_mSv_per_Gy || 0).toExponential(2)} mSv/Gy (w_T = 0.12)` : "Loading..."}
              </div>
            </div>
            <div className="glass-panel p-4">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">Whole-Body Absorbed D_WB</div>
              <div className="text-2xl font-bold font-mono text-white mt-1">
                {(wholeBodyDose * courseGy * imrtFactor).toFixed(2)} <span className="text-xs font-normal text-zinc-400">mGy</span>
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5">
                {wholeBodyDose ? wholeBodyDose.toExponential(2) : "N/A"} mGy/Gy · {totalBodyMass.toFixed(1)} kg ICRP 110 phantom
              </div>
            </div>
          </div>

          <div className="glass-panel-dense overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex flex-wrap justify-between gap-2">
              <span className="uppercase tracking-widest text-zinc-200">Organ-Specific Absorbed Dose D_T &amp; ICRP 103 Equivalent Dose H_T ({courseGy} Gy × {imrtFactor}×)</span>
              <span className="font-mono text-zinc-400">Dataset: {organSource?.scenario_id || "orci_room_15MV_anthro"}</span>
            </div>
            {organRows.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                    <tr>
                      <th className="text-left px-3 py-2.5">Anatomical Organ Region</th>
                      <th className="text-left px-3 py-2.5">Geant4 Material</th>
                      <th className="text-right px-3 py-2.5">Mass [kg]</th>
                      <th className="text-right px-3 py-2.5">Absorbed D_T [mGy/Gy]</th>
                      <th className="text-right px-3 py-2.5">Equiv. H_T [mSv/Gy]</th>
                      <th className="text-right px-3 py-2.5">Course H_T [mSv]</th>
                      <th className="text-right px-3 py-2.5">ICRP 103 w_T</th>
                      <th className="text-right px-3 py-2.5">Rel. 1σ (Steps)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {organRows.map((o) => {
                      const eqPerGy = o.equivalent_dose_mSv_per_Gy ?? (o.absorbed_dose_mGy_per_Gy * effWR);
                      const courseHT = eqPerGy * courseGy * imrtFactor;
                      const isTarget = o.icrp103_wT === 0;
                      return (
                        <tr key={o.organ_id} className="hover:bg-white/[0.03]">
                          <td className="px-3 py-2.5 font-semibold text-white">
                            {o.organ_name}
                            {isTarget && <span className="ml-2 text-[9.5px] font-normal px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">Target</span>}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-zinc-300">{o.material}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-zinc-300">{o.mass_kg.toFixed(2)}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-zinc-200">{o.absorbed_dose_mGy_per_Gy.toExponential(2)}</td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold text-white">{eqPerGy.toExponential(2)}</td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-300">{courseHT.toFixed(1)}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-zinc-400">{(o.icrp103_wT ?? 0).toFixed(2)}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-zinc-300">
                            {o.hits > 0 ? `±${(100 * o.rel_stat_unc).toFixed(1)}% (${o.hits.toLocaleString()})` : "N/A"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-5 text-xs text-zinc-400">Loading Patient-Present Anthropomorphic Phantom organ doses...</div>
            )}
            <div className="px-5 py-3 border-t border-white/10 text-[10.5px] text-zinc-400 leading-relaxed">
              <strong className="text-zinc-200">Radiobiological Methodology:</strong> Absorbed dose D_T [mGy/Gy] is scored directly in Geant4 via recoil-proton and capture-gamma energy deposition. Equivalent dose H_T = w_R · D_T uses the exact ICRP Publication 103 Eq. (4.3) continuous neutron w_R(E_n) folded over the Geant4 60-bin patient-plane spectrum ({patientSummary.wR_basis || "P02+P03"}). Healthy-organ effective dose E = Σ w_T H_T maps regional ICRP 103 tissue weights (sum = {patientSummary.wT_sum_mapped || 0.95}; therapeutic tumour target excluded).
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// PAGE 08: PARAMETRIC STUDIES (Experiments 8.1 through 8.7)
// =============================================================================
export function ParametricStudiesPage({ stageB, gantryMaps, fieldSizeData, stageA15, stageA10, stageA06, concreteH05Data, concreteH2Data, energy10Data, anthroData, roomOnlyData }) {
  const [expTab, setExpTab] = useState("8.3");
  const positions = stageB?.positions || [];

  const gantrySpecs = [
    { id: "orci_room_15MV_g0", angle: 0, title: "1. Gantry 0° (Beam Downward: Baseline)" },
    { id: "orci_room_15MV_g90", angle: 90, title: "2. Gantry 90° (Beam Toward Maze, Head at +X)" },
    { id: "orci_room_15MV_g180", angle: 180, title: "3. Gantry 180° (Beam Upward Toward Ceiling)" },
    { id: "orci_room_15MV_g270", angle: 270, title: "4. Gantry 270° (Beam Toward Primary Wall, Head at -X)" },
  ];

  const fieldSizeSpecs = [
    {
      label: "0 × 0 cm² (Closed Jaws / IMRT Worst Case)",
      sa: fieldSizeData?.stageA?.vitalbeam_15MV_fs00,
      sb: fieldSizeData?.stageB?.orci_room_15MV_fs00,
      note: "Max tungsten interception; normalized per reference 10×10 cm² Gy (100 MU, NCRP-151)",
    },
    {
      label: "5 × 5 cm² (Small Stereotactic / Boost)",
      sa: fieldSizeData?.stageA?.vitalbeam_15MV_fs05,
      sb: fieldSizeData?.stageB?.orci_room_15MV_fs05,
      note: "Smaller jaw opening lowers photon output factor & raises Qₙ per delivered Gy",
    },
    {
      label: "10 × 10 cm² (Clinical Reference Baseline)",
      sa: stageA15,
      sb: gantryMaps["orci_room_15MV_g0"],
      note: "Standard calibration field at 100 cm SAD",
    },
    {
      label: "20 × 20 cm² (Large Pelvic / Abdomen)",
      sa: fieldSizeData?.stageA?.vitalbeam_15MV_fs20,
      sb: fieldSizeData?.stageB?.orci_room_15MV_fs20,
      note: "Wider jaws reduce tungsten interception & increase photon output factor",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 08</div>
          <h2 className="text-base font-semibold text-white">Controlled Parametric Studies (Experiments 8.1 to 8.7)</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Independent Geant4 runs isolating beam energy, field size, 4 gantry orientations, head components, concrete hydrogen content, History × Energy populations, and Patient-Present vs. Room-Only scatter.
          </p>
        </div>
        <div className="flex flex-wrap gap-1 bg-black/50 border border-white/12 p-1 rounded-xl text-[11px]">
          {[
            ["8.1", "8.1 Energy"],
            ["8.2", "8.2 Field Size"],
            ["8.3", "8.3 4-Gantry 3D"],
            ["8.4", "8.4 Head Parts"],
            ["8.5", "8.5 Concrete H%"],
            ["8.6", "8.6 History×Energy"],
            ["8.7", "8.7 Patient vs Room"],
          ].map(([id, lbl]) => (
            <button
              key={id}
              onClick={() => setExpTab(id)}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                expTab === id ? "bg-[#075C3B] text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {expTab === "8.1" && (
        <div className="glass-panel-dense overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
            Experiment 8.1: Photon Beam Energy Comparison (15 MV vs. 10 MV vs. 6 MV Control)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="text-left px-4 py-2.5">Beam Mode</th>
                  <th className="text-right px-4 py-2.5">Primary e⁻</th>
                  <th className="text-right px-4 py-2.5">Born (raw)</th>
                  <th className="text-right px-4 py-2.5">Qₙ [n/Gy]</th>
                  <th className="text-right px-4 py-2.5">Leakage %</th>
                  <th className="text-right px-4 py-2.5">P02 H*(10) [mSv/Gy]</th>
                  <th className="text-left px-4 py-2.5">Physical Interpretation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {[
                  ["15 MV VitalBeam", stageA15, gantryMaps["orci_room_15MV_g0"], "Above all (γ,n) thresholds; dominant neutron yield"],
                  ["10 MV VitalBeam", stageA10, energy10Data, "~20× lower Qₙ than 15 MV; reduced bunker fluence"],
                  ["6 MV: Low-Energy Negative Control (Model-Specific)", stageA06, null, "Zero photoneutron events observed under specified source & materials"],
                ].map(([name, sa, sb, note]) => {
                  const s = sa?.summary || {};
                  const p02 = sb?.positions?.find((p) => p.pos_id === "P02");
                  return (
                    <tr key={name} className="hover:bg-white/[0.03]">
                      <td className="px-4 py-2.5 font-semibold text-white">{name}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-zinc-300">{(s.n_primary_electrons || 0).toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-zinc-300">{(s.photoneutrons_born_raw || 0).toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-white">{s.normalized_Qn_n_per_Gy ? s.normalized_Qn_n_per_Gy.toExponential(2) : "0"}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-zinc-300">{s.leakage_fraction ? `${(100 * s.leakage_fraction).toFixed(1)}%` : "N/A"}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-zinc-200">{p02 ? `${p02.Hstar10_mSv_per_Gy.toExponential(2)} (±${(100 * p02.rel_stat_unc_combined).toFixed(1)}%)` : "0 (No source)"}</td>
                      <td className="px-4 py-2.5 text-zinc-400">{note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {expTab === "8.2" && (
        <div className="space-y-4">
          <div className="glass-panel-dense overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
              Experiment 8.2: 15 MV Clinical Field Size Sensitivity (0×0, 5×5, 10×10, 20×20 cm² at 100 cm SAD)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="text-left px-4 py-2.5">Clinical Jaw Field</th>
                    <th className="text-right px-4 py-2.5">Stage A e⁻</th>
                    <th className="text-right px-4 py-2.5">Jaw Yield %</th>
                    <th className="text-right px-4 py-2.5">Qₙ [n/Gy]</th>
                    <th className="text-right px-4 py-2.5">Stage B N</th>
                    <th className="text-right px-4 py-2.5">P02 H*(10) [mSv/Gy]</th>
                    <th className="text-right px-4 py-2.5">P08 Maze H*(10)</th>
                    <th className="text-right px-4 py-2.5">P10 Door H*(10)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {fieldSizeSpecs.map((fs) => {
                    const s = fs.sa?.summary || {};
                    const jawComp = (fs.sa?.component_stats || []).find((c) => c.component.includes("Secondary"));
                    const find = (id) => fs.sb?.positions?.find((p) => p.pos_id === id);
                    const p02 = find("P02"), p08 = find("P08"), p10 = find("P10");
                    return (
                      <tr key={fs.label} className="hover:bg-white/[0.03]">
                        <td className="px-4 py-2.5">
                          <div className="font-semibold text-white">{fs.label}</div>
                          <div className="text-[10.5px] text-zinc-400 mt-0.5">{fs.note}</div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-zinc-300">
                          {fs.sa ? (s.n_primary_electrons || 0).toLocaleString() : "Loading..."}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-zinc-200">
                          {jawComp ? `${jawComp.fraction_pct.toFixed(1)}%` : "Loading..."}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-white">
                          {s.normalized_Qn_n_per_Gy ? s.normalized_Qn_n_per_Gy.toExponential(2) : "Loading..."}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-zinc-300">
                          {fs.sb ? (fs.sb.meta?.n_stageB_histories || 0).toLocaleString() : "Loading..."}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-zinc-200">
                          {p02 ? `${p02.Hstar10_mSv_per_Gy.toExponential(2)} (±${(100 * p02.rel_stat_unc_combined).toFixed(0)}%)` : "Loading..."}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-zinc-200">
                          {p08 ? p08.Hstar10_mSv_per_Gy.toExponential(2) : "Loading..."}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-zinc-200">
                          {p10 ? p10.Hstar10_mSv_per_Gy.toExponential(2) : "Loading..."}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="glass-panel px-5 py-3 text-xs text-zinc-300 leading-relaxed">
            <strong className="text-white">Physical Interpretation:</strong> Narrowing the tungsten secondary jaws from 20×20 cm² down to 5×5 cm² increases neutron yield per delivered tumour Gy by ~54% due to two compounding mechanisms: greater primary photon interception in the tungsten jaws and lower isocentre photon output factor. Closed jaws (0×0 cm²) represent the conservative NCRP-151 IMRT leakage benchmark normalized per 100 MU (1 reference 10×10 cm² Gy).
          </div>
        </div>
      )}

      {expTab === "8.3" && (
        <div className="space-y-4">
          <IECCoordinateDiagram />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {gantrySpecs.map((g) => {
              const d = gantryMaps[g.id];
              const p08 = d?.positions?.find((p) => p.pos_id === "P08");
              return (
                <div key={g.id} className="glass-panel overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/10 text-xs font-semibold flex justify-between items-center">
                    <span className="text-white">{g.title}</span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {d ? `P08: ${(p08?.Hstar10_mSv_per_Gy || 0).toExponential(2)} (±${(100 * (p08?.rel_stat_unc_combined || 0)).toFixed(1)}%)` : "Loading..."}
                    </span>
                  </div>
                  <div className="h-72">
                    <LinacBunker3D
                      gantryAngleDeg={g.angle}
                      positions={d?.positions || []}
                      trajectories={[]}
                      volume3d={d?.volume3d}
                      compact={true}
                      initialVolumetric={true}
                      maxZLayer={8}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="glass-panel-dense overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
              Independent 4-Gantry Quantitative Comparison (P02, P04 Primary Wall &amp; P08 Inner Maze)
            </div>
            <table className="w-full text-xs">
              <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="text-left px-4 py-2.5">Gantry Scenario</th>
                  <th className="text-right px-4 py-2.5">Stage B N</th>
                  <th className="text-right px-4 py-2.5">P02 H*(10) [mSv/Gy]</th>
                  <th className="text-right px-4 py-2.5">P04 H*(10) [mSv/Gy]</th>
                  <th className="text-right px-4 py-2.5">P08 Inner Maze H*(10)</th>
                  <th className="text-right px-4 py-2.5">P08 Comb. 1σ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {gantrySpecs.map((g) => {
                  const d = gantryMaps[g.id];
                  const find = (id) => d?.positions?.find((p) => p.pos_id === id);
                  const p02 = find("P02"), p04 = find("P04"), p08 = find("P08");
                  return (
                    <tr key={g.id} className="hover:bg-white/[0.03]">
                      <td className="px-4 py-2.5 font-medium text-white">{g.title}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-zinc-300">
                        {d ? (d.meta?.n_stageB_histories || 0).toLocaleString() : "Loading..."}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-zinc-200">{p02 ? p02.Hstar10_mSv_per_Gy.toExponential(2) : "Loading..."}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-zinc-200">{p04 ? p04.Hstar10_mSv_per_Gy.toExponential(2) : "Loading..."}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-white">{p08 ? p08.Hstar10_mSv_per_Gy.toExponential(2) : "Loading..."}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-zinc-300">{p08 ? `±${(100 * p08.rel_stat_unc_combined).toFixed(1)}%` : "Loading..."}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="px-5 py-3 border-t border-white/10 text-[11px] text-zinc-400">
              <strong className="text-zinc-200">Isotropic Head-Proximity Physics:</strong> Because photoneutrons leak nearly isotropically from the LINAC head, rotating the gantry to 90° places the head at x = +100 cm (2 m closer to East Primary Wall P04, elevating P04), whereas 270° places the head at x = -100 cm (2 m closer to Inner Maze P08, elevating P08 and door dose P10).
            </div>
          </div>
        </div>
      )}

      {expTab === "8.4" && (
        <div className="glass-panel p-5 space-y-3.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-300">
            Experiment 8.4: 15 MV Accelerator-Head Component Contributions (±1σ)
          </h3>
          {(stageA15?.component_stats || []).map((c) => (
            <div key={c.component}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-white">{c.component}</span>
                <span className="font-mono text-zinc-300">{c.fraction_pct.toFixed(1)}% ± {c.abs_unc_pct.toFixed(1)}%</span>
              </div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-[#075C3B] rounded-full" style={{ width: `${Math.min(100, c.fraction_pct)}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {expTab === "8.5" && (
        <div className="space-y-4">
          <div className="glass-panel-dense overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex flex-wrap justify-between gap-2">
              <span className="uppercase tracking-widest text-zinc-200">
                Experiment 8.5: Concrete Hydrogen Mass Fraction Sensitivity (0.5% Dry/Aged vs. 1.0% Reference vs. 2.0% Elevated H)
              </span>
              <span className="font-mono text-zinc-400">15 MV · Gantry 0° · S(α,β) Water Kernel</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="text-left px-3 py-2.5">Pos</th>
                    <th className="text-left px-3 py-2.5">Location</th>
                    <th className="text-right px-3 py-2.5">0.5% H (Dry) H*(10)</th>
                    <th className="text-right px-3 py-2.5">1.0% H (Ref) H*(10)</th>
                    <th className="text-right px-3 py-2.5">2.0% H (High) H*(10)</th>
                    <th className="text-right px-3 py-2.5">Δ(0.5% vs 1.0%)</th>
                    <th className="text-right px-3 py-2.5">Thermal % (0.5 / 1.0 / 2.0%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {(gantryMaps["orci_room_15MV_g0"]?.positions || []).map((p1) => {
                    const p05 = concreteH05Data?.positions?.find((x) => x.pos_id === p1.pos_id);
                    const p2 = concreteH2Data?.positions?.find((x) => x.pos_id === p1.pos_id);
                    const d05 = p05 && p05.stat_status !== "unresolved" && p1.Hstar10_mSv_per_Gy > 0
                      ? (100 * (p05.Hstar10_mSv_per_Gy - p1.Hstar10_mSv_per_Gy)) / p1.Hstar10_mSv_per_Gy
                      : null;
                    return (
                      <tr key={p1.pos_id} className="hover:bg-white/[0.03]">
                        <td className="px-3 py-2 font-mono font-bold text-white">{p1.pos_id}</td>
                        <td className="px-3 py-2 text-zinc-300">{p1.label}</td>
                        <td className="px-3 py-2 text-right font-mono text-amber-200 whitespace-nowrap">
                          {!p05 ? "Running..." : p05.stat_status === "unresolved" ? "UB only" : p05.Hstar10_mSv_per_Gy.toExponential(2)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-semibold text-white whitespace-nowrap">
                          {p1.stat_status === "unresolved" ? "UB only" : p1.Hstar10_mSv_per_Gy.toExponential(2)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-300 whitespace-nowrap">
                          {!p2 ? "Loading..." : p2.stat_status === "unresolved" ? "UB only" : p2.Hstar10_mSv_per_Gy.toExponential(2)}
                        </td>
                        <td className={`px-3 py-2 text-right font-mono whitespace-nowrap ${d05 !== null && d05 > 5 ? "text-amber-300 font-semibold" : "text-zinc-300"}`}>
                          {d05 !== null ? `${d05 >= 0 ? "+" : ""}${d05.toFixed(1)}%` : "N/A"}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-zinc-300 whitespace-nowrap">
                          {p05 ? `${p05.thermal_pct.toFixed(0)}%` : "..."} / {p1.thermal_pct.toFixed(0)}% / {p2 ? `${p2.thermal_pct.toFixed(0)}%` : "..."}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="glass-panel px-5 py-3 text-xs text-zinc-300 leading-relaxed">
            <strong className="text-white">Tropical Aging &amp; Hydration Impact (Dar es Salaam):</strong> Concrete loses bound moisture over decades in warm climates (shifting from ~1.0 wt% H toward 0.5 wt% H). Lower hydrogen content reduces elastic slowing-down collisions in the vault and maze walls, hardening the neutron spectrum (lower thermal %, higher fast/epithermal fraction) and increasing ambient dose equivalent H*(10) at the inner maze throat (P08) and maze door (P10).
          </div>
        </div>
      )}

      {expTab === "8.6" && (
        <div className="glass-panel-dense overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
            Experiment 8.6: Orthogonal Cross-Tabulation (Transport History × Kinetic Energy Group)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="text-left px-3 py-2.5">Pos</th>
                  <th className="text-left px-3 py-2.5">Location</th>
                  <th className="text-right px-3 py-2.5">Uncollided %</th>
                  <th className="text-right px-3 py-2.5">Room-Scattered %</th>
                  <th className="text-right px-3 py-2.5">Thermal (&lt;0.5 eV) %</th>
                  <th className="text-right px-3 py-2.5">Epithermal %</th>
                  <th className="text-right px-3 py-2.5">Fast (≥0.1 MeV) %</th>
                  <th className="text-right px-3 py-2.5">Room-Scat &amp; Thermal %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {positions.map((p) => {
                  const rsThPct = p.phi_total_per_Gy > 0 ? (100 * p.phi_room_scat_thermal_per_Gy) / p.phi_total_per_Gy : 0;
                  return (
                    <tr key={p.pos_id} className="hover:bg-white/[0.03]">
                      <td className="px-3 py-2 font-mono font-bold text-white">{p.pos_id}</td>
                      <td className="px-3 py-2 text-zinc-300">{p.label}</td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-200">{p.uncollided_pct.toFixed(1)}%</td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-200">{p.room_scattered_pct.toFixed(1)}%</td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-300">{p.thermal_pct.toFixed(1)}%</td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-300">{p.epithermal_pct.toFixed(1)}%</td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-300">{p.fast_pct.toFixed(1)}%</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-white">{rsThPct.toFixed(1)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {expTab === "8.7" && (
        <div className="glass-panel-dense overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex justify-between">
            <span className="uppercase tracking-widest text-zinc-200">Experiment 8.7: Patient-Present vs. Room-Only Spatial Field (Matched 25k Runs)</span>
            <span className="text-zinc-400">Identical 15 MV Source, Bunker &amp; Gantry 0°</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="text-left px-3 py-2.5">Pos</th>
                  <th className="text-left px-3 py-2.5">Location</th>
                  <th className="text-right px-3 py-2.5">Room-Only Φ</th>
                  <th className="text-right px-3 py-2.5">Patient-Present Φ</th>
                  <th className="text-right px-3 py-2.5">ΔΦ (%)</th>
                  <th className="text-right px-3 py-2.5">Room-Only H*(10)</th>
                  <th className="text-right px-3 py-2.5">Patient-Present H*(10)</th>
                  <th className="text-right px-3 py-2.5">ΔH*(10) (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {(roomOnlyData?.positions || []).map((pr) => {
                  const pa = anthroData?.positions?.find((x) => x.pos_id === pr.pos_id);
                  const dPhi = pa && pr.phi_total_per_Gy > 0 ? (100 * (pa.phi_total_per_Gy - pr.phi_total_per_Gy)) / pr.phi_total_per_Gy : null;
                  const dH = pa && pr.Hstar10_mSv_per_Gy > 0 ? (100 * (pa.Hstar10_mSv_per_Gy - pr.Hstar10_mSv_per_Gy)) / pr.Hstar10_mSv_per_Gy : null;
                  return (
                    <tr key={pr.pos_id} className="hover:bg-white/[0.03]">
                      <td className="px-3 py-2 font-mono font-bold text-white">{pr.pos_id}</td>
                      <td className="px-3 py-2 text-zinc-300">{pr.label}</td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-200">{pr.phi_total_per_Gy > 0 ? pr.phi_total_per_Gy.toExponential(2) : "UB"}</td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-200">{pa && pa.phi_total_per_Gy > 0 ? pa.phi_total_per_Gy.toExponential(2) : "UB"}</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-white">{dPhi != null ? `${dPhi > 0 ? "+" : ""}${dPhi.toFixed(1)}%` : "N/A"}</td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-200">{pr.Hstar10_mSv_per_Gy > 0 ? pr.Hstar10_mSv_per_Gy.toExponential(2) : "UB"}</td>
                      <td className="px-3 py-2 text-right font-mono text-zinc-200">{pa && pa.Hstar10_mSv_per_Gy > 0 ? pa.Hstar10_mSv_per_Gy.toExponential(2) : "UB"}</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-white">{dH != null ? `${dH > 0 ? "+" : ""}${dH.toFixed(1)}%` : "N/A"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// PAGE 09: VALIDATION, ANALYTICAL BENCHMARKING & PHYSICAL MEASUREMENT IMPORT
// =============================================================================
export function ValidationUncertaintyPage({ stageB, measurements, onImportMeasurements }) {
  const [measInput, setMeasInput] = useState(
    "P02, 0.35, 15, Bonner Sphere\nP08, 0.042, 18, Rem Counter\nP10, 0.0018, 25, Rem Counter"
  );
  const [saving, setSaving] = useState(false);

  const bench = stageB?.analytical_benchmark || {};
  const p08 = bench.location_A_P08 || {};
  const p10 = bench.outer_maze_P10 || {};
  const geom = bench.geometry_inputs || {};
  const maze = stageB?.maze_attenuation || {};

  const handleSaveMeasurements = async () => {
    setSaving(true);
    try {
      const points = measInput
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const [pos_id, hVal, unc, inst] = line.split(",").map((s) => s.trim());
          return {
            pos_id,
            measured_Hstar10_mSv_per_Gy: parseFloat(hVal),
            uncertainty_pct: parseFloat(unc || "15"),
            instrument: inst || "Neutron Survey Meter",
          };
        })
        .filter((pt) => pt.pos_id && !Number.isNaN(pt.measured_Hstar10_mSv_per_Gy));
      await onImportMeasurements({ campaign_name: "Imported ORCI Physical Survey", points });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5">
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 09</div>
        <h2 className="text-base font-semibold text-white">Analytical Benchmarking (NCRP-151 / IAEA SRS-47 / Wu-McGinley) &amp; Measurement Validation</h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          {bench.disclaimer || "Analytical benchmarking is a computational cross-check, not experimental validation."}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-panel-dense overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
            NCRP Report No. 151 Eq. 2.16: Inner Maze Entrance (Location A = P08)
          </div>
          <div className="p-4 space-y-3 text-xs">
            <div className="font-mono text-[11px] bg-black/70 border border-white/10 text-zinc-100 rounded-xl px-3.5 py-2.5">
              {p08.formula}
            </div>
            <div className="text-[11px] text-zinc-400 font-mono">
              Q_n = {(geom.Qn_n_per_Gy || 0).toExponential(2)} n/Gy · d₁ = {geom.d1_m} m · S_r = {geom.S_r_m2} m²
            </div>
            <table className="w-full text-[11px] border border-white/10">
              <thead className="bg-white/[0.03] text-zinc-400">
                <tr>
                  <th className="text-left px-3 py-2">Model / Term</th>
                  <th className="text-right px-3 py-2">Φ_A [n/cm²/Gy]</th>
                  <th className="text-right px-3 py-2">vs. Geant4</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                <tr className="bg-[#075C3B]/25 font-bold text-white">
                  <td className="px-3 py-2">Geant4 11.5.0 MT (P08)</td>
                  <td className="px-3 py-2 text-right font-mono">{(p08.geant4_phi || 0).toExponential(3)}</td>
                  <td className="px-3 py-2 text-right font-mono">±{(p08.geant4_unc_pct || 0).toFixed(1)}% (1σ)</td>
                </tr>
                <tr className="text-zinc-300">
                  <td className="px-3 py-2">NCRP-151 Eq. 2.16 (β = 0.85, Tungsten)</td>
                  <td className="px-3 py-2 text-right font-mono">{(p08.beta_085_tungsten?.total || 0).toExponential(3)}</td>
                  <td className="px-3 py-2 text-right font-mono">{p08.diff_vs_beta085_pct != null ? `${p08.diff_vs_beta085_pct > 0 ? "+" : ""}${p08.diff_vs_beta085_pct.toFixed(1)}%` : "N/A"}</td>
                </tr>
                <tr className="text-zinc-300">
                  <td className="px-3 py-2">NCRP-151 Eq. 2.16 (β = 1.00, Lead)</td>
                  <td className="px-3 py-2 text-right font-mono">{(p08.beta_100_lead?.total || 0).toExponential(3)}</td>
                  <td className="px-3 py-2 text-right font-mono">{p08.diff_vs_beta100_pct != null ? `${p08.diff_vs_beta100_pct > 0 ? "+" : ""}${p08.diff_vs_beta100_pct.toFixed(1)}%` : "N/A"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-panel-dense overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
            Wu-McGinley (Eq. 2.17) &amp; Kersey (Eq. 2.18): Outer Maze (P10)
          </div>
          <div className="p-4 space-y-3 text-xs">
            <div className="font-mono text-[10.5px] bg-black/70 border border-white/10 text-zinc-100 rounded-xl px-3.5 py-2.5">
              {p10.wu_mcginley_formula}
            </div>
            <div className="text-[11px] text-zinc-400 font-mono">
              d₂ = {geom.d2_m} m · S₁ = A_r = {geom.S1_m2} m² · T_N = {geom.T_N_m} m
            </div>
            <table className="w-full text-[11px] border border-white/10">
              <thead className="bg-white/[0.03] text-zinc-400">
                <tr>
                  <th className="text-left px-3 py-2">Method at Outer Maze (P10)</th>
                  <th className="text-right px-3 py-2">H*(10) [mSv/Gy]</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                <tr className="bg-[#075C3B]/25 font-bold text-white">
                  <td className="px-3 py-2">Geant4 11.5.0 MT (P10)</td>
                  <td className="px-3 py-2 text-right font-mono">
                    {p10.geant4_status === "unresolved"
                      ? `< ${(p10.geant4_upper_bound_95_mSv_per_Gy || 0).toExponential(2)} (95% UB)`
                      : `${(p10.geant4_Hstar10_mSv_per_Gy || 0).toExponential(3)} (±${(p10.geant4_unc_pct || 0).toFixed(1)}%)`}
                  </td>
                </tr>
                <tr className="text-zinc-300">
                  <td className="px-3 py-2">Wu-McGinley Eq. 2.17 (β = 0.85 W)</td>
                  <td className="px-3 py-2 text-right font-mono">{(p10.wu_mcginley_beta085_mSv_per_Gy || 0).toExponential(3)}</td>
                </tr>
                <tr className="text-zinc-300">
                  <td className="px-3 py-2">Wu-McGinley Eq. 2.17 (β = 1.00 Pb)</td>
                  <td className="px-3 py-2 text-right font-mono">{(p10.wu_mcginley_beta100_mSv_per_Gy || 0).toExponential(3)}</td>
                </tr>
                <tr className="text-zinc-300">
                  <td className="px-3 py-2">Kersey Eq. 2.18 (TVD = 5.0 m)</td>
                  <td className="px-3 py-2 text-right font-mono">{(p10.kersey_mSv_per_Gy || 0).toExponential(3)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Maze Attenuation Segments */}
      <div className="glass-panel overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
          Maze &amp; Door Attenuation Segments (With Uncertainty &amp; Unresolved Protection)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/10 text-xs">
          {Object.entries(maze).map(([k, seg]) => (
            <div key={k} className="p-4">
              <div className="font-semibold text-white">{seg.from} → {seg.to} ({seg.distance_m} m)</div>
              {seg.status === "unresolved" ? (
                <div className="mt-1.5 text-red-300 font-semibold">Unresolved (0 scored events)</div>
              ) : (
                <div className="mt-1.5 space-y-0.5">
                  <div className="text-lg font-mono font-bold text-white">
                    {seg.ratio.toFixed(1)}× <span className="text-xs font-normal text-zinc-400">(±{seg.rel_unc_pct.toFixed(1)}%)</span>
                  </div>
                  <div className="text-[11px] text-zinc-300">
                    Reduction: {seg.reduction_pct.toFixed(1)}% {seg.tvd_m ? `| TVD = ${seg.tvd_m.toFixed(2)} m` : ""}
                  </div>
                </div>
              )}
              <div className="text-[10px] text-zinc-500 mt-1">{seg.note}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Anthropomorphic Phantom Verification */}
      <div className="glass-panel overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
          Anthropomorphic Phantom Geometry, Tissue Material &amp; Scoring Verification
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          {[
            ["Geometry Overlap Check", "31 / 31 Volumes OK", "Verified via /geometry/test/run with 10 organ volumes + P01-P11 spheres"],
            ["Tissue Composition", "ICRP 110 / ICRU 44", "Soft Tissue 1.04, Inflated Lung 0.26, Cortical Bone 1.92 g/cm³ + S(α,β)"],
            ["P02 Coordinate Clarity", "(0, 0, +20 cm) R=12 cm", "Explicitly above supine chest (z_top=+4.6 cm); distinct from (0,0,0) tumour"],
            ["Validation Status", "Computationally Verified", "Experimental phantom/bunker validation pending physical ORCI survey"],
          ].map(([k, v, d]) => (
            <div key={k} className="bg-white/[0.03] border border-white/10 rounded-xl p-3">
              <div className="text-[10px] uppercase tracking-wider text-zinc-400">{k}</div>
              <div className="font-semibold text-white mt-1">{v}</div>
              <div className="text-[10.5px] text-zinc-400 mt-1 leading-snug">{d}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Physical Measurement Import */}
      <div className="glass-panel-dense overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold flex justify-between">
          <span className="uppercase tracking-widest text-zinc-200">Physical Measurement Validation Import (Bonner Sphere / Rem Counter)</span>
          <span className="text-zinc-400">{measurements?.points?.length ? `${measurements.points.length} measured point(s) loaded` : "No physical ORCI measurements imported yet"}</span>
        </div>
        <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2.5">
            <label className="text-zinc-300 font-medium block">
              Paste CSV rows (pos_id, measured_Hstar10_mSv_per_Gy, uncertainty_pct, instrument):
            </label>
            <textarea
              rows={4}
              value={measInput}
              onChange={(e) => setMeasInput(e.target.value)}
              className="w-full glass-input p-3 font-mono text-[11px]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleSaveMeasurements}
                disabled={saving}
                className="btn-primary px-4 py-2 rounded-xl font-semibold cursor-pointer"
              >
                {saving ? "Saving..." : "Import & Compare Against Geant4"}
              </button>
              <button
                type="button"
                onClick={() => setMeasInput("")}
                disabled={saving}
                className="btn-danger px-4 py-2 rounded-xl font-semibold cursor-pointer"
              >
                Clear Input
              </button>
            </div>
          </div>
          <div>
            {measurements?.points?.length > 0 ? (
              <table className="w-full text-[11px] border border-white/10">
                <thead className="bg-white/[0.03] text-zinc-400">
                  <tr>
                    <th className="text-left px-3 py-2">Pos</th>
                    <th className="text-left px-3 py-2">Instrument</th>
                    <th className="text-right px-3 py-2">Measured</th>
                    <th className="text-right px-3 py-2">Geant4</th>
                    <th className="text-right px-3 py-2">C/M Ratio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {measurements.points.map((pt) => {
                    const g4 = stageB?.positions?.find((p) => p.pos_id === pt.pos_id);
                    const cm = g4 && pt.measured_Hstar10_mSv_per_Gy > 0 ? g4.Hstar10_mSv_per_Gy / pt.measured_Hstar10_mSv_per_Gy : null;
                    return (
                      <tr key={pt.pos_id}>
                        <td className="px-3 py-2 font-mono font-bold text-white">{pt.pos_id}</td>
                        <td className="px-3 py-2 text-zinc-300">{pt.instrument}</td>
                        <td className="px-3 py-2 text-right font-mono text-zinc-200">{pt.measured_Hstar10_mSv_per_Gy.toExponential(2)} (±{pt.uncertainty_pct}%)</td>
                        <td className="px-3 py-2 text-right font-mono text-zinc-200">{g4 ? g4.Hstar10_mSv_per_Gy.toExponential(2) : "N/A"}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-white">{cm ? cm.toFixed(2) : "N/A"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4 text-zinc-400 leading-relaxed">
                Once ORCI / TAEC grants bunker access, import Bonner sphere spectrometer or calibrated rem-counter measurements here to compute Calculated-to-Measured (C/M) ratios and upgrade project status from <strong className="text-white">Computationally Benchmarked</strong> to <strong className="text-white">Experimentally Validated</strong>.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// PAGE 10: RUN MANAGER & LIVE GEANT4 CONSOLE
// =============================================================================
export function RunManagerConsolePage({ health, runStatus, stageB, stageA15 }) {
  const m = health?.milestones || {};
  const stages = [
    ["Compiled", m.compiled, "b/orci_neutron.exe built with MSVC + Ninja + Geant4 11.5.0 MT"],
    ["Geometry Checked", m.geometry_checked, "14/14 head volumes & 31/31 bunker+phantom volumes overlap-free"],
    ["Simulation Completed", m.simulation_completed, "Stage A phase-space & Stage B bunker runs finished"],
    ["Computationally Benchmarked", m.computationally_benchmarked, "Compared vs. NCRP-151 Eq. 2.16 & Wu-McGinley Eq. 2.17"],
    ["Experimentally Validated", m.experimentally_validated, "Requires physical ORCI Bonner sphere / rem-counter survey"],
  ];

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5">
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 10</div>
        <h2 className="text-base font-semibold text-white">Simulation Verification Milestones, Run Manager &amp; Live Geant4 Console</h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Explicit separation between code compilation, geometric verification, completed simulation, computational benchmarking, and experimental validation.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 mt-4">
          {stages.map(([title, done, desc]) => (
            <div key={title} className={`rounded-xl border p-3 text-xs min-w-0 ${done ? "bg-[#075C3B]/25 border-[#075C3B]/70" : "bg-white/[0.03] border-white/12"}`}>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="font-semibold text-white leading-tight break-words">{title}</span>
                <span className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded ${done ? "bg-[#075C3B] text-white" : "bg-amber-500/20 text-amber-200"}`}>
                  {done ? "OK" : "PENDING"}
                </span>
              </div>
              <div className="text-[10px] text-zinc-400 leading-snug">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-panel-dense overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-mono text-zinc-200">
            <span>GEANT4 11.5.0 MT EXECUTION CONSOLE</span>
            {runStatus.run_id && <span className="glass-chip px-2 py-0.5 rounded text-white">{runStatus.run_id} ({runStatus.run_mode})</span>}
          </div>
          <span className={`px-3 py-0.5 rounded-full text-[11px] font-semibold border ${
            runStatus.status === "running" ? "bg-amber-500/20 border-amber-400/40 text-amber-200" :
            runStatus.status === "completed" ? "bg-[#075C3B]/80 border-white/25 text-white" :
            runStatus.status === "failed" ? "bg-red-500/20 border-red-400/40 text-red-200" :
            "bg-white/[0.06] border-white/15 text-zinc-300"
          }`}>
            {runStatus.status.toUpperCase()} {runStatus.status === "running" ? `(${runStatus.progress_pct}%)` : ""}
          </span>
        </div>
        <div className="p-5 font-mono text-[11px] h-96 overflow-y-auto space-y-1 text-zinc-200 bg-black/60">
          {(runStatus.logs?.length ? runStatus.logs : [
            `[Simulation ID]   ${stageB?.scenario_id || "orci_room_15MV_g0"}`,
            `[Run Mode]        ${stageB?.meta?.run_mode || "Development"} | Timestamp: ${stageB?.meta?.run_timestamp_utc || "N/A"}`,
            `[Physics List]    ${stageB?.meta?.physics_list || "QGSP_BIC_HP + EmOption4 + S(alpha,beta)"}`,
            `[Nuclear Data]    ${stageB?.meta?.nuclear_data || "G4NDL4.7.1 + G4PARTICLEXS4.2"}`,
            `[Geometry]        Bunker: Loaded | LINAC: Loaded | Couch: Loaded | Patient Mode: ${stageB?.phantom_mode || "anthro"}`,
            `[Scoring]         Room Positions: P01-P11 | Organ Scoring: ${stageB?.phantom_mode === "room_only" ? "Disabled (Room-Only)" : "Enabled (6 Regions)"} | Convergence: ${stageB?.quality_summary?.target_met_10pct ?? 0}/11 <=10%`,
            `[Stage A Source]  ${stageB?.meta?.phase_space_source || "output/neutron_spectra/vitalbeam_15MV"} (Records: ${stageB?.meta?.n_stageA_phsp_records || stageA15?.phase_space_stats?.n_leakage_records || 0}, Src 1s: ${(stageB?.meta?.stageA_source_rel_unc ? 100 * stageB.meta.stageA_source_rel_unc : (stageA15?.phase_space_stats?.source_rel_unc_pct || 0)).toFixed(2)}%)`,
            `[Stage B Run]     N = ${(stageB?.meta?.n_stageB_histories || 0).toLocaleString()} | Gantry = ${stageB?.meta?.gantry_angle_deg ?? 0} deg | Concrete H = ${(100 * (stageB?.meta?.concrete_hydrogen_mass_fraction ?? 0.01)).toFixed(2)} wt%`,
            "",
            "Launch a live simulation from Section 03 · Simulation Setup to stream live Geant4 stdout here.",
          ]).map((line, i) => (
            <div key={i} className="whitespace-pre-wrap break-words">{line}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// PAGE 11: REPORTS, EXPORTS & COMPLETE DATA PROVENANCE
// =============================================================================
export function ReportsDataPage({ scenarioId, provenance }) {
  const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
  const provRows = provenance?.data_provenance || [];
  const downloads = [
    ["positions", "P01-P11 Spatial Fluence & Dual Dosimetry (CSV)"],
    ["spectra", "60-Bin Logarithmic Neutron Energy Spectra (CSV)"],
    ["map2d", "2D Horizontal Isocentre-Plane Dose Grid (CSV)"],
    ["volume3d", "3D Volumetric 48×32×14 Voxel Grid + Uncertainty (JSON)"],
    ["trajectories", "Sampled 3D Geant4 Neutron Trajectories (CSV)"],
    ["organ_doses", "Anthropomorphic Phantom Organ Absorbed Doses (CSV)"],
    ["meta", "Run Metadata, Seeds & Source Provenance (JSON)"],
  ];

  return (
    <div className="space-y-4">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Section 11</div>
          <h2 className="text-base font-semibold text-white">Reproducible Reports, Dataset Exports &amp; Complete Data Provenance</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Transparent attribution of Geant4 particle transport, dosimetric conversion coefficients, analytical benchmarks, and assumed facility inputs.
          </p>
        </div>
        <a
          href={`${apiBase}/api/report/${scenarioId}`}
          download={`${scenarioId}_scientific_report.md`}
          className="btn-primary text-xs font-semibold px-5 py-2.5 rounded-xl"
        >
          Export Scientific Report (.md)
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {downloads.map(([kind, label]) => (
          <a
            key={kind}
            href={`${apiBase}/api/download/${kind}/${scenarioId}`}
            className="glass-panel hover:bg-white/[0.08] p-4 flex items-center justify-between gap-3 transition"
          >
            <div className="text-xs font-medium text-white">{label}</div>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#075C3B] text-white shrink-0">
              Download
            </span>
          </a>
        ))}
      </div>

      <div className="glass-panel-dense overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-300">
          Complete Simulation &amp; Analysis Data Provenance ({scenarioId})
        </div>
        <table className="w-full text-xs">
          <thead className="bg-white/[0.03] border-b border-white/10 text-zinc-400">
            <tr>
              <th className="text-left px-4 py-2.5">Workflow Stage / Quantity</th>
              <th className="text-left px-4 py-2.5">Origin / Software</th>
              <th className="text-left px-4 py-2.5">Technical Notes &amp; Scope</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {provRows.map((r, i) => (
              <tr key={i} className="hover:bg-white/[0.03]">
                <td className="px-4 py-2.5 font-medium text-white">{r.component}</td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-300">{r.origin}</td>
                <td className="px-4 py-2.5 text-zinc-400">{r.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
